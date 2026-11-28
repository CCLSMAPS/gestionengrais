-- CCLS ADRAR: per-user display preferences + database-enforced maintenance mode
-- Run once in Supabase SQL Editor using a database owner account.
-- Re-run the trigger-installation DO block after adding new public tables.

begin;

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint user_preferences_object check (jsonb_typeof(preferences) = 'object'),
  constraint user_preferences_size check (pg_column_size(preferences) <= 16384)
);

alter table public.user_preferences enable row level security;
drop policy if exists "users read own preferences" on public.user_preferences;
create policy "users read own preferences" on public.user_preferences
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "users insert own preferences" on public.user_preferences;
create policy "users insert own preferences" on public.user_preferences
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "users update own preferences" on public.user_preferences;
create policy "users update own preferences" on public.user_preferences
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update on public.user_preferences to authenticated;

create table if not exists public.ccls_maintenance_state (
  id smallint primary key check (id = 1),
  enabled boolean not null default false,
  message text not null default 'التطبيق في وضع الصيانة مؤقتاً. يمكنك الاطلاع على البيانات فقط.',
  started_at timestamptz,
  started_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
insert into public.ccls_maintenance_state (id, enabled)
values (1, false)
on conflict (id) do nothing;
alter table public.ccls_maintenance_state enable row level security;
drop policy if exists "authenticated users read maintenance state" on public.ccls_maintenance_state;
create policy "authenticated users read maintenance state" on public.ccls_maintenance_state
  for select to authenticated using (true);
grant select on public.ccls_maintenance_state to authenticated;

create table if not exists public.ccls_maintenance_log (
  id bigint generated always as identity primary key,
  enabled boolean not null,
  message text not null,
  changed_by uuid references auth.users(id) on delete set null,
  changed_at timestamptz not null default now()
);
alter table public.ccls_maintenance_log enable row level security;
revoke all on public.ccls_maintenance_log from anon, authenticated;

create or replace function public.set_ccls_maintenance(p_enabled boolean, p_message text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_message text := left(coalesce(nullif(trim(p_message), ''), 'التطبيق في وضع الصيانة مؤقتاً. يمكنك الاطلاع على البيانات فقط.'), 500);
  v_admin boolean := false;
begin
  if v_uid is null then
    raise exception 'يجب تسجيل الدخول' using errcode = '42501';
  end if;

  select (
    lower(coalesce(p.role, '')) = 'admin'
    or coalesce(r.is_admin, false)
  ) into v_admin
  from public.profiles p
  left join public.roles r on lower(r.code) = lower(p.role)
  where p.user_id = v_uid
  limit 1;

  if not coalesce(v_admin, false) then
    raise exception 'تفعيل أو إيقاف وضع الصيانة متاح للمدير فقط' using errcode = '42501';
  end if;

  perform set_config('ccls.maintenance_bypass', 'on', true);
  update public.ccls_maintenance_state
  set enabled = p_enabled,
      message = v_message,
      started_at = case when p_enabled then now() else null end,
      started_by = case when p_enabled then v_uid else null end,
      updated_at = now(),
      updated_by = v_uid
  where id = 1;

  insert into public.ccls_maintenance_log(enabled, message, changed_by)
  values (p_enabled, v_message, v_uid);

  return jsonb_build_object('ok', true, 'enabled', p_enabled, 'message', v_message);
end;
$$;

revoke all on function public.set_ccls_maintenance(boolean, text) from public, anon;
grant execute on function public.set_ccls_maintenance(boolean, text) to authenticated;

create or replace function public.block_ccls_writes_during_maintenance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_enabled boolean;
  v_message text;
begin
  if current_setting('ccls.maintenance_bypass', true) = 'on' then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;

  select enabled, message into v_enabled, v_message
  from public.ccls_maintenance_state
  where id = 1;

  if coalesce(v_enabled, false) then
    raise exception '%', coalesce(nullif(v_message, ''), 'النظام في وضع الصيانة: القراءة فقط.')
      using errcode = '55000', detail = 'CCLS_MAINTENANCE_MODE';
  end if;

  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

-- Apply a BEFORE trigger to every existing public application table.
-- Preferences and maintenance control/audit tables are intentionally exempt.
do $$
declare
  t record;
  trigger_name text := 'trg_ccls_maintenance_readonly';
begin
  for t in
    select n.nspname as schema_name, c.relname as table_name
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p')
      and c.relname not in (
        'user_preferences',
        'ccls_maintenance_state',
        'ccls_maintenance_log'
      )
  loop
    execute format('drop trigger if exists %I on %I.%I', trigger_name, t.schema_name, t.table_name);
    execute format(
      'create trigger %I before insert or update or delete on %I.%I for each row execute function public.block_ccls_writes_during_maintenance()',
      trigger_name, t.schema_name, t.table_name
    );
    execute format('drop trigger if exists %I on %I.%I', 'trg_ccls_maintenance_no_truncate', t.schema_name, t.table_name);
    execute format(
      'create trigger %I before truncate on %I.%I for each statement execute function public.block_ccls_writes_during_maintenance()',
      'trg_ccls_maintenance_no_truncate', t.schema_name, t.table_name
    );
  end loop;
end;
$$;

commit;

-- Verify:
-- select enabled, message, started_at, updated_at from public.ccls_maintenance_state where id = 1;
-- select public.set_ccls_maintenance(true, 'تحديث قاعدة البيانات جارٍ الآن');
-- select public.set_ccls_maintenance(false, 'تم الانتهاء من الصيانة');
-- While enabled, INSERT/UPDATE/DELETE on public application tables fail with SQLSTATE 55000.
