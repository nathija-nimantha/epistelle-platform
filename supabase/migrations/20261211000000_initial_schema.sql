-- ============================================================================
-- Epistelle v2 — initial schema
--
-- Security model
--   * The site is static (GitHub Pages); the browser talks to Supabase with
--     the public anon key. Every table therefore has Row Level Security ON and
--     the default table privileges for `anon` / `authenticated` are revoked and
--     re-granted per column, so clients can only touch what they must.
--   * Profiles are created by a trigger on auth.users (clients cannot insert).
--   * `is_premium` can only be changed by the service role (Stripe webhook).
--   * The free-plan post limit and contact-form rate limits are enforced in
--     the database, not just in the UI.
--   * E-mail addresses stay in auth.users and are never exposed to other users.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.post_visibility as enum ('public', 'private');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text check (display_name is null or char_length(btrim(display_name)) between 1 and 80),
  bio           text check (bio is null or char_length(bio) <= 500),
  is_premium    boolean not null default false,
  premium_since timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
comment on table public.profiles is 'Public author profile. One row per auth user, created by trigger.';

create table public.posts (
  id         uuid primary key default gen_random_uuid(),
  author_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title      text not null check (char_length(btrim(title)) between 1 and 200),
  excerpt    text not null default '' check (char_length(excerpt) <= 400),
  content    text not null check (char_length(content) between 1 and 200000),
  visibility public.post_visibility not null default 'private',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on column public.posts.content is 'Rich-text HTML. Always sanitised with DOMPurify before rendering.';

create index posts_author_created_idx on public.posts (author_id, created_at desc);
create index posts_public_created_idx on public.posts (created_at desc) where visibility = 'public';

create table public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users (id) on delete set null,
  name       text not null check (char_length(btrim(name)) between 1 and 100),
  email      text not null check (
               char_length(email) <= 254
               and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
             ),
  message    text not null check (char_length(btrim(message)) between 10 and 5000),
  created_at timestamptz not null default now()
);
create index contact_messages_email_created_idx on public.contact_messages (lower(email), created_at desc);
create index contact_messages_created_idx on public.contact_messages (created_at desc);

create table public.payments (
  id         text primary key, -- Stripe Checkout Session id
  user_id    uuid not null references public.profiles (id) on delete cascade,
  amount     integer not null check (amount >= 0), -- minor units (cents)
  currency   text not null check (char_length(currency) = 3),
  status     text not null,
  created_at timestamptz not null default now()
);
create index payments_user_created_idx on public.payments (user_id, created_at desc);

-- Private mapping used by the Stripe webhook only (no client access at all).
create table public.billing_customers (
  user_id            uuid primary key references public.profiles (id) on delete cascade,
  stripe_customer_id text not null unique,
  created_at         timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Trigger functions
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Create a profile for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_name text := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '');
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(requested_name, 80))
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Free plan: at most 5 posts. Premium: unlimited.
create or replace function public.enforce_post_quota()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  free_limit constant integer := 5;
  premium    boolean;
  post_count integer;
begin
  -- serialise concurrent inserts for the same author to avoid races
  perform pg_advisory_xact_lock(hashtextextended(new.author_id::text, 0));

  select p.is_premium into premium from public.profiles p where p.id = new.author_id;
  if coalesce(premium, false) then
    return new;
  end if;

  select count(*) into post_count from public.posts where author_id = new.author_id;
  if post_count >= free_limit then
    raise exception 'FREE_PLAN_LIMIT: the free plan allows up to % posts. Upgrade to Premium for unlimited posts.', free_limit
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

-- Contact form: stamp server-side fields and rate-limit.
create or replace function public.enforce_contact_rules()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.user_id    := auth.uid();
  new.created_at := now();
  new.email      := lower(btrim(new.email));
  new.name       := btrim(new.name);

  if (select count(*) from public.contact_messages
       where lower(email) = new.email and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'RATE_LIMITED: too many messages from this address, please try again later.'
      using errcode = 'P0001';
  end if;

  if (select count(*) from public.contact_messages
       where created_at > now() - interval '1 minute') >= 20 then
    raise exception 'RATE_LIMITED: the contact form is busy, please try again in a minute.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

-- Posts: authors cannot forge timestamps or move a post to another author.
create or replace function public.protect_post_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
    new.updated_at := now();
  else
    new.author_id  := old.author_id;
    new.created_at := old.created_at;
    new.updated_at := now();
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger posts_protect_columns
  before insert or update on public.posts
  for each row execute function public.protect_post_columns();

create trigger posts_enforce_quota
  before insert on public.posts
  for each row execute function public.enforce_post_quota();

create trigger contact_messages_enforce_rules
  before insert on public.contact_messages
  for each row execute function public.enforce_contact_rules();

-- ---------------------------------------------------------------------------
-- RPC: let a signed-in user permanently delete their own account.
-- Cascades to profile, posts and payments.
-- ---------------------------------------------------------------------------
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  delete from auth.users where id = uid;
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges — least privilege per column
-- ---------------------------------------------------------------------------
revoke all on public.profiles, public.posts, public.contact_messages,
              public.payments, public.billing_customers
  from anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant update (display_name, bio) on public.profiles to authenticated;

grant select on public.posts to anon, authenticated;
grant insert (title, excerpt, content, visibility) on public.posts to authenticated;
grant update (title, excerpt, content, visibility) on public.posts to authenticated;
grant delete on public.posts to authenticated;

grant insert (name, email, message) on public.contact_messages to anon, authenticated;

grant select on public.payments to authenticated;

-- Functions: nothing is callable by clients except delete_own_account.
revoke execute on function
  public.set_updated_at(),
  public.handle_new_user(),
  public.enforce_post_quota(),
  public.enforce_contact_rules(),
  public.protect_post_columns(),
  public.delete_own_account()
  from public, anon, authenticated;

grant execute on function public.delete_own_account() to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.posts             enable row level security;
alter table public.contact_messages  enable row level security;
alter table public.payments          enable row level security;
alter table public.billing_customers enable row level security;

-- profiles
create policy "Profiles are viewable by everyone"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- posts
create policy "Public posts are viewable by everyone"
  on public.posts for select
  to anon, authenticated
  using (visibility = 'public');

create policy "Authors can view their own posts"
  on public.posts for select
  to authenticated
  using ((select auth.uid()) = author_id);

create policy "Authors can create posts"
  on public.posts for insert
  to authenticated
  with check ((select auth.uid()) = author_id);

create policy "Authors can update their own posts"
  on public.posts for update
  to authenticated
  using ((select auth.uid()) = author_id)
  with check ((select auth.uid()) = author_id);

create policy "Authors can delete their own posts"
  on public.posts for delete
  to authenticated
  using ((select auth.uid()) = author_id);

-- contact_messages: write-only for clients (read them in the dashboard)
create policy "Anyone can send a contact message"
  on public.contact_messages for insert
  to anon, authenticated
  with check (true);

-- payments: read your own; written only by the service role (webhook)
create policy "Users can view their own payments"
  on public.payments for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- billing_customers: no policies => no client access.
