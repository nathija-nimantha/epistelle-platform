import { Check, Feather, Lock, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { HeroCta } from "@/components/home/hero-cta";
import { LatestPosts } from "@/components/home/latest-posts";
import { Button } from "@/components/ui/button";
import { FREE_POST_LIMIT, PREMIUM_PRICE } from "@/lib/constants";

const FEATURES = [
  {
    icon: Feather,
    title: "A calm, focused editor",
    body: "Headings, quotes, lists and links — everything a long-form writer needs, nothing that gets in the way.",
  },
  {
    icon: Lock,
    title: "Public or private, per post",
    body: "Publish to the world or keep a draft just for yourself. Change your mind any time with one click.",
  },
  {
    icon: ShieldCheck,
    title: "Private by design",
    body: "Your e-mail is never shown to readers, and every row of data is locked down with database-level security.",
  },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="bg-grain pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-16 px-5 pb-24 pt-20 sm:px-8 md:pt-28 lg:grid-cols-[1.15fr_1fr]">
          <div className="animate-fade-up">
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="size-1.5 rounded-full bg-accent" /> A home for long-form writing
            </p>
            <h1 className="font-serif text-5xl font-semibold leading-[1.02] tracking-tight text-balance sm:text-6xl lg:text-7xl">
              Write letters
              <br />
              to the <em className="font-normal text-accent">world.</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Epistelle is a quiet, beautiful place to draft, publish and share your essays and stories. No
              feeds to chase, no noise — just your words and the people who want to read them.
            </p>
            <div className="mt-9">
              <HeroCta />
            </div>
          </div>

          {/* Decorative letter stack */}
          <div aria-hidden="true" className="relative mx-auto hidden h-[420px] w-full max-w-md lg:block">
            <div className="absolute inset-x-8 top-10 h-80 rotate-6 rounded-2xl border border-border bg-muted" />
            <div className="absolute inset-x-4 top-5 h-80 -rotate-3 rounded-2xl border border-border bg-card/80" />
            <div className="absolute inset-0 h-[22rem] rounded-2xl border border-border bg-card p-8 shadow-2xl shadow-black/[0.06] animate-fade-up [animation-delay:150ms]">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="inline-flex size-6 items-center justify-center rounded-full bg-accent-soft font-serif text-[10px] font-semibold text-accent">
                  AL
                </span>
                Ada Lovelace · 6 min read
              </div>
              <p className="mt-6 font-serif text-[28px] font-semibold leading-tight">On the poetry of engines</p>
              <div className="mt-5 space-y-2.5">
                <div className="h-2.5 w-full rounded bg-muted" />
                <div className="h-2.5 w-11/12 rounded bg-muted" />
                <div className="h-2.5 w-4/5 rounded bg-muted" />
              </div>
              <blockquote className="mt-6 border-l-2 border-accent pl-4 font-serif text-lg italic text-muted-foreground">
                “That brain of mine is something more than merely mortal.”
              </blockquote>
              <div className="mt-6 space-y-2.5">
                <div className="h-2.5 w-full rounded bg-muted" />
                <div className="h-2.5 w-3/5 rounded bg-muted" />
              </div>
            </div>
            <span className="absolute -right-3 -top-3 inline-flex rotate-12 items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground shadow-lg">
              <Sparkles className="size-3.5" /> Published
            </span>
          </div>
        </div>
      </section>

      {/* Latest */}
      <section className="mx-auto w-full max-w-6xl px-5 py-24 sm:px-8">
        <div className="mb-10 flex items-end justify-between gap-6">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-accent">Fresh off the press</p>
            <h2 className="font-serif text-4xl font-semibold tracking-tight">Latest letters</h2>
          </div>
          <Button asChild variant="link" className="hidden sm:inline-flex">
            <Link href="/explore/">See all posts →</Link>
          </Button>
        </div>
        <LatestPosts />
      </section>

      {/* Features */}
      <section className="border-y border-border bg-card/50">
        <div className="mx-auto grid max-w-6xl gap-px px-5 py-24 sm:px-8 md:grid-cols-3 md:gap-12">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="py-6 md:py-0">
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-5 font-serif text-2xl font-semibold">{title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="mx-auto w-full max-w-6xl px-5 py-24 sm:px-8">
        <div className="mx-auto mb-14 max-w-xl text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-accent">Pricing</p>
          <h2 className="font-serif text-4xl font-semibold tracking-tight">Simple, honest plans</h2>
          <p className="mt-3 text-muted-foreground">Start free. Upgrade when your drawer of drafts overflows.</p>
        </div>
        <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
          <PlanCard
            name="Free"
            price="$0"
            cadence="forever"
            features={[`Up to ${FREE_POST_LIMIT} posts`, "Public & private posts", "Rich-text editor", "Light & dark themes"]}
            cta={{ href: "/sign-up/", label: "Create a free account" }}
          />
          <PlanCard
            highlighted
            name="Premium"
            price={PREMIUM_PRICE}
            cadence="per month"
            features={["Unlimited posts", "Premium badge on your profile", "Payment history", "Support the project"]}
            cta={{ href: "/upgrade/", label: "Go Premium" }}
          />
        </div>
      </section>

      {/* CTA band */}
      <section className="px-5 pb-24 sm:px-8">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-primary px-8 py-16 text-center text-primary-foreground md:py-20">
          <div className="bg-grain pointer-events-none absolute inset-0 opacity-20" />
          <h2 className="relative font-serif text-4xl font-semibold tracking-tight text-balance md:text-5xl">
            Every great letter starts with a <em className="font-normal">blank page.</em>
          </h2>
          <p className="relative mx-auto mt-4 max-w-lg text-primary-foreground/70">
            Join Epistelle today and publish your first post in minutes.
          </p>
          <div className="relative mt-8 flex justify-center">
            <Button asChild size="lg" variant="accent">
              <Link href="/sign-up/">Start writing</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

function PlanCard({
  name,
  price,
  cadence,
  features,
  cta,
  highlighted,
}: {
  name: string;
  price: string;
  cadence: string;
  features: string[];
  cta: { href: string; label: string };
  highlighted?: boolean;
}) {
  return (
    <div
      className={`relative flex flex-col rounded-2xl border p-8 ${
        highlighted ? "border-accent/50 bg-card shadow-xl shadow-accent/[0.06]" : "border-border bg-card/60"
      }`}
    >
      {highlighted && (
        <span className="absolute -top-3 left-8 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
          Most loved
        </span>
      )}
      <h3 className="font-serif text-2xl font-semibold">{name}</h3>
      <p className="mt-4 flex items-baseline gap-2">
        <span className="font-serif text-5xl font-semibold">{price}</span>
        <span className="text-sm text-muted-foreground">{cadence}</span>
      </p>
      <ul className="my-8 space-y-3">
        {features.map((f) => (
          <li key={f} className="flex items-center gap-3 text-[15px]">
            <Check className="size-4 shrink-0 text-accent" /> {f}
          </li>
        ))}
      </ul>
      <Button asChild className="mt-auto" variant={highlighted ? "accent" : "outline"}>
        <Link href={cta.href}>{cta.label}</Link>
      </Button>
    </div>
  );
}
