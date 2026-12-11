/** Public, build-time configuration. All of these values end up in the browser bundle. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const STRIPE_PAYMENT_LINK = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK ?? "";
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Absolute URL for a path inside the app (adds the GitHub Pages base path). Browser only. */
export function appUrl(path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${window.location.origin}${BASE_PATH}${clean}`;
}

/**
 * Only allow redirects to same-site relative paths ("/dashboard/"),
 * never to "//evil.com", "https://..." or "/\evil.com".
 */
export function safeNextPath(value: string | null | undefined, fallback = "/dashboard/"): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f]/.test(value)) return fallback;
  return value;
}
