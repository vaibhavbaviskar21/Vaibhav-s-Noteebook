-- Owner-only access for Vaibhav's Brain. Run in Supabase -> SQL Editor. Safe to run again.
-- First: Authentication -> Users -> Add user, then paste that user's UID below.
-- With the placeholder left in, the script fails and changes nothing.
--
-- No existing policy of yours is dropped. RESTRICTIVE policies are ANDed with whatever policies
-- already exist, so any old "allow everyone" policy stops granting writes.
-- Assumes sections/folders/posts/settings and the "portfolio" bucket belong to this site only.

begin;

create or replace function public.is_owner() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(auth.uid() = 'PASTE-YOUR-USER-UID-HERE'::uuid, false)
$$;
grant execute on function public.is_owner() to anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['sections', 'folders', 'posts', 'settings'] loop
    execute format('alter table public.%I enable row level security', t);

    execute format('drop policy if exists brain_owner_all on public.%I', t);
    execute format('create policy brain_owner_all on public.%I for all to authenticated
                    using (public.is_owner()) with check (public.is_owner())', t);

    execute format('drop policy if exists brain_only_owner_insert on public.%I', t);
    execute format('create policy brain_only_owner_insert on public.%I as restrictive for insert
                    to anon, authenticated with check (public.is_owner())', t);
    execute format('drop policy if exists brain_only_owner_update on public.%I', t);
    execute format('create policy brain_only_owner_update on public.%I as restrictive for update
                    to anon, authenticated using (public.is_owner()) with check (public.is_owner())', t);
    execute format('drop policy if exists brain_only_owner_delete on public.%I', t);
    execute format('create policy brain_only_owner_delete on public.%I as restrictive for delete
                    to anon, authenticated using (public.is_owner())', t);

    execute format('drop policy if exists brain_public_read on public.%I', t);
    if t <> 'posts' then
      execute format('create policy brain_public_read on public.%I for select
                      to anon, authenticated using (true)', t);
    end if;
  end loop;
end $$;

-- Posts: visitors read published posts and scheduled posts whose time has come; drafts/private are owner-only.
create policy brain_public_read on public.posts for select to anon, authenticated
  using (status = 'published' or (status = 'scheduled' and "scheduledAt"::timestamptz <= now()));
drop policy if exists brain_hide_unpublished on public.posts;
create policy brain_hide_unpublished on public.posts as restrictive for select to anon, authenticated
  using (public.is_owner() or status = 'published' or (status = 'scheduled' and "scheduledAt"::timestamptz <= now()));

-- Images: only the owner may change files in the "portfolio" bucket. Other buckets are untouched.
drop policy if exists brain_owner_files on storage.objects;
create policy brain_owner_files on storage.objects for all to authenticated
  using (bucket_id = 'portfolio' and public.is_owner()) with check (bucket_id = 'portfolio' and public.is_owner());
drop policy if exists brain_only_owner_insert on storage.objects;
create policy brain_only_owner_insert on storage.objects as restrictive for insert to anon, authenticated
  with check (bucket_id <> 'portfolio' or public.is_owner());
drop policy if exists brain_only_owner_update on storage.objects;
create policy brain_only_owner_update on storage.objects as restrictive for update to anon, authenticated
  using (bucket_id <> 'portfolio' or public.is_owner()) with check (bucket_id <> 'portfolio' or public.is_owner());
drop policy if exists brain_only_owner_delete on storage.objects;
create policy brain_only_owner_delete on storage.objects as restrictive for delete to anon, authenticated
  using (bucket_id <> 'portfolio' or public.is_owner());

commit;
