import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string | null | undefined): value is string =>
  !!value && UUID_RE.test(value);

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...opts,
  }).format(new Date(iso));
}

export function relativeTime(iso: string) {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  for (const [unit, seconds] of units) {
    if (Math.abs(diff) >= seconds) return rtf.format(Math.round(diff / seconds), unit);
  }
  return "just now";
}

/** Plain text from HTML without executing anything (browser only). */
export function htmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (doc.body.textContent ?? "").replace(/\s+/g, " ").trim();
}

export function makeExcerpt(text: string, max = 220): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : max).trim()}…`;
}

export function wordCount(text: string): number {
  return text ? text.split(/\s+/).filter(Boolean).length : 0;
}

export function readingTime(text: string): string {
  const minutes = Math.max(1, Math.round(wordCount(text) / 225));
  return `${minutes} min read`;
}

export function initials(name: string | null | undefined, fallback = "?") {
  const source = (name ?? "").trim();
  if (!source) return fallback;
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || fallback;
}

/** Escape LIKE wildcards in user input for `.ilike()` filters. */
export function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** Turn Supabase / Postgres errors into short, user-friendly messages. */
export function friendlyError(error: unknown, fallback = "Something went wrong. Please try again."): string {
  const message =
    typeof error === "object" && error && "message" in error ? String((error as { message: unknown }).message) : "";
  if (!message) return fallback;
  if (message.startsWith("FREE_PLAN_LIMIT")) return message.replace(/^FREE_PLAN_LIMIT:\s*/, "").replace(/^t/, "T");
  if (message.startsWith("RATE_LIMITED")) return message.replace(/^RATE_LIMITED:\s*/, "").replace(/^t/, "T");
  if (/Failed to fetch|NetworkError/i.test(message)) return "Network error. Check your connection and try again.";
  if (/JWT|session/i.test(message) && /expired|invalid|missing/i.test(message))
    return "Your session has expired. Please sign in again.";
  if (/check constraint/i.test(message)) return "Some fields are invalid or too long.";
  return fallback;
}
