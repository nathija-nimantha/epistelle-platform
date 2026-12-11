-- Keep-alive heartbeat.
--
-- Free-plan Supabase projects are paused after a period of inactivity. The
-- "Supabase keep-alive" GitHub Actions workflow calls public.keepalive() once a
-- week, which writes one row here so the project always has recent activity.
--
-- The function is callable with the public (publishable) key so no secret key has
-- to be stored in GitHub. It can only bump this one row, at most once an hour, so
-- calling it repeatedly does nothing useful.

create table public.keepalive (
  id          smallint    primary key default 1 check (id = 1),
  pinged_at   timestamptz not null default now(),
  ping_count  bigint      not null default 0
);

comment on table public.keepalive is
  'Single-row heartbeat written by the keep-alive workflow so the free project is not paused.';

alter table public.keepalive enable row level security;
-- No policies and no grants: clients can neither read nor write the table directly.
revoke all on public.keepalive from public, anon, authenticated;

insert into public.keepalive (id) values (1);

create function public.keepalive()
returns timestamptz
language sql
security definer
set search_path = ''
as $$
  update public.keepalive
     set pinged_at  = now(),
         ping_count = ping_count + 1
   where id = 1
     and pinged_at < now() - interval '1 hour';
  select pinged_at from public.keepalive where id = 1;
$$;

comment on function public.keepalive() is
  'Heartbeat for the keep-alive workflow. Intentionally SECURITY DEFINER and callable by anon; throttled to one write per hour.';

revoke execute on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated;
