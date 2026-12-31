-- Step 1 of 2: close anonymous access to everything the public website does not use.
--
-- Why: Supabase default privileges grant anon full table access and EXECUTE on
-- every new function in schema public. Tables created without RLS were therefore
-- readable and writable with the public key, and earlier migrations that only
-- ran "revoke ... from public" left the direct anon grant on SECURITY DEFINER
-- functions in place.
--
-- Order: safe to apply before the matching Angular release. The inquiry forms in
-- production still read back the lead they insert, so leads and
-- lead_inspiration_urls keep their anon SELECT and INSERT here. Step 2
-- (20261231010000_close_anon_lead_reads.sql) removes them after that release.
--
-- Data: no rows are changed. Safe to run more than once, including after step 2.
begin;
set local lock_timeout = '5s';

-- 1. Internal CRM tables that had RLS disabled: active staff only.
do $$
declare
  v_table text;
begin
  foreach v_table in array array[
    'catalog_items', 'tax_regions', 'document_templates',
    'floral_proposals', 'floral_proposal_line_items', 'floral_proposal_components',
    'floral_proposal_shopping_lists', 'floral_proposal_shopping_list_items'
  ] loop
    execute format('alter table public.%I enable row level security', v_table);
    execute format('drop policy if exists %I on public.%I', v_table || '_internal_all', v_table);
    execute format(
      'create policy %I on public.%I for all to authenticated
         using ((select public.is_internal_crm_user()))
         with check ((select public.is_internal_crm_user()))',
      v_table || '_internal_all', v_table);
  end loop;
end;
$$;

-- 2. Tables only Edge Functions use (service_role bypasses RLS), plus an unused
--    copy of portfolio_images. canva_* hold OAuth tokens and PKCE verifiers.
--    RLS with no policy denies every browser role.
do $$
declare
  v_table text;
begin
  foreach v_table in array array[
    'canva_connections', 'canva_oauth_sessions', 'email_messages', 'email_events',
    'portfolio_images_duplicate'
  ] loop
    -- portfolio_images_duplicate was created by hand and may not exist elsewhere.
    if to_regclass(format('public.%I', v_table)) is not null then
      execute format('alter table public.%I enable row level security', v_table);
      execute format('revoke all on public.%I from public, anon, authenticated', v_table);
    end if;
  end loop;
end;
$$;

-- 3. Portfolio: policies existed but RLS was never enabled. Signed-in staff also
--    browse the public pages, so authenticated gets the same read access.
alter table public.portfolio_galleries enable row level security;
alter table public.portfolio_images enable row level security;

drop policy if exists "Public can read active portfolio galleries" on public.portfolio_galleries;
create policy "Public can read active portfolio galleries"
on public.portfolio_galleries for select to anon, authenticated
using (is_active = true);

drop policy if exists "Public can read visible portfolio images" on public.portfolio_images;
create policy "Public can read visible portfolio images"
on public.portfolio_images for select to anon, authenticated
using (
  is_visible = true
  and exists (
    select 1 from public.portfolio_galleries g
    where g.gallery_id = portfolio_images.gallery_id and g.is_active = true
  )
);

-- 4. Table and sequence grants: remove everything from anon except what the
--    public website uses.
do $$
declare
  v_relation record;
begin
  for v_relation in
    select c.relname, c.relkind
    from pg_class c
    where c.relnamespace = 'public'::regnamespace
      and c.relkind in ('r', 'p', 'v', 'm', 'f', 'S')
      and c.relname not in ('leads', 'lead_inspiration_urls')
  loop
    execute format('revoke all on %s public.%I from public, anon',
      case when v_relation.relkind = 'S' then 'sequence' else 'table' end,
      v_relation.relname);
  end loop;
end;
$$;

grant select on public.portfolio_galleries, public.portfolio_images to anon;
revoke update, delete, truncate, references, trigger
  on public.leads, public.lead_inspiration_urls from public, anon;

-- 5. Functions: anon may execute only the four public workshop reads. Staff and
--    service_role access is preserved where it came through PUBLIC.
do $$
declare
  v_function record;
begin
  for v_function in
    select p.oid, p.oid::regprocedure as signature,
      has_function_privilege('authenticated', p.oid, 'execute') as staff,
      has_function_privilege('service_role', p.oid, 'execute') as service
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.prokind in ('f', 'p')
      and p.proname not in (
        'get_public_workshop_listing',
        'get_public_workshop_occurrence',
        'get_public_workshop_occurrence_route',
        'get_public_workshop_sitemap'
      )
      and not exists (
        select 1 from pg_depend d
        where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e'
      )
  loop
    execute format('revoke execute on routine %s from public, anon', v_function.signature);
    if v_function.staff then
      execute format('grant execute on routine %s to authenticated', v_function.signature);
    end if;
    if v_function.service then
      execute format('grant execute on routine %s to service_role', v_function.signature);
    end if;
  end loop;
end;
$$;

-- 6. Stop new objects from being exposed by default. A future public table or
--    RPC must grant anon explicitly in its own migration. New functions still
--    get PostgreSQL's built-in PUBLIC grant, so keep "revoke all ... from public".
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on sequences from anon;
alter default privileges for role postgres in schema public revoke all on functions from anon;

-- 7. Abort the whole migration if anything unexpected is still open.
do $$
declare
  v_open text;
begin
  select string_agg(c.relname, ', ') into v_open
  from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
    and not c.relrowsecurity;
  if v_open is not null then
    raise exception 'Tables without RLS remain: %', v_open;
  end if;

  select string_agg(c.relname, ', ') into v_open
  from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm', 'f')
    and c.relname not in ('leads', 'lead_inspiration_urls')
    and (
      has_table_privilege('anon', c.oid, 'insert, update, delete, truncate')
      or (has_table_privilege('anon', c.oid, 'select')
        and c.relname not in ('portfolio_galleries', 'portfolio_images'))
    );
  if v_open is not null then
    raise exception 'Unexpected anon table grants remain: %', v_open;
  end if;
end;
$$;

commit;
