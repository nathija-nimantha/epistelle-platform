"use client";

import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AuthShell, FormAlert } from "@/components/auth-shell";
import { isStrongPassword, PasswordChecklist, PasswordInput } from "@/components/password-input";
import { RedirectIfAuthed } from "@/components/require-auth";
import { SetupNotice } from "@/components/setup-notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LIMITS } from "@/lib/constants";
import { appUrl, isSupabaseConfigured } from "@/lib/env";
import { getSupabase } from "@/lib/supabase";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignUpForm() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (!isSupabaseConfigured) return <SetupNotice />;

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();

    if (!name) return setError("Tell us what to call you.");
    if (!EMAIL_RE.test(email)) return setError("Enter a valid e-mail address.");
    if (!isStrongPassword(password)) return setError("Choose a stronger password (see the checklist).");

    setPending(true);
    setError("");
    const { data, error } = await getSupabase().auth.signUp({
      email,
      password,
      options: {
        data: { display_name: name.slice(0, LIMITS.displayName) },
        emailRedirectTo: appUrl("/auth/callback/"),
      },
    });
    setPending(false);

    if (error) {
      setError(error.code === "weak_password" ? "That password is too weak or has appeared in a data breach." : error.message);
      return;
    }
    // When confirmations are on, Supabase returns a user without a session.
    // (For an already-registered e-mail it also returns no session — by design,
    // so we show the same message to avoid leaking which e-mails exist.)
    if (!data.session) setSentTo(email);
  };

  if (sentTo) {
    return (
      <AuthShell title="Check your inbox" description={<>We sent a confirmation link to <strong>{sentTo}</strong>.</>}>
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-accent-soft text-accent">
            <MailCheck className="size-6" />
          </span>
          <p className="text-sm text-muted-foreground">
            Click the link in the e-mail to activate your account. It may take a minute to arrive — check your spam
            folder too.
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link href="/sign-in/">Back to sign in</Link>
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Start writing"
      description="Create your free Epistelle account."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/sign-in/" className="font-medium text-foreground underline-offset-4 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <RedirectIfAuthed />
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {error && <FormAlert>{error}</FormAlert>}
        <div className="space-y-2">
          <Label htmlFor="name">Pen name</Label>
          <Input id="name" name="name" autoComplete="name" placeholder="Ada Lovelace" maxLength={LIMITS.displayName} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <PasswordChecklist password={password} />
        </div>
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Creating account…" : "Create account"}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Your e-mail stays private — readers only see your pen name.
        </p>
      </form>
    </AuthShell>
  );
}
