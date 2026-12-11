"use client";

import { Clock, Mail, MessageSquareHeart, Send } from "lucide-react";
import { useState } from "react";
import { FormAlert } from "@/components/auth-shell";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";
import { LIMITS } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabase } from "@/lib/supabase";
import { friendlyError } from "@/lib/utils";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactForm() {
  const { user, profile } = useAuth();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    // Honeypot: real people never see or fill this field.
    if (String(form.get("website") ?? "")) return setSent(true);

    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const body = message.trim();

    if (!name) return setError("Please tell us your name.");
    if (!EMAIL_RE.test(email) || email.length > 254) return setError("Please enter a valid e-mail address.");
    if (body.length < LIMITS.contactMessageMin)
      return setError(`Your message should be at least ${LIMITS.contactMessageMin} characters.`);

    setPending(true);
    setError("");
    const { error } = await getSupabase()
      .from("contact_messages")
      .insert({ name: name.slice(0, LIMITS.contactName), email, message: body.slice(0, LIMITS.contactMessageMax) });
    setPending(false);

    if (error) return setError(friendlyError(error, "We couldn’t send your message. Please try again later."));
    setSent(true);
    setMessage("");
  };

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-14 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.15fr]">
      <div>
        <PageHeader
          eyebrow="Contact"
          title={
            <>
              Write <em className="font-normal">to us.</em>
            </>
          }
          description="Questions, feedback, bug reports or just a kind word — we read every message."
        />
        <ul className="mt-10 space-y-5">
          {[
            { icon: MessageSquareHeart, title: "Feedback welcome", body: "Ideas for features or improvements are always appreciated." },
            { icon: Clock, title: "Quick replies", body: "We usually answer within two working days." },
            { icon: Mail, title: "Private", body: "Your details are only used to reply to your message." },
          ].map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-4">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Icon className="size-5" />
              </span>
              <div>
                <p className="font-medium">{title}</p>
                <p className="text-sm text-muted-foreground">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-3xl border border-border bg-card p-6 shadow-xl shadow-black/[0.03] sm:p-9">
        {sent ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 py-12 text-center">
            <span className="inline-flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
              <Send className="size-6" />
            </span>
            <h2 className="font-serif text-2xl font-semibold">Message sent</h2>
            <p className="max-w-xs text-sm text-muted-foreground">Thanks for reaching out — we’ll get back to you soon.</p>
            <Button variant="outline" onClick={() => setSent(false)}>
              Send another
            </Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="grid gap-5" noValidate>
            {error && <FormAlert>{error}</FormAlert>}
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  name="name"
                  autoComplete="name"
                  maxLength={LIMITS.contactName}
                  defaultValue={profile?.display_name ?? ""}
                  key={profile?.display_name ?? "anon"}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  defaultValue={user?.email ?? ""}
                  key={user?.email ?? "anon"}
                  required
                />
              </div>
            </div>
            <div className="hidden" aria-hidden="true">
              <label htmlFor="website">Website</label>
              <input id="website" name="website" tabIndex={-1} autoComplete="off" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                name="message"
                rows={7}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={LIMITS.contactMessageMax}
                placeholder="How can we help?"
                required
              />
              <p className="text-right text-xs text-muted-foreground">
                {message.length}/{LIMITS.contactMessageMax}
              </p>
            </div>
            <Button type="submit" size="lg" disabled={pending || !isSupabaseConfigured}>
              {pending ? "Sending…" : "Send message"} <Send />
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
