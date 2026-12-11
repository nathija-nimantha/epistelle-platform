import { Feather, HeartHandshake, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description: "Why Epistelle exists and what we believe about writing on the web.",
};

const VALUES = [
  {
    icon: Feather,
    title: "Words first",
    body: "Beautiful typography, a calm editor, and nothing competing for your reader’s attention.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy by default",
    body: "New posts start private. Your e-mail is never published. Delete your account any time — everything goes with it.",
  },
  {
    icon: HeartHandshake,
    title: "Funded by writers",
    body: "No ads, no tracking. Premium subscriptions keep the lights on and the platform independent.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8">
      <div className="mx-auto max-w-3xl text-center animate-fade-up">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-accent">About Epistelle</p>
        <h1 className="font-serif text-5xl font-semibold leading-tight tracking-tight text-balance md:text-6xl">
          An <em className="font-normal">epistle</em> is a letter written with intention.
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
          We built Epistelle for people who still believe in writing things down properly — essays, notes, stories
          and letters that deserve more than a fleeting post in an endless feed.
        </p>
      </div>

      <div className="prose prose-epistelle mx-auto mt-20 max-w-[680px]">
        <p>
          The web used to be full of personal pages: quiet corners where someone shared what they’d learned, what
          they loved, or what kept them up at night. Epistelle is our small attempt to bring that feeling back.
        </p>
        <p>
          Whether you’re a seasoned writer or putting your first thoughts into words, you get the same tools: a
          focused editor, a reading experience that treats your words with respect, and full control over who sees
          what. Publish to the world, or keep a post just for yourself — and change your mind whenever you like.
        </p>
        <blockquote>Every voice matters. Every letter deserves a reader.</blockquote>
      </div>

      <div className="mt-20 grid gap-6 md:grid-cols-3">
        {VALUES.map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-2xl border border-border bg-card p-7">
            <span className="inline-flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Icon className="size-5" />
            </span>
            <h2 className="mt-5 font-serif text-xl font-semibold">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
          </div>
        ))}
      </div>

      <div className="mt-20 flex flex-col items-center gap-4 text-center">
        <h2 className="font-serif text-3xl font-semibold">Have a question or an idea?</h2>
        <div className="flex gap-3">
          <Button asChild>
            <Link href="/contact/">Contact us</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/explore/">Read the latest</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
