-- One permissive SELECT policy per role is cheaper to evaluate than two
-- (Supabase advisor: multiple_permissive_policies).

drop policy "Public posts are viewable by everyone" on public.posts;
drop policy "Authors can view their own posts" on public.posts;

create policy "Anonymous users can view public posts"
  on public.posts for select
  to anon
  using (visibility = 'public');

create policy "Users can view public posts and their own posts"
  on public.posts for select
  to authenticated
  using (visibility = 'public' or (select auth.uid()) = author_id);

-- delete_own_account() is intentionally SECURITY DEFINER and callable by
-- authenticated users: it can only ever delete the caller's own auth row.
comment on function public.delete_own_account() is
  'Deletes the calling user (auth.uid()) and cascades to their data. Intentionally SECURITY DEFINER.';
