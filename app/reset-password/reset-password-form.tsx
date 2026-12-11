"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AuthShell, FormAlert } from "@/components/auth-shell";
import { PageLoader } from "@/components/page-loader";
import { isStrongPassword, PasswordChecklist, PasswordInput } from "@/components/password-input";
import { SetupNotice } from "@/components/setup-notice";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabase } from "@/lib/supabase";

/**
 * Reached from the password-recovery e-mail. supabase-js exchanges the
 * ?code= in the URL for a session on load (PKCE), then the user picks a
 * new password.
 */
export function ResetPasswordForm() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  if (!isSupabaseConfigured) return <SetupNotice />;
  if (loading) return <PageLoader />;

  if (!user) {
    return (
      <AuthShell title="Link expired" description="This reset link is invalid or has expired.">
        <div className="space-y-4 text-center text-sm text-muted-foreground">
          <p>Reset links work once, for one hour, and only in the browser where you requested them.</p>
          <Button asChild className="w-full">
            <Link href="/forgot-password/">Request a new link</Link>
          </Button>
        </div>
      </AuthShell>
    );
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStrongPassword(password)) return setError("Choose a stronger password (see the checklist).");
    if (password !== confirm) return setError("The passwords don’t match.");
    setPending(true);
    setError("");
    const { error } = await getSupabase().auth.updateUser({ password });
    setPending(false);
    if (error) {
      setError(
        error.code === "same_password"
          ? "Your new password must be different from the old one."
          : error.code === "reauthentication_needed"
            ? "For your security, please sign in again before changing your password."
            : error.message,
      );
      return;
    }
    toast.success("Password updated");
    router.replace("/dashboard/");
  };

  return (
    <AuthShell title="Choose a new password" description={`For ${user.email}`}>
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {error && <FormAlert>{error}</FormAlert>}
        <div className="space-y-2">
          <Label htmlFor="password">New password</Label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <PasswordChecklist password={password} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Confirm password</Label>
          <PasswordInput
            id="confirm"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
        </div>
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Saving…" : "Update password"}
        </Button>
      </form>
    </AuthShell>
  );
}
