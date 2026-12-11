import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { BillingView } from "./billing-view";

export const metadata: Metadata = { title: "Billing" };

export default function BillingPage() {
  return (
    <RequireAuth>
      <BillingView />
    </RequireAuth>
  );
}
