"use client";

import { Receipt } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AccountNav } from "@/components/account-nav";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth-context";
import { getSupabase } from "@/lib/supabase";
import type { Payment } from "@/lib/types";
import { formatDate, friendlyError } from "@/lib/utils";

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: currency.toUpperCase() }).format(amount / 100);
  } catch {
    return `${(amount / 100).toFixed(2)} ${currency.toUpperCase()}`;
  }
}

export function BillingView() {
  const { user, profile } = useAuth();
  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    getSupabase()
      .from("payments")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(friendlyError(error, "Couldn’t load your payment history."));
        else setPayments(data as Payment[]);
      });
  }, [user]);

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
      <PageHeader eyebrow="Account" title="Billing" description="Your plan and payment history." className="mb-10" />
      <AccountNav />

      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between rounded-2xl border border-border bg-card p-6">
          <div>
            <p className="text-sm text-muted-foreground">Current plan</p>
            <p className="mt-1 font-serif text-2xl font-semibold">{profile?.is_premium ? "Premium" : "Free"}</p>
          </div>
          {!profile?.is_premium && (
            <Button asChild variant="accent">
              <Link href="/upgrade/">Upgrade</Link>
            </Button>
          )}
        </div>

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : payments === null ? (
          <Skeleton className="h-40 w-full rounded-2xl" />
        ) : payments.length === 0 ? (
          <EmptyState icon={Receipt} title="No payments yet">
            Your receipts will appear here after you upgrade.
          </EmptyState>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Payment history</caption>
              <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">Date</th>
                  <th scope="col" className="px-5 py-3 font-medium">Amount</th>
                  <th scope="col" className="px-5 py-3 font-medium">Status</th>
                  <th scope="col" className="px-5 py-3 font-medium">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-4">{formatDate(p.created_at)}</td>
                    <td className="px-5 py-4 font-medium">{money(p.amount, p.currency)}</td>
                    <td className="px-5 py-4">
                      <Badge variant={p.status === "succeeded" ? "success" : "default"} className="capitalize">
                        {p.status}
                      </Badge>
                    </td>
                    <td className="max-w-40 truncate px-5 py-4 font-mono text-xs text-muted-foreground">{p.id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
