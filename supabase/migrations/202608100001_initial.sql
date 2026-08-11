-- 담임수첩 MVP — Supabase/Postgres initial schema
create extension if not exists pgcrypto;
create schema if not exists private;

create type public.workspace_role as enum ('owner');
create type public.enrollment_status as enum ('active', 'inactive', 'transferred');
create type public.record_category as enum ('생활', '과제·평가', '상담', '학부모', '진로', '미분류');
create type public.record_review_status as enum ('AI 분석 중', '확인 필요', '확정', '미분류', 'AI 실패');
create type public.record_source as enum ('빠른 기록', '상세 기록', '모바일');
create type public.task_status as enum ('할 일', '진행 중', '학생 대기', '보호자 대기', '완료');
create type public.task_scope as enum ('학생', '학급 전체', '부서');
create type public.task_importance as enum ('높음', '보통', '낮음');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '교사' check (char_length(display_name) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  pseudonym_mode boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.workspace_role not null default 'owner',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_members_user_idx on public.workspace_members(user_id, workspace_id);

create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  year integer not null check (year between 2020 and 2100),
  is_current boolean not null default true,
  created_at timestamptz not null default now(),
  unique (workspace_id, year)
);
create index academic_years_workspace_idx on public.academic_years(workspace_id);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  academic_year_id uuid not null references public.academic_years(id) on delete cascade,
  grade integer not null check (grade between 1 and 6),
  name text not null check (char_length(name) between 1 and 20),
  created_at timestamptz not null default now(),
  unique (workspace_id, academic_year_id, grade, name)
);
create index classes_workspace_idx on public.classes(workspace_id);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index students_workspace_idx on public.students(workspace_id);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete restrict,
  class_id uuid not null references public.classes(id) on delete restrict,
  number integer not null check (number > 0),
  status public.enrollment_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, class_id, number)
);
create index enrollments_workspace_idx on public.enrollments(workspace_id, class_id, number);
create index enrollments_student_idx on public.enrollments(student_id);

create table public.roster_imports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  idempotency_key uuid not null,
  academic_year integer not null,
  grade integer not null,
  class_name text not null,
  imported_count integer not null default 0,
  excluded_count integer not null default 0,
  source_hash text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (workspace_id, idempotency_key)
);

create table public.records (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  category public.record_category not null default '미분류',
  raw_text text not null check (char_length(raw_text) between 1 and 500),
  summary text not null check (char_length(summary) between 1 and 500),
  occurred_at timestamptz not null default now(),
  review_status public.record_review_status not null default '미분류',
  source public.record_source not null,
  idempotency_key uuid,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index records_workspace_created_idx on public.records(workspace_id, created_at desc);
create index records_workspace_review_idx on public.records(workspace_id, review_status);
create unique index records_workspace_idempotency_idx
  on public.records(workspace_id, idempotency_key)
  where idempotency_key is not null;

create table public.record_students (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  record_id uuid not null references public.records(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete restrict,
  primary key (record_id, student_id)
);
create index record_students_workspace_student_idx on public.record_students(workspace_id, student_id);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 24),
  kind text not null default 'general' check (kind in ('general', 'activity', 'evaluation', 'career')),
  created_at timestamptz not null default now(),
  unique (workspace_id, name)
);

