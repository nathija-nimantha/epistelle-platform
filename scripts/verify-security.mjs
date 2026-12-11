#!/usr/bin/env node
/**
 * Security smoke test for the Epistelle database (RLS, grants, triggers).
 *
 *   SUPABASE_URL=https://<ref>.supabase.co \
 *   SUPABASE_PUBLISHABLE_KEY=sb_publishable_... \
 *   SUPABASE_SECRET_KEY=sb_secret_... \
 *   node scripts/verify-security.mjs
 *
 * Creates two temporary confirmed users, probes what anonymous and signed-in
 * clients can and cannot do, and deletes everything it created afterwards.
 * The secret key is only used to create/delete the temporary users.
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;
if (!url || !anonKey || !secretKey) {
  console.error("Set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY.");
  process.exit(2);
}

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, secretKey, opts);
const anon = createClient(url, anonKey, opts);

let failures = 0;
const ok = (name) => console.log(`  ✓ ${name}`);
const fail = (name, detail) => {
  failures++;
  console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
};
const expect = (name, cond, detail) => (cond ? ok(name) : fail(name, detail));

const run = Date.now().toString(36);
const password = `Test-${run}-Aa1!`;
const created = [];

async function makeUser(label) {
  const email = `epistelle-test-${label}-${run}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: `Tester ${label}` },
  });
  if (error) throw error;
  created.push(data.user.id);
  const client = createClient(url, anonKey, opts);
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return { id: data.user.id, email, client };
}

const post = (title, visibility = "private") => ({
  title,
  excerpt: "",
  content: `<p>${title}</p>`,
  visibility,
});

try {
  console.log("Anonymous client");
  {
    const { error } = await anon.from("posts").insert(post("anon post"));
    expect("cannot create posts", !!error, "insert succeeded");
  }
  {
    const { data } = await anon.from("profiles").update({ is_premium: true }).neq("id", "00000000-0000-0000-0000-000000000000").select();
    expect("cannot update profiles", !data?.length);
  }
  {
    const { data, error } = await anon.from("contact_messages").select("*");
    expect("cannot read contact messages", !!error || !data?.length);
  }
  {
    const { error } = await anon.from("payments").select("*");
    expect("cannot read payments", !!error);
  }
  {
    const { error } = await anon.from("billing_customers").select("*");
    expect("cannot read billing customers", !!error);
  }
  {
    const { error } = await anon.rpc("delete_own_account");
    expect("cannot call delete_own_account", !!error);
  }
  {
    const { data, error } = await anon.rpc("keepalive");
    expect("can call the keepalive heartbeat", !error && typeof data === "string", error?.message);
    const { error: readErr } = await anon.from("keepalive").select("*");
    expect("cannot read the keepalive table directly", !!readErr);
    const { data: upd } = await anon.from("keepalive").update({ ping_count: 0 }).eq("id", 1).select();
    expect("cannot write the keepalive table directly", !upd?.length);
  }
  {
    const email = `contact-${run}@example.com`;
    const send = () => anon.from("contact_messages").insert({ name: "Tester", email, message: "Hello from the security test!" });
    const results = [await send(), await send(), await send(), await send()];
    expect("can send a contact message", !results[0].error, results[0].error?.message);
    expect("contact form is rate limited (4th within an hour)", /RATE_LIMITED/.test(results[3].error?.message ?? ""), results[3].error?.message ?? "4th accepted");
    const { error: shortErr } = await anon.from("contact_messages").insert({ name: "x", email: `s-${email}`, message: "short" });
    expect("contact message length is validated", !!shortErr);
    await admin.from("contact_messages").delete().ilike("email", `%${run}%`);
  }

  console.log("Signed-in users");
  const a = await makeUser("a");
  const b = await makeUser("b");

  {
    const { data } = await a.client.from("profiles").select("*").eq("id", a.id).single();
    expect("profile is created by trigger with display name", data?.display_name === "Tester a", JSON.stringify(data));
    expect("profiles do not expose e-mail", data && !("email" in data));
  }
  {
    const { error } = await a.client.from("profiles").update({ is_premium: true }).eq("id", a.id);
    expect("cannot grant self premium", !!error, "update succeeded");
    const { data } = await admin.from("profiles").select("is_premium").eq("id", a.id).single();
    expect("premium flag unchanged", data?.is_premium === false);
  }
  {
    const { error } = await a.client.from("profiles").update({ display_name: "Renamed" }).eq("id", a.id);
    expect("can update own display name", !error, error?.message);
    const { data } = await a.client.from("profiles").update({ display_name: "Hacked" }).eq("id", b.id).select();
    expect("cannot update another profile", !data?.length);
  }

  let privateId;
  {
    const { data, error } = await a.client.from("posts").insert(post("A private")).select().single();
    expect("can create a post", !error, error?.message);
    expect("author_id is set to the caller", data?.author_id === a.id);
    privateId = data?.id;
  }
  {
    const { error } = await a.client.from("posts").insert({ ...post("forged"), author_id: b.id });
    expect("cannot forge author_id", !!error);
  }
  {
    const { error } = await a.client.from("posts").update({ created_at: "2000-01-01T00:00:00Z" }).eq("id", privateId);
    expect("cannot forge created_at", !!error);
  }
  {
    const { data } = await b.client.from("posts").select("id").eq("id", privateId);
    expect("private posts are hidden from other users", !data?.length);
    const { data: anonData } = await anon.from("posts").select("id").eq("id", privateId);
    expect("private posts are hidden from anonymous users", !anonData?.length);
  }
  {
    const { data } = await b.client.from("posts").update({ title: "pwned" }).eq("id", privateId).select();
    expect("cannot edit another user's post", !data?.length);
    const { data: del } = await b.client.from("posts").delete().eq("id", privateId).select();
    expect("cannot delete another user's post", !del?.length);
  }
  {
    const { data } = await a.client.from("posts").update({ visibility: "public" }).eq("id", privateId).select().single();
    expect("can publish own post", data?.visibility === "public");
    const { data: seen } = await anon.from("posts").select("id").eq("id", privateId);
    expect("public posts are visible anonymously", seen?.length === 1);
  }
  {
    for (let i = 2; i <= 5; i++) await a.client.from("posts").insert(post(`A post ${i}`));
    const { error } = await a.client.from("posts").insert(post("A post 6"));
    expect("free plan is limited to 5 posts", /FREE_PLAN_LIMIT/.test(error?.message ?? ""), error?.message ?? "6th accepted");
    await admin.from("profiles").update({ is_premium: true }).eq("id", a.id);
    const { error: premiumErr } = await a.client.from("posts").insert(post("A post 6"));
    expect("premium users can exceed the limit", !premiumErr, premiumErr?.message);
  }
  {
    const { error } = await b.client.rpc("delete_own_account");
    expect("can delete own account", !error, error?.message);
    const { data } = await admin.auth.admin.getUserById(b.id);
    expect("account is removed", !data?.user);
  }
} catch (err) {
  fail("unexpected error", err?.message ?? String(err));
} finally {
  for (const id of created) await admin.auth.admin.deleteUser(id).catch(() => {});
}

console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll security checks passed");
process.exit(failures ? 1 : 0);
