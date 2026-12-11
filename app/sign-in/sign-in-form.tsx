"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AuthShell, FormAlert } from "@/components/auth-shell";
import { PasswordInput } from "@/components/password-input";
import { SetupNotice } from "@/components/setup-notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";
import { isSupabaseConfigured, safeNextPath } from "@/lib/env";
import { getSupabase } from "@/lib/supabase";

export function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const { user, loading: authLoading } = useAuth();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!authLoading && user) router.replace(next);
  }, [authLoading, user, router, next]);

  if (!isSupabaseConfigured) return <SetupNotice />;

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (!email || !password) return setError("Enter your e-mail and password.");

    setPending(true);
    setError("");
    const { error } = await getSupabase().auth.signInWithPassword({ email, password });
    setPending(false);

    if (error) {
      setError(
        error.code === "email_not_confirmed"
          ? "Please confirm your e-mail first — check your inbox for the link."
          : error.code === "invalid_credentials"
            ? "That e-mail and password don’t match."
            : error.message,
      );
      return;
    }
    toast.success("Welcome back!");
    router.replace(next);
  };

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to keep writing."
      footer={
        <>
          New to Epistelle?{" "}
          <Link href="/sign-up/" className="font-medium text-foreground underline-offset-4 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {error && <FormAlert>{error}</FormAlert>}
        {params.get("confirmed") && !error && (
          <FormAlert kind="success">Your e-mail is confirmed. Sign in to continue.</FormAlert>
        )}
        <div className="space-y-2">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/forgot-password/" className="text-xs text-muted-foreground hover:text-foreground">
              Forgot password?
            </Link>
          </div>
          <PasswordInput id="password" name="password" autoComplete="current-password" required />
        </div>
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthShell>
  );
}
