-- Run after 20261231020000_private_lead_inspiration_photos.sql in an isolated database.
-- All fixtures roll back. Local runner: node scripts/test-public-access-migrations.cjs
begin;

do $$
begin
  if (select public from storage.buckets where id = 'lead-inspiration-photos') is distinct from false then
    raise exception 'The inspiration photo bucket is not private';
  end if;
end;
$$;

insert into auth.users(id, email) values
  ('34000000-0000-4000-8000-000000000001', 'photo-staff@example.com'),
  ('34000000-0000-4000-8000-000000000002', 'photo-inactive@example.com');
insert into public.profiles(id, email, is_active) values
  ('34000000-0000-4000-8000-000000000001', 'photo-staff@example.com', true),
  ('34000000-0000-4000-8000-000000000002', 'photo-inactive@example.com', false)
on conflict (id) do update set is_active = excluded.is_active;
insert into public.user_roles(user_id, role) values
  ('34000000-0000-4000-8000-000000000001', 'staff'),
  ('34000000-0000-4000-8000-000000000002', 'staff');
insert into storage.objects(bucket_id, name) values ('lead-inspiration-photos', 'photo-test/existing.jpg');

create function pg_temp.assert_no_photo_access() returns void language plpgsql as $$
declare
  v_denied boolean := false;
begin
  if exists (select 1 from storage.objects where bucket_id = 'lead-inspiration-photos') then
    raise exception '% can list inspiration photos', current_user;
  end if;
  begin
    insert into storage.objects(bucket_id, name) values ('lead-inspiration-photos', 'photo-test/forged.jpg');
  exception when insufficient_privilege then
    v_denied := true;
  end;
  if not v_denied then raise exception '% can upload inspiration photos', current_user; end if;
end;
$$;
grant execute on function pg_temp.assert_no_photo_access() to anon, authenticated;

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select pg_temp.assert_no_photo_access();

set local role authenticated;
set local request.jwt.claims = '{"sub":"34000000-0000-4000-8000-000000000002","role":"authenticated"}';
select pg_temp.assert_no_photo_access();

-- Active staff can list (required to create signed URLs), upload and delete.
-- Row deletion is asserted through the policy because hosted Supabase blocks
-- direct SQL deletes from storage.objects.
set local request.jwt.claims = '{"sub":"34000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$
begin
  if not exists (select 1 from storage.objects where name = 'photo-test/existing.jpg') then
    raise exception 'Staff cannot read inspiration photos';
  end if;
  insert into storage.objects(bucket_id, name) values ('lead-inspiration-photos', 'photo-test/staff.jpg');
  if (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects'
    and cmd = 'DELETE' and qual like '%lead-inspiration-photos%' and qual like '%is_internal_crm_user%') <> 1 then
    raise exception 'Staff delete policy is missing';
  end if;
end;
$$;

reset role;
do $$
begin
  if exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
    and coalesce(qual, '') || coalesce(with_check, '') like '%lead-inspiration-photos%'
    and (roles <> '{authenticated}' or coalesce(qual, '') || coalesce(with_check, '') not like '%is_internal_crm_user%')) then
    raise exception 'An inspiration photo policy is not limited to staff';
  end if;
end;
$$;

rollback;
