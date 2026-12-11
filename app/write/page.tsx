import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoader } from "@/components/page-loader";
import { RequireAuth } from "@/components/require-auth";
import { WriteView } from "./write-view";

export const metadata: Metadata = { title: "Write" };

export default function WritePage() {
  return (
    <RequireAuth>
      <Suspense fallback={<PageLoader />}>
        <WriteView />
      </Suspense>
    </RequireAuth>
  );
}
