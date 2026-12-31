// Prove the anonymous-access migrations against a disposable PostgreSQL cluster.
// Reproduces the exposed state first, then applies each step in deploy order.
// Requires PostgreSQL tools in PATH, or PGBIN pointing to their directory.
// No Supabase project, Edge Function, provider API, or live database is contacted.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'black-begonia-access-pg-'));
const data = path.join(scratch, 'data');
const executable = name => process.env.PGBIN ? path.join(process.env.PGBIN, name) : name;
const read = name => fs.readFileSync(path.join(root, name), 'utf8').replace(/^\uFEFF/, '');
const step1 = '20261231000000_lock_down_anon_access.sql';
const step2 = '20261231010000_close_anon_lead_reads.sql';
const photos = '20261231020000_private_lead_inspiration_photos.sql';
let server;
let port;

function run(name, args, input) {
  const result = spawnSync(executable(name), args, {
    cwd: root, encoding: 'utf8', input, windowsHide: true, timeout: 120_000,
  });
  if (result.error || result.status !== 0) {
    throw new Error(`${name} failed: ${result.error?.message ?? ''}\n${result.stderr}\n${result.stdout}`);
  }
  return result.stdout;
}
const sql = source => run('psql', ['-X', '-q', '-h', '127.0.0.1', '-p', String(port), '-U', 'postgres',
  '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-At', '-f', '-'], source);
const asAnon = statement => sql(`begin; set local role anon; ${statement}; rollback;`);
const functionBody = (name, returns, language, args = '') =>
  `create function public.${name}(${args}) returns ${returns} language ${language} security definer set search_path='public' as $$\n${read(`supabase/schemas/public/functions/${name}.sql`)}\n$$;`;

// Table files describe the final state. Drop their access section to start from
// the state production had, and drop foreign keys that form creation cycles.
function table(name, cyclicTargets = []) {
  let source = read(`supabase/schemas/public/tables/${name}.sql`).split('-- Access boundary')[0];
  for (const target of cyclicTargets) {
    source = source.replace(
      new RegExp(`,\\s*constraint \\w+ foreign KEY \\(\\w+\\) references ${target} \\(\\w+\\) on delete set null`, 'g'), '');
  }
  return source;
}

const oldBundleInsert = `insert into public.leads(service_type, first_name, last_name, email)
  values ('other', 'Old', 'Bundle', 'old@example.com') returning lead_id`;
const newBundleInsert = `insert into public.leads(lead_id, service_type, event_type, first_name, last_name, email, source)
  values (gen_random_uuid(), 'other', 'general', 'New', 'Bundle', 'new@example.com', 'other')`;

