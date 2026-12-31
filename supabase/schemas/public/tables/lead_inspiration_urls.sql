create table public.lead_inspiration_urls (
  lead_inspiration_url_id uuid not null default gen_random_uuid (),
  lead_id uuid not null,
  url text not null,
  created_at timestamp with time zone not null default now(),
  constraint lead_inspiration_urls_pkey primary key (lead_inspiration_url_id),
  constraint lead_inspiration_urls_lead_id_fkey foreign KEY (lead_id) references leads (lead_id) on update CASCADE on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_lead_inspiration_urls_lead_id on public.lead_inspiration_urls using btree (lead_id) TABLESPACE pg_default;

-- Access boundary
alter table public.lead_inspiration_urls enable row level security;
revoke all on public.lead_inspiration_urls from public, anon;
grant insert (lead_id, url) on public.lead_inspiration_urls to anon;
create policy "Allow anons to insert" on public.lead_inspiration_urls
for insert to anon
with check (true);
create policy lead_inspiration_urls_internal_all on public.lead_inspiration_urls for all to authenticated
using (public.has_internal_role(auth.uid()))
with check (public.has_internal_role(auth.uid()));
