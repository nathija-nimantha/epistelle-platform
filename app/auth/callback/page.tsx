import { Suspense } from "react";
import { PageLoader } from "@/components/page-loader";
import { AuthCallback } from "./auth-callback";

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<PageLoader label="Signing you in…" />}>
      <AuthCallback />
    </Suspense>
  );
}
