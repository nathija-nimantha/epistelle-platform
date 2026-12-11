"use client";

import { Check, PartyPopper, Sparkles } from "lucide-react";
import Link from "next/link";
import { AccountNav } from "@/components/account-nav";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { FREE_POST_LIMIT, PREMIUM_PRICE } from "@/lib/constants";
import { STRIPE_PAYMENT_LINK } from "@/lib/env";

const PERKS = [
  "Unlimited posts — public and private",
  "Premium badge next to your name",
  "Payment history in your account",
  "Keep Epistelle independent and ad-free",
];

function checkoutUrl(userId: string, email?: string) {
  const url = new URL(STRIPE_PAYMENT_LINK);
  // Lets the Stripe webhook match the payment to this account.
  url.searchParams.set("client_reference_id", userId);
  if (email) url.searchParams.set("prefilled_email", email);
  return url.toString();
}

export function UpgradeView() {
  const { user, profile, loading } = useAuth();
  const premium = !!profile?.is_premium;

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
      <PageHeader
        eyebrow="Premium"
        title={
          <>
            Write without <em className="font-normal">limits.</em>
          </>
        }
        description={`The free plan includes ${FREE_POST_LIMIT} posts. Premium removes the cap for ${PREMIUM_PRICE} a month.`}
        className="mb-10"
      />
      {user && <AccountNav />}

      <div className="mx-auto grid max-w-4xl items-stretch gap-6 md:grid-cols-[1.2fr_1fr]">
        <div className="relative overflow-hidden rounded-3xl border border-accent/40 bg-card p-8 shadow-xl shadow-accent/[0.06] md:p-10">
          <div className="bg-grain pointer-events-none absolute inset-0 opacity-50 [mask-image:linear-gradient(to_bottom_left,black,transparent_60%)]" />
          <div className="relative">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <Sparkles className="size-6" />
            </span>
            <h2 className="mt-6 font-serif text-3xl font-semibold">Epistelle Premium</h2>
            <p className="mt-3 flex items-baseline gap-2">
              <span className="font-serif text-6xl font-semibold">{PREMIUM_PRICE}</span>
              <span className="text-muted-foreground">/ month</span>
            </p>
            <ul className="my-8 space-y-3.5">
              {PERKS.map((p) => (
                <li key={p} className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  {p}
                </li>
              ))}
            </ul>

            {loading ? (
              <div className="h-12 animate-pulse rounded-full bg-muted" />
            ) : premium ? (
              <div className="flex items-center gap-3 rounded-2xl bg-success-soft px-5 py-4 text-success">
                <PartyPopper className="size-5" />
                <span className="font-medium">You’re Premium. Thank you for your support!</span>
              </div>
            ) : !user ? (
              <Button asChild size="lg" variant="accent" className="w-full">
                <Link href="/sign-up/">Create an account to upgrade</Link>
              </Button>
            ) : STRIPE_PAYMENT_LINK ? (
              <>
                <Button asChild size="lg" variant="accent" className="w-full">
                  <a href={checkoutUrl(user.id, user.email)} rel="noopener noreferrer">
                    Upgrade with Stripe
                  </a>
                </Button>
                <p className="mt-3 text-center text-xs text-muted-foreground">
                  Secure checkout by Stripe. Your Premium status activates automatically after payment.
                </p>
              </>
            ) : (
              <p className="rounded-2xl border border-dashed border-border px-5 py-4 text-sm text-muted-foreground">
                Payments aren’t enabled on this deployment yet. Check back soon!
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-center rounded-3xl border border-border bg-card/50 p-8 md:p-10">
          <h3 className="font-serif text-xl font-semibold">Questions</h3>
          <dl className="mt-6 space-y-6 text-sm">
            <div>
              <dt className="font-medium">What happens to my posts if I cancel?</dt>
              <dd className="mt-1 text-muted-foreground">
                Nothing is deleted. You keep every post; you just can’t create new ones beyond the free limit.
              </dd>
            </div>
            <div>
              <dt className="font-medium">How do payments work?</dt>
              <dd className="mt-1 text-muted-foreground">
                Checkout is handled entirely by Stripe — we never see or store your card details.
              </dd>
            </div>
            <div>
              <dt className="font-medium">Need help?</dt>
              <dd className="mt-1 text-muted-foreground">
                <Link href="/contact/" className="text-accent underline-offset-4 hover:underline">
                  Get in touch
                </Link>{" "}
                and we’ll sort it out.
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
