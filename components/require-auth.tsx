"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { PageLoader } from "@/components/page-loader";
import { SetupNotice } from "@/components/setup-notice";
import { useAuth } from "@/lib/auth-context";

/**
 * Client-side gate for signed-in pages. This is a UX guard only — the real
 * protection is Row Level Security in the database.
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading, configured } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (configured && !loading && !user) {
      const next = `${pathname}${window.location.search}`;
      router.replace(`/sign-in/?next=${encodeURIComponent(next)}`);
    }
  }, [configured, loading, user, pathname, router]);

  if (!configured) return <SetupNotice />;
  if (loading || !user) return <PageLoader />;
  return <>{children}</>;
}

/** Sends already signed-in visitors away from the auth pages. */
export function RedirectIfAuthed({ to = "/dashboard/" }: { to?: string }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!loading && user) router.replace(to);
  }, [loading, user, router, to]);
  return null;
}
