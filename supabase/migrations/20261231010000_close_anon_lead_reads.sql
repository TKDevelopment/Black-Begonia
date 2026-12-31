-- Step 2 of 2: anonymous visitors can submit an inquiry but never read one.
--
-- ORDER MATTERS: apply only after the Angular release in which
-- LeadRepositoryService generates lead_id in the browser and inserts without
-- reading the row back. Older bundles use insert().select(), which needs SELECT;
-- after this migration their submissions fail with 42501 and save nothing.
--
-- Data: no rows are changed. Safe to run more than once.
begin;
set local lock_timeout = '5s';

alter table public.leads enable row level security;
alter table public.lead_inspiration_urls enable row level security;

drop policy if exists "Allow anons to select" on public.leads;
drop policy if exists "Allow anons to select" on public.lead_inspiration_urls;

-- Column grants limit what a visitor can set. CRM-owned columns (status,
-- assignment, conversion, timestamps) always take their defaults.
revoke all on public.leads, public.lead_inspiration_urls from public, anon;

grant insert (
  lead_id, service_type, event_type,
  first_name, last_name, partner_first_name, partner_last_name,
  email, phone, preferred_contact_method, event_date,
  ceremony_venue_name, ceremony_venue_city, ceremony_venue_state,
  ceremony_venue_address, ceremony_venue_zipcode, ceremony_start_time,
  reception_venue_name, reception_venue_city, reception_venue_state,
  reception_venue_address, reception_venue_zipcode, reception_start_time,
  event_start_time, budget_range, guest_count, inquiry_message,
  planner_name, planner_phone, planner_email, source
) on public.leads to anon;

grant insert (lead_id, url) on public.lead_inspiration_urls to anon;

drop policy if exists "Allow anons to insert" on public.leads;
create policy "Allow anons to insert" on public.leads
for insert to anon
with check (
  status = 'new'
  and assigned_user_id is null
  and converted_project_id is null
  and converted_primary_contact_id is null
);

-- The foreign key requires an existing lead; lead_id is a random UUID that only
-- the submitting browser knows.
drop policy if exists "Allow anons to insert" on public.lead_inspiration_urls;
create policy "Allow anons to insert" on public.lead_inspiration_urls
for insert to anon
with check (true);

do $$
begin
  if has_any_column_privilege('anon', 'public.leads', 'select, update')
    or has_any_column_privilege('anon', 'public.lead_inspiration_urls', 'select, update')
    or has_table_privilege('anon', 'public.leads', 'delete, truncate')
    or has_table_privilege('anon', 'public.lead_inspiration_urls', 'delete, truncate') then
    raise exception 'anon can still read or change inquiries';
  end if;
end;
$$;

commit;
