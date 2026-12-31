-- Make lead inspiration photos private to active CRM staff.
--
-- Why: the bucket was public and its read policy applied to everyone, so anyone
-- with the public key could list and open customer photos.
--
-- ORDER MATTERS: apply only after the Angular release in which the CRM opens
-- these photos through short-lived signed URLs. Older bundles open the public
-- URL, which stops working here. Signed URLs work before and after this change.
--
-- Data: no files and no lead_inspiration_urls rows are changed. Saved URLs keep
-- their original form; the CRM reads the storage path from them. The only row
-- updated is the bucket's own "public" setting. Safe to run more than once.
begin;
set local lock_timeout = '5s';

update storage.buckets set public = false
where id = 'lead-inspiration-photos' and public;

drop policy if exists "Lead inspiration photos are publicly viewable" on storage.objects;
drop policy if exists "Authenticated users can upload lead inspiration photos" on storage.objects;
drop policy if exists "Authenticated users can update lead inspiration photos" on storage.objects;
drop policy if exists "Authenticated users can delete lead inspiration photos" on storage.objects;

drop policy if exists "internal users read lead inspiration photos" on storage.objects;
create policy "internal users read lead inspiration photos"
on storage.objects for select to authenticated
using (bucket_id = 'lead-inspiration-photos' and public.is_internal_crm_user());

drop policy if exists "internal users upload lead inspiration photos" on storage.objects;
create policy "internal users upload lead inspiration photos"
on storage.objects for insert to authenticated
with check (bucket_id = 'lead-inspiration-photos' and public.is_internal_crm_user());

drop policy if exists "internal users delete lead inspiration photos" on storage.objects;
create policy "internal users delete lead inspiration photos"
on storage.objects for delete to authenticated
using (bucket_id = 'lead-inspiration-photos' and public.is_internal_crm_user());

commit;