create table public.record_tags (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  record_id uuid not null references public.records(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  source text not null default 'manual' check (source in ('manual', 'ai')),
  confirmed_at timestamptz not null default now(),
  primary key (record_id, tag_id)
);

create table public.ai_suggestions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  record_id uuid not null unique references public.records(id) on delete cascade,
  suggested_student_ids uuid[] not null default '{}',
  suggested_category public.record_category not null,
  suggested_summary text not null,
  suggested_tags text[] not null default '{}',
  suggested_task jsonb not null default '{}',
  confidence numeric(4,3) not null default 0 check (confidence between 0 and 1),
  provider text not null check (provider in ('openai', 'rules')),
  model text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'edited', 'rejected', 'failed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  scope public.task_scope not null,
  category text not null check (char_length(category) between 1 and 30),
  due_date date,
  status public.task_status not null default '할 일',
  importance public.task_importance not null default '보통',
  status_changed_at timestamptz not null default now(),
  completed_at timestamptz,
  source_record_id uuid references public.records(id) on delete set null,
  idempotency_key uuid,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tasks_workspace_due_idx on public.tasks(workspace_id, status, due_date);
create unique index tasks_workspace_idempotency_idx
  on public.tasks(workspace_id, idempotency_key)
  where idempotency_key is not null;

create table public.task_students (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete restrict,
  primary key (task_id, student_id)
);

create table public.task_check_items (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete restrict,
  done boolean not null default false,
  completed_at timestamptz,
  primary key (task_id, student_id)
);

create table public.task_status_history (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  from_status public.task_status,
  to_status public.task_status not null,
  changed_by uuid references auth.users(id),
  changed_at timestamptz not null default now()
);

create table public.audit_events (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor_id uuid references auth.users(id),
  event_type text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_events_workspace_idx on public.audit_events(workspace_id, created_at desc);

create table public.product_events (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor_id uuid references auth.users(id),
  event_type text not null,
  duration_ms integer,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Tenant integrity: a relation row cannot point at an entity from another workspace,
-- even if an attacker guesses a valid UUID. RLS and these constraints defend together.
alter table public.academic_years add constraint academic_years_workspace_id_id_key unique (workspace_id, id);
alter table public.classes add constraint classes_workspace_id_id_key unique (workspace_id, id);
alter table public.students add constraint students_workspace_id_id_key unique (workspace_id, id);
alter table public.records add constraint records_workspace_id_id_key unique (workspace_id, id);
alter table public.tags add constraint tags_workspace_id_id_key unique (workspace_id, id);
alter table public.tasks add constraint tasks_workspace_id_id_key unique (workspace_id, id);

alter table public.classes add constraint classes_academic_year_same_workspace_fk
  foreign key (workspace_id, academic_year_id) references public.academic_years(workspace_id, id) on delete cascade;
alter table public.enrollments add constraint enrollments_student_same_workspace_fk
  foreign key (workspace_id, student_id) references public.students(workspace_id, id) on delete restrict;
alter table public.enrollments add constraint enrollments_class_same_workspace_fk
  foreign key (workspace_id, class_id) references public.classes(workspace_id, id) on delete restrict;
alter table public.record_students add constraint record_students_record_same_workspace_fk
  foreign key (workspace_id, record_id) references public.records(workspace_id, id) on delete cascade;
alter table public.record_students add constraint record_students_student_same_workspace_fk
  foreign key (workspace_id, student_id) references public.students(workspace_id, id) on delete restrict;
alter table public.record_tags add constraint record_tags_record_same_workspace_fk
  foreign key (workspace_id, record_id) references public.records(workspace_id, id) on delete cascade;
alter table public.record_tags add constraint record_tags_tag_same_workspace_fk
  foreign key (workspace_id, tag_id) references public.tags(workspace_id, id) on delete cascade;
alter table public.ai_suggestions add constraint ai_suggestions_record_same_workspace_fk
  foreign key (workspace_id, record_id) references public.records(workspace_id, id) on delete cascade;
alter table public.tasks add constraint tasks_source_record_same_workspace_fk
  foreign key (workspace_id, source_record_id) references public.records(workspace_id, id) on delete set null (source_record_id);
alter table public.task_students add constraint task_students_task_same_workspace_fk
  foreign key (workspace_id, task_id) references public.tasks(workspace_id, id) on delete cascade;
alter table public.task_students add constraint task_students_student_same_workspace_fk
  foreign key (workspace_id, student_id) references public.students(workspace_id, id) on delete restrict;
alter table public.task_check_items add constraint task_check_items_task_same_workspace_fk
  foreign key (workspace_id, task_id) references public.tasks(workspace_id, id) on delete cascade;
alter table public.task_check_items add constraint task_check_items_student_same_workspace_fk
  foreign key (workspace_id, student_id) references public.students(workspace_id, id) on delete restrict;
alter table public.task_status_history add constraint task_status_history_task_same_workspace_fk
  foreign key (workspace_id, task_id) references public.tasks(workspace_id, id) on delete cascade;

create or replace function private.is_workspace_member(target_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = target_workspace_id and user_id = (select auth.uid())
  );
$$;

create or replace function private.is_workspace_owner(target_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = target_workspace_id and user_id = (select auth.uid()) and role = 'owner'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_workspace_id uuid := gen_random_uuid();
  display_name text;
begin
  display_name := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1), '교사');
  insert into public.profiles (id, display_name) values (new.id, display_name);
  insert into public.workspaces (id, name, owner_id) values (new_workspace_id, display_name || '의 담임수첩', new.id);
  insert into public.workspace_members (workspace_id, user_id, role) values (new_workspace_id, new.id, 'owner');
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.log_task_status_change()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if old.status is distinct from new.status then
    new.status_changed_at := now();
    if new.status = '완료' then new.completed_at := coalesce(new.completed_at, now());
    elsif old.status = '완료' then new.completed_at := null;
    end if;
    insert into public.task_status_history (workspace_id, task_id, from_status, to_status, changed_by)
    values (new.workspace_id, new.id, old.status, new.status, (select auth.uid()));
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger tasks_status_history
before update on public.tasks
for each row execute procedure public.log_task_status_change();

create or replace function public.confirm_record_suggestion(
  p_workspace_id uuid,
  p_record_id uuid,
  p_summary text,
  p_category public.record_category,
  p_student_ids uuid[],
  p_tags text[],
  p_task jsonb
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  tag_name text;
  tag_id uuid;
  task_id uuid;
  student_id uuid;
begin
  if not private.is_workspace_member(p_workspace_id) then raise exception 'forbidden'; end if;
  update public.records
    set summary = p_summary, category = p_category, review_status = '확정', updated_at = now()
    where id = p_record_id and workspace_id = p_workspace_id;
  if not found then raise exception 'record not found'; end if;

  delete from public.record_students where record_id = p_record_id and workspace_id = p_workspace_id;
  foreach student_id in array p_student_ids loop
    insert into public.record_students (workspace_id, record_id, student_id)
    select p_workspace_id, p_record_id, student_id
    where exists (select 1 from public.students s where s.id = student_id and s.workspace_id = p_workspace_id);
  end loop;

  delete from public.record_tags where record_id = p_record_id and workspace_id = p_workspace_id;
  foreach tag_name in array p_tags loop
    insert into public.tags (workspace_id, name) values (p_workspace_id, tag_name)
    on conflict (workspace_id, name) do update set name = excluded.name returning id into tag_id;
    insert into public.record_tags (workspace_id, record_id, tag_id, source)
    values (p_workspace_id, p_record_id, tag_id, 'ai') on conflict do nothing;
  end loop;

  if coalesce((p_task->>'needed')::boolean, false)
    and not exists (
      select 1 from public.tasks
      where workspace_id = p_workspace_id and source_record_id = p_record_id
    ) then
    task_id := gen_random_uuid();
    insert into public.tasks (id, workspace_id, title, scope, category, due_date, importance, source_record_id)
    values (
      task_id, p_workspace_id, coalesce(nullif(p_task->>'title', ''), '후속 확인'), '학생', p_category::text,
      nullif(p_task->>'dueDate', '')::date,
      coalesce((p_task->>'importance')::public.task_importance, '보통'), p_record_id
    );
    foreach student_id in array p_student_ids loop
      insert into public.task_students (workspace_id, task_id, student_id)
      values (p_workspace_id, task_id, student_id) on conflict do nothing;
    end loop;
  end if;

  update public.ai_suggestions set status = 'accepted', reviewed_at = now()
    where record_id = p_record_id and workspace_id = p_workspace_id;
  insert into public.audit_events (workspace_id, actor_id, event_type, entity_type, entity_id)
  values (p_workspace_id, (select auth.uid()), 'record.confirmed', 'record', p_record_id);
end;
$$;

create or replace function public.save_detailed_record(
  p_workspace_id uuid,
  p_record_id uuid,
  p_student_ids uuid[],
  p_category public.record_category,
  p_text text,
  p_occurred_at timestamptz,
  p_tags text[],
  p_task jsonb,
  p_idempotency_key uuid
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  student_id uuid;
  tag_name text;
  tag_id uuid;
  task_id uuid;
begin
  if not private.is_workspace_member(p_workspace_id) then raise exception 'forbidden'; end if;
  insert into public.records (id, workspace_id, category, raw_text, summary, occurred_at, review_status, source, idempotency_key)
  values (p_record_id, p_workspace_id, p_category, p_text, p_text, p_occurred_at, '확정', '상세 기록', p_idempotency_key);
  foreach student_id in array p_student_ids loop
    insert into public.record_students (workspace_id, record_id, student_id)
    values (p_workspace_id, p_record_id, student_id);
  end loop;
  foreach tag_name in array p_tags loop
    insert into public.tags (workspace_id, name) values (p_workspace_id, tag_name)
    on conflict (workspace_id, name) do update set name = excluded.name returning id into tag_id;
    insert into public.record_tags (workspace_id, record_id, tag_id, source)
    values (p_workspace_id, p_record_id, tag_id, 'manual') on conflict do nothing;
  end loop;
  if coalesce((p_task->>'needed')::boolean, false) and nullif(p_task->>'title', '') is not null then
    task_id := gen_random_uuid();
    insert into public.tasks (id, workspace_id, title, scope, category, due_date, importance, source_record_id)
    values (task_id, p_workspace_id, p_task->>'title', '학생', p_category::text, nullif(p_task->>'dueDate', '')::date, coalesce((p_task->>'importance')::public.task_importance, '보통'), p_record_id);
    foreach student_id in array p_student_ids loop
      insert into public.task_students (workspace_id, task_id, student_id) values (p_workspace_id, task_id, student_id);
    end loop;
  end if;
  return p_record_id;
end;
$$;

create or replace function public.create_task_with_targets(
  p_workspace_id uuid,
  p_task_id uuid,
  p_title text,
  p_scope public.task_scope,
  p_student_ids uuid[],
  p_category text,
  p_due_date date,
  p_status public.task_status,
  p_importance public.task_importance,
  p_idempotency_key uuid
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare student_id uuid;
begin
  if not private.is_workspace_member(p_workspace_id) then raise exception 'forbidden'; end if;
  insert into public.tasks (id, workspace_id, title, scope, category, due_date, status, importance, idempotency_key)
  values (p_task_id, p_workspace_id, p_title, p_scope, p_category, p_due_date, p_status, p_importance, p_idempotency_key);
  if p_scope = '학급 전체' then
    insert into public.task_check_items (workspace_id, task_id, student_id)
      select p_workspace_id, p_task_id, s.id from public.students s where s.workspace_id = p_workspace_id;
  else
    foreach student_id in array p_student_ids loop
      insert into public.task_students (workspace_id, task_id, student_id) values (p_workspace_id, p_task_id, student_id);
    end loop;
  end if;
  return p_task_id;
end;
$$;

create or replace function public.commit_roster(
  p_workspace_id uuid,
  p_rows jsonb,
  p_idempotency_key uuid
) returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  item jsonb;
  year_id uuid;
  v_class_id uuid;
  student_id uuid;
  imported integer := 0;
  first_item jsonb;
begin
  if not private.is_workspace_member(p_workspace_id) then raise exception 'forbidden'; end if;
  if jsonb_array_length(p_rows) = 0 then return 0; end if;
  first_item := p_rows->0;
  if exists (select 1 from public.roster_imports where workspace_id = p_workspace_id and idempotency_key = p_idempotency_key) then
    select imported_count into imported from public.roster_imports where workspace_id = p_workspace_id and idempotency_key = p_idempotency_key;
    return imported;
  end if;
  insert into public.academic_years (workspace_id, year)
  values (p_workspace_id, (first_item->>'academicYear')::integer)
  on conflict (workspace_id, year) do update set is_current = true returning id into year_id;
  insert into public.classes (workspace_id, academic_year_id, grade, name)
  values (p_workspace_id, year_id, (first_item->>'grade')::integer, first_item->>'className')
  on conflict (workspace_id, academic_year_id, grade, name) do update set name = excluded.name returning id into v_class_id;
  for item in select value from jsonb_array_elements(p_rows) loop
    if exists (select 1 from public.enrollments e where e.workspace_id = p_workspace_id and e.class_id = v_class_id and e.number = (item->>'number')::integer) then
      raise exception 'duplicate enrollment number %', item->>'number';
    end if;
    insert into public.students (workspace_id, name) values (p_workspace_id, item->>'name') returning id into student_id;
    insert into public.enrollments (workspace_id, student_id, class_id, number)
    values (p_workspace_id, student_id, v_class_id, (item->>'number')::integer);
    imported := imported + 1;
  end loop;
  insert into public.roster_imports (workspace_id, idempotency_key, academic_year, grade, class_name, imported_count, created_by)
  values (p_workspace_id, p_idempotency_key, (first_item->>'academicYear')::integer, (first_item->>'grade')::integer, first_item->>'className', imported, (select auth.uid()));
  return imported;
end;
$$;

-- RLS: every exposed table is protected. The helper wraps the membership lookup.
alter table public.profiles enable row level security;
create policy profiles_own on public.profiles to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

alter table public.workspaces enable row level security;
create policy workspaces_member on public.workspaces to authenticated using (private.is_workspace_member(id)) with check (owner_id = (select auth.uid()));

alter table public.workspace_members enable row level security;
create policy workspace_members_self on public.workspace_members to authenticated
  using (user_id = (select auth.uid()) or private.is_workspace_member(workspace_id))
  with check (user_id = (select auth.uid()) and private.is_workspace_owner(workspace_id));

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'academic_years','classes','students','enrollments','roster_imports','records','record_students','tags','record_tags',
    'ai_suggestions','tasks','task_students','task_check_items','task_status_history','audit_events','product_events'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format(
      'create policy %I on public.%I to authenticated using (private.is_workspace_member(workspace_id)) with check (private.is_workspace_member(workspace_id))',
      table_name || '_workspace_member', table_name
    );
  end loop;
end $$;

revoke all on function public.confirm_record_suggestion(uuid, uuid, text, public.record_category, uuid[], text[], jsonb) from public;
revoke all on function public.save_detailed_record(uuid, uuid, uuid[], public.record_category, text, timestamptz, text[], jsonb, uuid) from public;
revoke all on function public.create_task_with_targets(uuid, uuid, text, public.task_scope, uuid[], text, date, public.task_status, public.task_importance, uuid) from public;
revoke all on function public.commit_roster(uuid, jsonb, uuid) from public;
grant execute on function public.confirm_record_suggestion(uuid, uuid, text, public.record_category, uuid[], text[], jsonb) to authenticated;
grant execute on function public.save_detailed_record(uuid, uuid, uuid[], public.record_category, text, timestamptz, text[], jsonb, uuid) to authenticated;
grant execute on function public.create_task_with_targets(uuid, uuid, text, public.task_scope, uuid[], text, date, public.task_status, public.task_importance, uuid) to authenticated;
grant execute on function public.commit_roster(uuid, jsonb, uuid) to authenticated;
