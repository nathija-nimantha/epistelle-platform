"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell, FormAlert } from "@/components/auth-shell";
import { SetupNotice } from "@/components/setup-notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { appUrl, isSupabaseConfigured } from "@/lib/env";
import { getSupabase } from "@/lib/supabase";

export function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  if (!isSupabaseConfigured) return <SetupNotice />;

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!email) return setError("Enter your e-mail address.");
    setPending(true);
    setError("");
    const { error } = await getSupabase().auth.resetPasswordForEmail(email, {
      redirectTo: appUrl("/reset-password/"),
    });
    setPending(false);
    // Rate-limit errors are worth surfacing; everything else gets the same
    // neutral message so the form can't be used to discover accounts.
    if (error && error.status === 429) {
      setError("Too many requests. Please wait a minute and try again.");
      return;
    }
    setSent(true);
  };

  return (
    <AuthShell
      title="Forgot your password?"
      description="We’ll e-mail you a link to choose a new one."
      footer={
        <Link href="/sign-in/" className="font-medium text-foreground underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      }
    >
      {sent ? (
        <FormAlert kind="success">
          If an account exists for that address, a reset link is on its way. Open it in this browser to continue.
        </FormAlert>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          {error && <FormAlert>{error}</FormAlert>}
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Sending…" : "Send reset link"}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
