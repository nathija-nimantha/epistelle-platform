"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";
import { PageLoader } from "@/components/page-loader";
import { useAuth } from "@/lib/auth-context";
import { safeNextPath } from "@/lib/env";

/**
 * E-mail confirmation lands here with ?code=. supabase-js (PKCE,
 * detectSessionInUrl) exchanges it automatically while initialising; we just
 * wait for the auth state and route the user on.
 */
export function AuthCallback() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    const errorDescription = params.get("error_description");
    if (user) {
      toast.success("You’re in. Welcome to Epistelle!");
      router.replace(safeNextPath(params.get("next")));
    } else if (errorDescription) {
      toast.error(errorDescription.slice(0, 200));
      router.replace("/sign-in/");
    } else {
      // The e-mail was verified but the link was opened in a different
      // browser (no PKCE verifier here) — ask the user to sign in.
      router.replace("/sign-in/?confirmed=1");
    }
  }, [loading, user, params, router]);

  return <PageLoader label="Signing you in…" />;
}
