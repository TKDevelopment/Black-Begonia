create table public.leads (
  lead_id uuid not null default gen_random_uuid (),
  service_type public.service_type not null,
  event_type text null,
  first_name text not null,
  last_name text not null,
  partner_first_name text null,
  partner_last_name text null,
  email text not null,
  phone text null,
  preferred_contact_method public.preferred_contact_method null,
  event_date date null,
  ceremony_venue_name text null,
  ceremony_venue_city text null,
  ceremony_venue_state text null,
  ceremony_venue_address text null,
  ceremony_venue_zipcode text null,
  budget_range text null,
  guest_count integer null,
  inquiry_message text null,
  source public.lead_sources not null default 'other'::lead_sources,
  status public.lead_status not null default 'new'::lead_status,
  assigned_user_id uuid null,
  decline_reason text null,
  converted_project_id uuid null,
  converted_primary_contact_id uuid null,
  converted_at timestamp with time zone null,
  payment_conversion_command_key uuid null,
  declined_at timestamp with time zone null,
  last_contacted_at timestamp with time zone null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  reception_venue_name text null,
  reception_venue_city text null,
  reception_venue_state text null,
  reception_venue_address text null,
  reception_venue_zipcode text null,
  consultation_completed_at timestamp with time zone null,
  consultation_scheduled_at timestamp with time zone null,
  planner_name text null,
  planner_phone text null,
  planner_email text null,
  reception_start_time time without time zone null,
  ceremony_start_time time without time zone null,
  event_start_time time without time zone null,
  constraint leads_pkey primary key (lead_id),
  constraint leads_assigned_user_id_fkey foreign KEY (assigned_user_id) references profiles (id) on delete set null,
  constraint leads_converted_primary_contact_id_fkey foreign KEY (converted_primary_contact_id) references contacts (contact_id) on delete set null,
  constraint leads_converted_project_id_fkey foreign KEY (converted_project_id) references projects (project_id) on delete set null
) TABLESPACE pg_default;

create index IF not exists idx_leads_status on public.leads using btree (status) TABLESPACE pg_default;

create index IF not exists idx_leads_created_at_desc on public.leads using btree (created_at desc) TABLESPACE pg_default;

create index IF not exists idx_leads_email on public.leads using btree (email) TABLESPACE pg_default;

create index IF not exists idx_leads_event_date on public.leads using btree (event_date) TABLESPACE pg_default;

create index IF not exists idx_leads_assigned_user_id on public.leads using btree (assigned_user_id) TABLESPACE pg_default;
create unique index if not exists idx_leads_payment_conversion_command_key on public.leads(payment_conversion_command_key) where payment_conversion_command_key is not null;

create trigger trg_leads_log_new_lead_activity
after INSERT on leads for EACH row
execute FUNCTION log_new_lead_activity ();

create trigger trg_leads_set_updated_at BEFORE
update on leads for EACH row
execute FUNCTION set_updated_at ();
create trigger trg_crm_calendar_leads after insert or update or delete on public.leads
  for each row execute function public.enqueue_crm_calendar_source_change();

-- Access boundary
alter table public.leads enable row level security;
revoke all on public.leads from public, anon;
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
create policy "Allow anons to insert" on public.leads
for insert to anon
with check (
  status = 'new'
  and assigned_user_id is null
  and converted_project_id is null
  and converted_primary_contact_id is null
);
create policy leads_internal_all on public.leads for all to authenticated
using (public.has_internal_role(auth.uid()))
with check (public.has_internal_role(auth.uid()));
