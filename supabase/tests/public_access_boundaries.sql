-- Run after 20261231010000_close_anon_lead_reads.sql in an isolated database.
-- All fixtures roll back. Local runner: node scripts/test-public-access-migrations.cjs
begin;

-- Catalog-wide boundary: catches any table or function added without a decision.
do $$
declare
  v_found text;
begin
  select string_agg(c.relname, ', ' order by c.relname) into v_found
  from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
    and not c.relrowsecurity;
  if v_found is not null then raise exception 'RLS is disabled on: %', v_found; end if;

  select string_agg(c.relname, ', ' order by c.relname) into v_found
  from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm', 'f')
    and has_any_column_privilege('anon', c.oid, 'select');
  if v_found is distinct from 'portfolio_galleries, portfolio_images' then
    raise exception 'anon can select from: %', v_found;
  end if;

  select string_agg(c.relname, ', ' order by c.relname) into v_found
  from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm', 'f')
    and (has_any_column_privilege('anon', c.oid, 'insert, update')
      or has_table_privilege('anon', c.oid, 'delete, truncate'));
  if v_found is distinct from 'lead_inspiration_urls, leads' then
    raise exception 'anon can write to: %', v_found;
  end if;

  select string_agg(a.attname, ', ' order by a.attname) into v_found
  from pg_attribute a
  where a.attrelid = 'public.leads'::regclass and a.attnum > 0 and not a.attisdropped
    and has_column_privilege('anon', a.attrelid, a.attnum, 'insert')
    and a.attname in ('status', 'assigned_user_id', 'decline_reason', 'converted_project_id',
      'converted_primary_contact_id', 'converted_at', 'declined_at', 'last_contacted_at',
      'consultation_completed_at', 'consultation_scheduled_at', 'created_at', 'updated_at',
      'payment_conversion_command_key');
  if v_found is not null then raise exception 'anon can set CRM-owned lead columns: %', v_found; end if;

  select string_agg(distinct p.proname::text, ', ' order by p.proname::text) into v_found
  from pg_proc p
  where p.pronamespace = 'public'::regnamespace
    and has_function_privilege('anon', p.oid, 'execute')
    and not exists (select 1 from pg_depend d
      where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e');
  if v_found is distinct from 'get_public_workshop_listing, get_public_workshop_occurrence, '
      || 'get_public_workshop_occurrence_route, get_public_workshop_sitemap' then
    raise exception 'anon can execute: %', v_found;
  end if;
end;
$$;

insert into auth.users(id, email) values
  ('31000000-0000-4000-8000-000000000001', 'access-staff@example.com'),
  ('31000000-0000-4000-8000-000000000002', 'access-norole@example.com'),
  ('31000000-0000-4000-8000-000000000003', 'access-inactive@example.com');
insert into public.profiles(id, email, is_active) values
  ('31000000-0000-4000-8000-000000000001', 'access-staff@example.com', true),
  ('31000000-0000-4000-8000-000000000002', 'access-norole@example.com', true),
  ('31000000-0000-4000-8000-000000000003', 'access-inactive@example.com', false)
on conflict (id) do update set is_active = excluded.is_active;
insert into public.user_roles(user_id, role) values
  ('31000000-0000-4000-8000-000000000001', 'staff'),
  ('31000000-0000-4000-8000-000000000003', 'staff');
insert into public.catalog_items(name, item_type, unit_type) values ('Access rose', 'flower', 'stem');
insert into public.tax_regions(name, tax_rate) values ('Access region', 0.07);
insert into public.email_messages(to_email, from_email, subject, template_key, message_role)
values ('access@example.com', 'studio@example.com', 'Access', 'access', 'client_confirmation');

-- Fails unless the statement is rejected with insufficient_privilege, which is
-- also the code for a row that violates an RLS check.
create function pg_temp.assert_denied(p_statement text) returns void language plpgsql as $$
begin
  begin
    execute p_statement;
  exception when insufficient_privilege then
    return;
  end;
  raise exception 'Expected denial: %', p_statement;
end;
$$;
grant execute on function pg_temp.assert_denied(text) to anon, authenticated;

-- Visitor: both inquiry forms, exactly as LeadRepositoryService submits them.
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

insert into public.leads(lead_id, service_type, event_type, first_name, last_name, email, phone,
  preferred_contact_method, event_date, inquiry_message, source)
values ('32000000-0000-4000-8000-000000000001', 'birthday', 'general', 'Access', 'General',
  'access-general@example.com', null, 'email', null, 'Hello', 'other');

insert into public.leads(lead_id, service_type, event_type, first_name, last_name,
  partner_first_name, partner_last_name, email, phone, preferred_contact_method, event_date,
  ceremony_venue_name, ceremony_venue_city, ceremony_venue_state, ceremony_venue_address,
  ceremony_venue_zipcode, ceremony_start_time, reception_venue_name, reception_venue_city,
  reception_venue_state, reception_venue_address, reception_venue_zipcode, reception_start_time,
  event_start_time, budget_range, guest_count, inquiry_message, planner_name, planner_phone,
  planner_email, source)
values ('32000000-0000-4000-8000-000000000002', 'full-service wedding', 'wedding', 'Access',
  'Wedding', 'Pat', 'Doe', 'access-wedding@example.com', '555-0100', 'phone', '2099-06-01',
  'Hall', 'Providence', 'RI', '1 Main St', '02903', '15:00', 'Barn', 'Newport', 'RI', '2 Main St',
  '02840', '17:00', null, '$3,000', 80, 'Hello', 'Planner', '555-0101', 'planner@example.com', 'google');

insert into public.lead_inspiration_urls(lead_id, url) values
  ('32000000-0000-4000-8000-000000000002', 'https://example.com/a'),
  ('32000000-0000-4000-8000-000000000002', 'https://example.com/b');

select pg_temp.assert_denied(statement) from (values
  ('select * from public.leads'),
  ('select lead_id from public.leads'),
  ('select count(*) from public.leads'),
  ('select url from public.lead_inspiration_urls'),
  ('select * from public.email_messages'),
  ('select * from public.email_events'),
  ('select * from public.canva_connections'),
  ('select * from public.canva_oauth_sessions'),
  ('select * from public.catalog_items'),
  ('select * from public.tax_regions'),
  ('select * from public.floral_proposals'),
  ('update public.leads set status = ''declined'''),
  ('delete from public.leads'),
  ('delete from public.lead_inspiration_urls'),
  ('insert into public.catalog_items(name, item_type, unit_type) values (''x'', ''flower'', ''stem'')'),
  ('update public.tax_regions set tax_rate = 0'),
  ('delete from public.email_messages'),
  ('update public.portfolio_galleries set is_active = false'),
  -- Reading the row back is what older bundles did.
  ('insert into public.leads(service_type, first_name, last_name, email)
    values (''other'', ''Old'', ''Bundle'', ''old-bundle@example.com'') returning lead_id'),
  ('insert into public.leads(service_type, first_name, last_name, email, status)
    values (''other'', ''Forged'', ''Status'', ''forged@example.com'', ''converted'')'),
  ('insert into public.leads(service_type, first_name, last_name, email, assigned_user_id)
    values (''other'', ''Forged'', ''Owner'', ''forged@example.com'', ''31000000-0000-4000-8000-000000000001'')')
) as denied(statement);

do $$
begin
  perform count(*) from public.portfolio_galleries;
  perform count(*) from public.portfolio_images;
  perform * from public.get_public_workshop_listing();
  perform * from public.get_public_workshop_sitemap();
end;
$$;

-- Signed-in account without a CRM role, then a deactivated staff account.
set local role authenticated;
set local request.jwt.claims = '{"sub":"31000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$
begin
  if exists (select 1 from public.leads) or exists (select 1 from public.catalog_items)
    or exists (select 1 from public.tax_regions) then
    raise exception 'An account without a CRM role can read CRM rows';
  end if;
end;
$$;
select pg_temp.assert_denied(
  'insert into public.catalog_items(name, item_type, unit_type) values (''x'', ''flower'', ''stem'')');

set local request.jwt.claims = '{"sub":"31000000-0000-4000-8000-000000000003","role":"authenticated"}';
do $$
begin
  if exists (select 1 from public.catalog_items) then
    raise exception 'A deactivated staff account can read catalog items';
  end if;
end;
$$;

-- Active staff: the CRM keeps working.
set local request.jwt.claims = '{"sub":"31000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$
declare
  v_item uuid;
  v_region uuid;
  v_proposal uuid;
  v_line uuid;
  v_list uuid;
  v_lead public.leads;
begin
  select * into strict v_lead from public.leads where lead_id = '32000000-0000-4000-8000-000000000002';
  if v_lead.status <> 'new' or v_lead.assigned_user_id is not null then
    raise exception 'Submitted lead did not take the CRM defaults';
  end if;
  if (select count(*) from public.lead_inspiration_urls where lead_id = v_lead.lead_id) <> 2 then
    raise exception 'Staff cannot read inspiration URLs';
  end if;
  if (select count(*) from public.lead_activity where lead_id = v_lead.lead_id) <> 1 then
    raise exception 'Lead insert trigger did not log activity';
  end if;
  if exists (select 1 from public.leads where email in ('old-bundle@example.com', 'forged@example.com')) then
    raise exception 'A rejected submission left a row behind';
  end if;
  update public.leads set status = 'contacted' where lead_id = v_lead.lead_id returning * into strict v_lead;
  insert into public.leads(lead_id, service_type, first_name, last_name, email)
  values (gen_random_uuid(), 'other', 'CRM', 'Created', 'crm-created@example.com');

  insert into public.catalog_items(name, item_type, unit_type) values ('Staff rose', 'flower', 'stem')
  returning item_id into strict v_item;
  update public.catalog_items set base_unit_cost = 2 where item_id = v_item returning item_id into strict v_item;
  insert into public.tax_regions(name, tax_rate) values ('Staff region', 0.05)
  returning tax_region_id into strict v_region;
  insert into public.floral_proposals(lead_id, tax_region_id, version, customer_email)
  values (v_lead.lead_id, v_region, 1, v_lead.email) returning floral_proposal_id into strict v_proposal;
  insert into public.floral_proposal_line_items(floral_proposal_id, item_name)
  values (v_proposal, 'Bouquet') returning floral_proposal_line_item_id into strict v_line;
  insert into public.floral_proposal_components(floral_proposal_line_item_id, catalog_item_id, catalog_item_name)
  values (v_line, v_item, 'Staff rose');
  insert into public.floral_proposal_shopping_lists(floral_proposal_id)
  values (v_proposal) returning floral_proposal_shopping_list_id into strict v_list;
  insert into public.floral_proposal_shopping_list_items(floral_proposal_shopping_list_id, item_name, item_type, unit_type)
  values (v_list, 'Staff rose', 'flower', 'stem');
  delete from public.floral_proposal_components where floral_proposal_line_item_id = v_line;
  delete from public.floral_proposals where floral_proposal_id = v_proposal;
  delete from public.catalog_items where item_id = v_item;
  if exists (select 1 from public.catalog_items where item_id = v_item) then
    raise exception 'Staff cannot delete catalog items';
  end if;
  perform count(*) from public.portfolio_galleries;
  if not public.is_internal_crm_user() then raise exception 'Staff check failed'; end if;
end;
$$;
select pg_temp.assert_denied('select access_token from public.canva_connections');

-- Edge Functions.
reset role;
set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';
do $$
declare
  v_message uuid;
begin
  perform 1 from public.leads where lead_id = '32000000-0000-4000-8000-000000000001';
  if not found then raise exception 'service_role cannot read the submitted lead'; end if;
  insert into public.email_messages(related_table, related_id, to_email, from_email, subject, template_key, message_role)
  values ('leads', '32000000-0000-4000-8000-000000000001', 'a@example.com', 'b@example.com', 's', 't', 'client_confirmation')
  returning email_message_id into strict v_message;
  update public.email_messages set status = 'accepted' where email_message_id = v_message
  returning email_message_id into strict v_message;
  perform count(*) from public.canva_connections;
end;
$$;

-- New objects must not be exposed by default.
reset role;
create table public.access_default_probe(id integer);
do $$
begin
  if has_table_privilege('anon', 'public.access_default_probe', 'select, insert, update, delete') then
    raise exception 'New tables are still granted to anon by default';
  end if;
end;
$$;

rollback;
