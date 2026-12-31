insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lead-inspiration-photos', 'lead-inspiration-photos', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "internal users read lead inspiration photos"
on storage.objects for select to authenticated
using (bucket_id = 'lead-inspiration-photos' and public.is_internal_crm_user());

create policy "internal users upload lead inspiration photos"
on storage.objects for insert to authenticated
with check (bucket_id = 'lead-inspiration-photos' and public.is_internal_crm_user());

create policy "internal users delete lead inspiration photos"
on storage.objects for delete to authenticated
using (bucket_id = 'lead-inspiration-photos' and public.is_internal_crm_user());