async function main() {
  port = await new Promise(resolve => {
    const listener = net.createServer();
    listener.listen(0, '127.0.0.1', () => {
      const selected = listener.address().port;
      listener.close(() => resolve(selected));
    });
  });
  run('initdb', ['-D', data, '-A', 'trust', '-U', 'postgres', '--no-locale', '--encoding=UTF8']);
  const serverLog = fs.openSync(path.join(scratch, 'postgres.log'), 'w');
  server = spawn(executable('postgres'), ['-D', data, '-h', '127.0.0.1', '-p', String(port)], {
    cwd: root, windowsHide: true, stdio: ['ignore', serverLog, serverLog],
  });
  server.on('error', error => { console.error(error.message); });
  for (let attempt = 0; attempt < 100; attempt++) {
    const ready = spawnSync(executable('pg_isready'), ['-h', '127.0.0.1', '-p', String(port)], { windowsHide: true });
    if (ready.status === 0) break;
    if (attempt === 99 || server.exitCode !== null) throw new Error('Disposable PostgreSQL did not start.');
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  // Supabase infrastructure, including the default privileges that caused the
  // exposure, then the CRM schema files and the real workshop migrations.
  sql(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema storage; create schema extensions; create schema vault;
    grant usage on schema public, auth, storage to anon, authenticated, service_role;
    alter default privileges for role postgres in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges for role postgres in schema public grant all on functions to anon, authenticated, service_role;
    alter default privileges for role postgres in schema public grant all on sequences to anon, authenticated, service_role;
    create table auth.users(id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid$$;
    create function auth.role() returns text language sql stable as $$select nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'role'$$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
    create table vault.decrypted_secrets(name text,decrypted_secret text);
    create type public.crm_user_role as enum ('admin','staff');
    ${functionBody('set_updated_at', 'trigger', 'plpgsql')}
    ${table('profiles')}
    ${table('user_roles')}
    ${functionBody('is_internal_crm_user', 'boolean', 'sql')}
    ${functionBody('has_internal_role', 'boolean', 'sql', '_uid uuid')}
  `);
  const migrations = fs.readdirSync(path.join(root, 'supabase/migrations'))
    .filter(name => name.includes('_workshop_') && name < step1).sort();
  for (const migration of migrations) sql(read(`supabase/migrations/${migration}`));

  sql(`create type public.service_type as enum ('full-service wedding','birthday','other');
    create type public.preferred_contact_method as enum ('email','phone','text');
    create type public.lead_sources as enum ('google','other');
    create type public.lead_status as enum ('new','contacted','declined','converted');
    create type public.contact_type as enum ('client','other');
    create type public.project_status as enum ('awaiting_deposit','booked');
    create type public.activity_type as enum ('created','updated');
    create type public.activity_entity_type as enum ('lead','project');
    create type public.email_status as enum ('pending','sent','failed','accepted');
    create type public.catalog_item_type as enum ('flower','other');
    create type public.catalog_unit_type as enum ('stem','other');
    create type public.document_template_kind as enum ('floral_proposal');
    create type public.floral_proposal_status as enum ('draft','submitted');
    create type public.floral_proposal_line_item_type as enum ('product','fee');
    create type public.floral_proposal_shopping_list_status as enum ('generated','exported');
    ${read('supabase/schemas/public/tables/crm_m365_calendar_outbox.sql')}
    ${read('supabase/schemas/public/functions/enqueue_crm_calendar_source.sql')}
    ${read('supabase/schemas/public/functions/enqueue_crm_calendar_source_change.sql')}
    ${functionBody('log_new_lead_activity', 'trigger', 'plpgsql')}
    ${table('contacts', ['leads'])}
    ${table('projects', ['leads', 'project_proposal_document_versions', 'project_proposal_invoice_snapshots'])}
    ${['leads', 'lead_inspiration_urls', 'lead_activity', 'activity_log', 'event_messages', 'email_events',
      'tax_regions', 'catalog_items', 'document_templates', 'canva_connections', 'canva_oauth_sessions',
      'floral_proposals', 'floral_proposal_line_items', 'floral_proposal_components',
      'floral_proposal_shopping_lists', 'floral_proposal_shopping_list_items',
      'portfolio_galleries', 'portfolio_images'].map(name => `${table(name)};`).join('\n')}
    create table public.portfolio_images_duplicate(image_id uuid primary key);
  `);
  // Live policies on tables this fix does not otherwise change.
  sql(['contacts', 'projects', 'leads', 'lead_inspiration_urls', 'lead_activity', 'activity_log']
    .map(name => `alter table public.${name} enable row level security;
      create policy ${name}_internal_all on public.${name} for all to authenticated
      using (public.has_internal_role(auth.uid())) with check (public.has_internal_role(auth.uid()));`).join('\n')
    + ['leads', 'lead_inspiration_urls'].map(name => `
      create policy "Allow anons to select" on public.${name} for select to anon using (true);
      create policy "Allow anons to insert" on public.${name} for insert to anon with check (true);`).join('\n')
    + `alter table public.profiles enable row level security; alter table public.user_roles enable row level security;
      insert into public.leads(service_type,first_name,last_name,email) values ('other','Private','Client','private@example.com');
      insert into public.portfolio_galleries(slug,couple_names,venue,cover_image_url,hero_image_url,is_active)
      values ('shown','A','V','c','h',true),('hidden','B','V','c','h',false);
      insert into public.portfolio_images(gallery_id,image_url,is_visible)
      select gallery_id,'u',visible from public.portfolio_galleries, (values (true),(false)) v(visible);`);

  // Live storage state for lead inspiration photos.
  sql(`grant all on storage.objects, storage.buckets to anon, authenticated, service_role;
    alter table storage.objects enable row level security;
    insert into storage.buckets(id, name, public) values ('lead-inspiration-photos', 'lead-inspiration-photos', true);
    insert into storage.objects(bucket_id, name) values ('lead-inspiration-photos', 'lead/private.jpg');
    create policy "Lead inspiration photos are publicly viewable" on storage.objects for select to public
      using (bucket_id = 'lead-inspiration-photos');
    create policy "Authenticated users can upload lead inspiration photos" on storage.objects for insert to authenticated
      with check (bucket_id = 'lead-inspiration-photos');
    create policy "Authenticated users can update lead inspiration photos" on storage.objects for update to authenticated
      using (bucket_id = 'lead-inspiration-photos') with check (bucket_id = 'lead-inspiration-photos');
    create policy "Authenticated users can delete lead inspiration photos" on storage.objects for delete to authenticated
      using (bucket_id = 'lead-inspiration-photos');`);

  // Before: the reported exposure is real in this fixture, and the new test catches it.
  assert.equal(asAnon('select count(*) from public.leads').trim(), '1');
  asAnon('update public.tax_regions set tax_rate = 0');
  asAnon('select access_token from public.canva_connections');
  assert.equal(sql(`select has_function_privilege('anon', p.oid, 'execute') from pg_proc p
    where proname = 'reconcile_workshop_stripe_event'`).trim(), 't');
  const boundaries = read('supabase/tests/public_access_boundaries.sql');
  assert.throws(() => sql(boundaries), /RLS is disabled on/);
  asAnon(newBundleInsert); // The Angular release works before either migration.
  const staffFunctions = `select string_agg(p.oid::regprocedure::text, ',' order by p.oid::regprocedure::text)
    from pg_proc p where p.pronamespace = 'public'::regnamespace and has_function_privilege('%', p.oid, 'execute')`;
  const grantsBefore = ['authenticated', 'service_role'].map(role => sql(staffFunctions.replace('%', role)));

  // Step 1: unrelated access closes while old and new bundles both still work.
  sql(read(`supabase/migrations/${step1}`));
  sql(read(`supabase/migrations/${step1}`));
  asAnon(oldBundleInsert);
  asAnon(newBundleInsert);
  assert.throws(() => asAnon('select * from public.email_messages'), /permission denied/);
  assert.throws(() => asAnon('select * from public.canva_connections'), /permission denied/);
  assert.equal(asAnon('select slug from public.portfolio_galleries').trim(), 'shown');
  assert.equal(asAnon('select count(*) from public.portfolio_images').trim(), '1');
  assert.deepEqual(['authenticated', 'service_role'].map(role => sql(staffFunctions.replace('%', role))),
    grantsBefore, 'Staff and service_role function access must not change.');

  // Step 2, plus an out-of-order repeat of step 1 that must not reopen leads.
  for (const migration of [step2, step2, step1]) sql(read(`supabase/migrations/${migration}`));
  assert.throws(() => asAnon(oldBundleInsert), /permission denied/);
  asAnon(newBundleInsert);
  sql(boundaries);
  assert.equal(sql('select count(*) from public.leads').trim(), '1', 'Existing rows must be preserved.');

  // Inspiration photos: exposed before, staff only after, files untouched.
  const photoCount = "select count(*) from storage.objects where bucket_id = 'lead-inspiration-photos'";
  const photoTest = read('supabase/tests/lead_inspiration_photo_storage.sql');
  assert.equal(asAnon(photoCount).trim(), '1');
  assert.throws(() => sql(photoTest), /bucket is not private/);
  for (const migration of [photos, photos]) sql(read(`supabase/migrations/${migration}`));
  sql(photoTest);
  assert.equal(asAnon(photoCount).trim(), '0');
  assert.equal(sql(photoCount).trim(), '1', 'Existing photos must be preserved.');

  console.log('PASS: exposure reproduced; step 1 compatible with old and new bundles; step 2 closes lead reads; repeats safe; boundary assertions; inspiration photos private.');
}

main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(async () => {
  if (server?.pid && server.exitCode === null) {
    try { run('pg_ctl', ['-D', data, '-w', '-m', 'immediate', 'stop']); }
    catch { server.kill(); }
    await new Promise(resolve => server.exitCode === null ? server.once('exit', resolve) : resolve());
  }
  // Only remove the fresh, uniquely named temporary cluster created above.
  const tempRoot = path.resolve(os.tmpdir()) + path.sep;
  const resolvedScratch = path.resolve(scratch);
  if (resolvedScratch.startsWith(tempRoot) && path.basename(resolvedScratch).startsWith('black-begonia-access-pg-')) {
    fs.rmSync(resolvedScratch, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
