/** Must match `free_limit` in supabase/migrations/*_initial_schema.sql */
export const FREE_POST_LIMIT = 5;
export const PREMIUM_PRICE = "$4.99";

export const LIMITS = {
  title: 200,
  excerpt: 400,
  content: 200_000,
  displayName: 80,
  bio: 500,
  contactName: 100,
  contactMessageMin: 10,
  contactMessageMax: 5000,
} as const;

export const POST_SUMMARY_COLUMNS =
  "id, author_id, title, excerpt, visibility, created_at, updated_at, author:profiles(display_name, is_premium)";
