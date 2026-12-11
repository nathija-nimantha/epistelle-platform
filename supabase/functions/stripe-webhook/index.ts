// Supabase Edge Function: Stripe webhook -> Premium status.
//
// Deploy:   supabase functions deploy stripe-webhook
// Secrets:  supabase secrets set STRIPE_SECRET_KEY=sk_... STRIPE_WEBHOOK_SECRET=whsec_...
// Stripe:   add an endpoint https://<project-ref>.supabase.co/functions/v1/stripe-webhook
//           listening to checkout.session.completed,
//           checkout.session.async_payment_succeeded and customer.subscription.deleted.
//
// The Upgrade page opens a Stripe Payment Link with ?client_reference_id=<user id>,
// which is how a completed checkout is matched to an Epistelle account.

import Stripe from "npm:stripe@23.3.0";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY");
const STRIPE_WEBHOOK_SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const stripe = new Stripe(STRIPE_SECRET_KEY ?? "", {
  httpClient: Stripe.createFetchHttpClient(),
});
const cryptoProvider = Stripe.createSubtleCryptoProvider();

const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

async function grantPremium(session: Stripe.Checkout.Session) {
  const userId = session.client_reference_id;
  if (!userId || !UUID_RE.test(userId)) {
    console.warn("checkout session without a valid client_reference_id", session.id);
    return;
  }

  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
    console.info("checkout session not paid yet", session.id, session.payment_status);
    return;
  }

  const { error: paymentError } = await admin.from("payments").upsert({
    id: session.id,
    user_id: userId,
    amount: session.amount_total ?? 0,
    currency: (session.currency ?? "usd").toLowerCase(),
    status: "succeeded",
  });
  if (paymentError) throw paymentError;

  const { error: profileError } = await admin
    .from("profiles")
    .update({ is_premium: true, premium_since: new Date().toISOString() })
    .eq("id", userId);
  if (profileError) throw profileError;

  const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;
  if (customerId) {
    const { error } = await admin
      .from("billing_customers")
      .upsert({ user_id: userId, stripe_customer_id: customerId });
    if (error) throw error;
  }
}

async function revokePremium(subscription: Stripe.Subscription) {
  const customerId =
    typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;

  const { data, error } = await admin
    .from("billing_customers")
    .select("user_id")
    .eq("stripe_customer_id", customerId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return;

  const { error: updateError } = await admin
    .from("profiles")
    .update({ is_premium: false })
    .eq("id", data.user_id);
  if (updateError) throw updateError;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  if (!STRIPE_SECRET_KEY || !STRIPE_WEBHOOK_SECRET) {
    console.error("Stripe secrets are not configured");
    return json({ error: "Not configured" }, 500);
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) return json({ error: "Missing signature" }, 400);

  let event: Stripe.Event;
  try {
    const body = await req.text();
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      STRIPE_WEBHOOK_SECRET,
      undefined,
      cryptoProvider,
    );
  } catch (err) {
    console.warn("invalid webhook signature", (err as Error).message);
    return json({ error: "Invalid signature" }, 400);
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await grantPremium(event.data.object as Stripe.Checkout.Session);
        break;
      case "customer.subscription.deleted":
        await revokePremium(event.data.object as Stripe.Subscription);
        break;
      default:
        break;
    }
  } catch (err) {
    console.error("webhook handling failed", event.type, err);
    // 500 => Stripe retries the delivery later.
    return json({ error: "Handler failed" }, 500);
  }

  return json({ received: true });
});
