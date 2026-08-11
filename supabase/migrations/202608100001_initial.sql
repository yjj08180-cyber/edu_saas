-- 담임수첩 — Supabase/Postgres initial schema
-- This migration is intentionally rewritten before the first Preview/Production apply.
-- After the first apply, freeze this file and use forward-only migrations.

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
  name text not null check (char_length(name) between 1 and 80),
  owner_id uuid not null references auth.users(id) on delete cascade,
  pseudonym_mode boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  role public.workspace_role not null default 'owner',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  year integer not null check (year between 2020 and 2100),
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  unique (workspace_id, year),
  unique (workspace_id, id)
);
create unique index academic_years_one_current_idx
  on public.academic_years(workspace_id) where is_current;

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  academic_year_id uuid not null,
  grade integer not null check (grade between 1 and 6),
  name text not null check (char_length(name) between 1 and 20),
  created_at timestamptz not null default now(),
  unique (workspace_id, academic_year_id, grade, name),
  unique (workspace_id, id),
  constraint classes_academic_year_same_workspace_fk
    foreign key (workspace_id, academic_year_id)
    references public.academic_years(workspace_id, id) on delete cascade
);
create index classes_workspace_year_idx on public.classes(workspace_id, academic_year_id);

create table public.workspace_preferences (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  active_class_id uuid,
  updated_at timestamptz not null default now(),
  constraint workspace_preferences_active_class_fk
    foreign key (workspace_id, active_class_id)
    references public.classes(workspace_id, id) on delete restrict
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id)
);
create index students_workspace_idx on public.students(workspace_id);

create table public.roster_imports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  class_id uuid not null,
  idempotency_key uuid not null,
  imported_count integer not null default 0 check (imported_count >= 0),
  excluded_count integer not null default 0 check (excluded_count >= 0),
  source_hash text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (workspace_id, idempotency_key),
  unique (workspace_id, id),
  constraint roster_imports_class_same_workspace_fk
    foreign key (workspace_id, class_id)
    references public.classes(workspace_id, id) on delete restrict
);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  student_id uuid not null,
  class_id uuid not null,
  roster_import_id uuid,
  number integer not null check (number > 0),
  status public.enrollment_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, class_id, number),
  unique (workspace_id, class_id, student_id),
  unique (workspace_id, id),
  unique (workspace_id, class_id, id),
  constraint enrollments_student_same_workspace_fk
    foreign key (workspace_id, student_id)
    references public.students(workspace_id, id) on delete restrict,
  constraint enrollments_class_same_workspace_fk
    foreign key (workspace_id, class_id)
    references public.classes(workspace_id, id) on delete restrict,
  constraint enrollments_roster_import_same_workspace_fk
    foreign key (workspace_id, roster_import_id)
    references public.roster_imports(workspace_id, id) on delete set null
);
create index enrollments_active_class_idx
  on public.enrollments(workspace_id, class_id, number) where status = 'active';
create index enrollments_student_idx on public.enrollments(workspace_id, student_id);

create table public.records (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  class_id uuid not null,
  category public.record_category not null default '미분류',
  raw_text text not null check (char_length(raw_text) between 1 and 500),
  summary text not null check (char_length(summary) between 1 and 500),
  occurred_at timestamptz not null default now(),
  review_status public.record_review_status not null default '미분류',
  source public.record_source not null,
  idempotency_key uuid,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  unique (workspace_id, class_id, id),
  constraint records_class_same_workspace_fk
    foreign key (workspace_id, class_id)
    references public.classes(workspace_id, id) on delete restrict
);
create index records_class_occurred_idx
  on public.records(workspace_id, class_id, occurred_at desc);
create index records_class_review_idx
  on public.records(workspace_id, class_id, review_status);
create unique index records_workspace_idempotency_idx
  on public.records(workspace_id, idempotency_key) where idempotency_key is not null;

create table public.record_students (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  class_id uuid not null,
  record_id uuid not null,
  enrollment_id uuid not null,
  primary key (record_id, enrollment_id),
  constraint record_students_record_same_class_fk
    foreign key (workspace_id, class_id, record_id)
    references public.records(workspace_id, class_id, id) on delete cascade,
  constraint record_students_enrollment_same_class_fk
    foreign key (workspace_id, class_id, enrollment_id)
    references public.enrollments(workspace_id, class_id, id) on delete restrict
);
create index record_students_enrollment_idx
  on public.record_students(workspace_id, class_id, enrollment_id);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 24),
  kind text not null default 'general' check (kind in ('general', 'activity', 'evaluation', 'career')),
  created_at timestamptz not null default now(),
  unique (workspace_id, name),
  unique (workspace_id, id)
);

create table public.student_tags (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  student_id uuid not null,
  tag_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (student_id, tag_id),
  constraint student_tags_student_same_workspace_fk
    foreign key (workspace_id, student_id)
    references public.students(workspace_id, id) on delete cascade,
  constraint student_tags_tag_same_workspace_fk
    foreign key (workspace_id, tag_id)
    references public.tags(workspace_id, id) on delete cascade
);

create table public.record_tags (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  record_id uuid not null,
  tag_id uuid not null,
  source text not null default 'manual' check (source in ('manual', 'ai')),
  confirmed_at timestamptz not null default now(),
  primary key (record_id, tag_id),
  constraint record_tags_record_same_workspace_fk
    foreign key (workspace_id, record_id)
    references public.records(workspace_id, id) on delete cascade,
  constraint record_tags_tag_same_workspace_fk
    foreign key (workspace_id, tag_id)
    references public.tags(workspace_id, id) on delete cascade
);

create table public.ai_suggestions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  record_id uuid not null,
  suggested_student_ids uuid[] not null default '{}',
  suggested_category public.record_category not null,
  suggested_summary text not null check (char_length(suggested_summary) between 1 and 180),
  suggested_tags text[] not null default '{}',
  suggested_task jsonb not null default '{}',
  confidence numeric(4,3) not null default 0 check (confidence between 0 and 1),
  provider text not null check (provider in ('openai', 'rules')),
  model text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'edited', 'rejected', 'failed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (record_id),
  constraint ai_suggestions_record_same_workspace_fk
    foreign key (workspace_id, record_id)
    references public.records(workspace_id, id) on delete cascade
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  class_id uuid,
  title text not null check (char_length(title) between 1 and 80),
  scope public.task_scope not null,
  category text not null check (char_length(category) between 1 and 30),
  due_date date,
  status public.task_status not null default '할 일',
  importance public.task_importance not null default '보통',
  status_changed_at timestamptz not null default now(),
  completed_at timestamptz,
  source_record_id uuid,
  idempotency_key uuid,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  unique (workspace_id, class_id, id),
  constraint tasks_scope_class_check check (
    (scope = '부서' and class_id is null) or
    (scope in ('학생', '학급 전체') and class_id is not null)
  ),
  constraint tasks_class_same_workspace_fk
    foreign key (workspace_id, class_id)
    references public.classes(workspace_id, id) on delete restrict,
  constraint tasks_source_record_same_class_fk
    foreign key (workspace_id, class_id, source_record_id)
    references public.records(workspace_id, class_id, id) on delete restrict
);
create index tasks_class_due_idx
  on public.tasks(workspace_id, class_id, status, due_date);
create unique index tasks_workspace_idempotency_idx
  on public.tasks(workspace_id, idempotency_key) where idempotency_key is not null;
create unique index tasks_one_per_source_record_idx
  on public.tasks(workspace_id, source_record_id) where source_record_id is not null;

create table public.task_students (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  class_id uuid not null,
  task_id uuid not null,
  enrollment_id uuid not null,
  primary key (task_id, enrollment_id),
  constraint task_students_task_same_class_fk
    foreign key (workspace_id, class_id, task_id)
    references public.tasks(workspace_id, class_id, id) on delete cascade,
  constraint task_students_enrollment_same_class_fk
    foreign key (workspace_id, class_id, enrollment_id)
    references public.enrollments(workspace_id, class_id, id) on delete restrict
);
create index task_students_enrollment_idx
  on public.task_students(workspace_id, class_id, enrollment_id);

create table public.task_check_items (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  class_id uuid not null,
  task_id uuid not null,
  enrollment_id uuid not null,
  done boolean not null default false,
  completed_at timestamptz,
  primary key (task_id, enrollment_id),
  constraint task_check_items_task_same_class_fk
    foreign key (workspace_id, class_id, task_id)
    references public.tasks(workspace_id, class_id, id) on delete cascade,
  constraint task_check_items_enrollment_same_class_fk
    foreign key (workspace_id, class_id, enrollment_id)
    references public.enrollments(workspace_id, class_id, id) on delete restrict
);

create table public.task_status_history (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  task_id uuid not null,
  from_status public.task_status,
  to_status public.task_status not null,
  changed_by uuid references auth.users(id),
  changed_at timestamptz not null default now(),
  constraint task_status_history_task_same_workspace_fk
    foreign key (workspace_id, task_id)
    references public.tasks(workspace_id, id) on delete cascade
);
create index task_status_history_task_idx
  on public.task_status_history(workspace_id, task_id, changed_at desc);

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
create index audit_events_workspace_idx
  on public.audit_events(workspace_id, created_at desc);

create table public.product_events (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor_id uuid references auth.users(id),
  event_type text not null,
  duration_ms integer check (duration_ms is null or duration_ms >= 0),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create or replace function private.is_workspace_member(target_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = target_workspace_id
      and wm.user_id = (select auth.uid())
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
    select 1
    from public.workspace_members wm
    where wm.workspace_id = target_workspace_id
      and wm.user_id = (select auth.uid())
      and wm.role = 'owner'
  );
$$;

create or replace function private.assert_workspace_member(target_workspace_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_workspace_member(target_workspace_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end;
$$;

create or replace function private.assert_class_access(target_workspace_id uuid, target_class_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_workspace_member(target_workspace_id);
  if not exists (
    select 1 from public.classes c
    where c.workspace_id = target_workspace_id and c.id = target_class_id
  ) then
    raise exception 'class not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function private.assert_active_students(
  target_workspace_id uuid,
  target_class_id uuid,
  target_student_ids uuid[]
) returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  requested_count integer;
  matched_count integer;
begin
  requested_count := coalesce(cardinality(target_student_ids), 0);
  if requested_count = 0
    or requested_count <> (
      select count(distinct student_id)
      from unnest(target_student_ids) as requested(student_id)
      where student_id is not null
    ) then
    raise exception 'student targets must be non-empty and unique' using errcode = '22023';
  end if;

  select count(*) into matched_count
  from public.enrollments e
  where e.workspace_id = target_workspace_id
    and e.class_id = target_class_id
    and e.status = 'active'
    and e.student_id = any(target_student_ids);

  if matched_count <> requested_count then
    raise exception 'student target is not actively enrolled in class' using errcode = '23503';
  end if;
end;
$$;

create or replace function private.student_payload(target_enrollment_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', s.id,
    'enrollmentId', e.id,
    'number', e.number,
    'name', s.name,
    'grade', c.grade,
    'className', c.name,
    'tags', coalesce((
      select jsonb_agg(t.name order by t.name)
      from public.student_tags st
      join public.tags t on t.id = st.tag_id and t.workspace_id = st.workspace_id
      where st.workspace_id = e.workspace_id and st.student_id = s.id
    ), '[]'::jsonb),
    'active', e.status = 'active'
  )
  from public.enrollments e
  join public.students s on s.id = e.student_id and s.workspace_id = e.workspace_id
  join public.classes c on c.id = e.class_id and c.workspace_id = e.workspace_id
  where e.id = target_enrollment_id;
$$;

create or replace function private.record_payload(target_workspace_id uuid, target_record_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', r.id,
    'classId', r.class_id,
    'studentIds', coalesce((
      select jsonb_agg(e.student_id order by e.number)
      from public.record_students rs
      join public.enrollments e on e.id = rs.enrollment_id and e.workspace_id = rs.workspace_id
      where rs.workspace_id = r.workspace_id and rs.record_id = r.id
    ), '[]'::jsonb),
    'category', r.category,
    'rawText', r.raw_text,
    'summary', r.summary,
    'occurredAt', r.occurred_at,
    'createdAt', r.created_at,
    'reviewStatus', r.review_status,
    'source', r.source,
    'tags', coalesce((
      select jsonb_agg(t.name order by t.name)
      from public.record_tags rt
      join public.tags t on t.id = rt.tag_id and t.workspace_id = rt.workspace_id
      where rt.workspace_id = r.workspace_id and rt.record_id = r.id
    ), '[]'::jsonb),
    'taskId', (
      select task.id from public.tasks task
      where task.workspace_id = r.workspace_id and task.source_record_id = r.id
      limit 1
    ),
    'suggestion', (
      select jsonb_build_object(
        'recordId', a.record_id,
        'studentIds', to_jsonb(a.suggested_student_ids),
        'category', a.suggested_category,
        'summary', a.suggested_summary,
        'tags', to_jsonb(a.suggested_tags),
        'task', a.suggested_task,
        'confidence', a.confidence,
        'provider', a.provider
      )
      from public.ai_suggestions a
      where a.workspace_id = r.workspace_id and a.record_id = r.id
    )
  )
  from public.records r
  where r.workspace_id = target_workspace_id and r.id = target_record_id;
$$;

create or replace function private.task_payload(target_workspace_id uuid, target_task_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', task.id,
    'classId', task.class_id,
    'title', task.title,
    'scope', task.scope,
    'studentIds', coalesce((
      select jsonb_agg(e.student_id order by e.number)
      from public.task_students ts
      join public.enrollments e on e.id = ts.enrollment_id and e.workspace_id = ts.workspace_id
      where ts.workspace_id = task.workspace_id and ts.task_id = task.id
    ), '[]'::jsonb),
    'category', task.category,
    'dueDate', task.due_date,
    'status', task.status,
    'importance', task.importance,
    'statusChangedAt', task.status_changed_at,
    'createdAt', task.created_at,
    'sourceRecordId', task.source_record_id,
    'checklist', coalesce((
      select jsonb_agg(jsonb_build_object(
        'studentId', e.student_id,
        'done', item.done,
        'completedAt', item.completed_at
      ) order by e.number)
      from public.task_check_items item
      join public.enrollments e on e.id = item.enrollment_id and e.workspace_id = item.workspace_id
      where item.workspace_id = task.workspace_id and item.task_id = task.id
    ), '[]'::jsonb)
  )
  from public.tasks task
  where task.workspace_id = target_workspace_id and task.id = target_task_id;
$$;

create or replace function private.record_mutation_payload(target_workspace_id uuid, target_record_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'record', private.record_payload(target_workspace_id, target_record_id),
    'task', (
      select private.task_payload(target_workspace_id, task.id)
      from public.tasks task
      where task.workspace_id = target_workspace_id and task.source_record_id = target_record_id
      limit 1
    )
  );
$$;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
for each row execute procedure private.set_updated_at();
create trigger workspaces_set_updated_at before update on public.workspaces
for each row execute procedure private.set_updated_at();
create trigger workspace_preferences_set_updated_at before update on public.workspace_preferences
for each row execute procedure private.set_updated_at();
create trigger students_set_updated_at before update on public.students
for each row execute procedure private.set_updated_at();
create trigger enrollments_set_updated_at before update on public.enrollments
for each row execute procedure private.set_updated_at();
create trigger records_set_updated_at before update on public.records
for each row execute procedure private.set_updated_at();
create trigger tasks_set_updated_at before update on public.tasks
for each row execute procedure private.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_workspace_id uuid := gen_random_uuid();
  resolved_display_name text;
begin
  resolved_display_name := left(
    coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1), '교사'),
    40
  );
  insert into public.profiles (id, display_name) values (new.id, resolved_display_name);
  insert into public.workspaces (id, name, owner_id)
    values (new_workspace_id, left(resolved_display_name || '의 담임수첩', 80), new.id);
  insert into public.workspace_members (workspace_id, user_id, role)
    values (new_workspace_id, new.id, 'owner');
  insert into public.workspace_preferences (workspace_id) values (new_workspace_id);
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function private.log_task_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status is distinct from new.status then
    new.status_changed_at := now();
    if new.status = '완료' then
      new.completed_at := coalesce(new.completed_at, now());
    elsif old.status = '완료' then
      new.completed_at := null;
    end if;
    insert into public.task_status_history (
      workspace_id, task_id, from_status, to_status, changed_by
    ) values (
      new.workspace_id, new.id, old.status, new.status, (select auth.uid())
    );
  end if;
  return new;
end;
$$;

create trigger tasks_status_history
before update on public.tasks
for each row execute procedure private.log_task_status_change();

create or replace function public.begin_quick_record(
  p_workspace_id uuid,
  p_class_id uuid,
  p_record_id uuid,
  p_text text,
  p_source public.record_source,
  p_idempotency_key uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing_record_id uuid;
begin
  perform private.assert_class_access(p_workspace_id, p_class_id);
  if p_idempotency_key is null then
    raise exception 'idempotency key is required' using errcode = '22023';
  end if;
  select r.id into existing_record_id
  from public.records r
  where r.workspace_id = p_workspace_id and r.idempotency_key = p_idempotency_key;
  if existing_record_id is not null then
    return private.record_payload(p_workspace_id, existing_record_id);
  end if;

  insert into public.records (
    id, workspace_id, class_id, category, raw_text, summary,
    review_status, source, idempotency_key, created_by
  ) values (
    p_record_id, p_workspace_id, p_class_id, '미분류', p_text, p_text,
    'AI 분석 중', p_source, p_idempotency_key, (select auth.uid())
  );
  return private.record_payload(p_workspace_id, p_record_id);
end;
$$;

create or replace function public.complete_record_analysis(
  p_workspace_id uuid,
  p_record_id uuid,
  p_suggestion jsonb
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_class_id uuid;
  target_student_ids uuid[];
begin
  perform private.assert_workspace_member(p_workspace_id);
  select r.class_id into target_class_id
  from public.records r
  where r.workspace_id = p_workspace_id and r.id = p_record_id;
  if target_class_id is null then
    raise exception 'record not found' using errcode = 'P0002';
  end if;

  select coalesce(array_agg(value::uuid), '{}'::uuid[]) into target_student_ids
  from jsonb_array_elements_text(coalesce(p_suggestion->'studentIds', '[]'::jsonb));
  if cardinality(target_student_ids) > 0 then
    perform private.assert_active_students(p_workspace_id, target_class_id, target_student_ids);
  end if;

  update public.records
  set review_status = '확인 필요'
  where workspace_id = p_workspace_id and id = p_record_id;

  insert into public.ai_suggestions (
    workspace_id, record_id, suggested_student_ids, suggested_category,
    suggested_summary, suggested_tags, suggested_task, confidence, provider,
    model, status
  ) values (
    p_workspace_id,
    p_record_id,
    target_student_ids,
    (p_suggestion->>'category')::public.record_category,
    p_suggestion->>'summary',
    array(select jsonb_array_elements_text(coalesce(p_suggestion->'tags', '[]'::jsonb))),
    coalesce(p_suggestion->'task', '{}'::jsonb),
    coalesce((p_suggestion->>'confidence')::numeric, 0),
    p_suggestion->>'provider',
    nullif(p_suggestion->>'model', ''),
    'pending'
  )
  on conflict (record_id) do update set
    suggested_student_ids = excluded.suggested_student_ids,
    suggested_category = excluded.suggested_category,
    suggested_summary = excluded.suggested_summary,
    suggested_tags = excluded.suggested_tags,
    suggested_task = excluded.suggested_task,
    confidence = excluded.confidence,
    provider = excluded.provider,
    model = excluded.model,
    status = 'pending',
    reviewed_at = null;

  return private.record_payload(p_workspace_id, p_record_id);
end;
$$;

create or replace function public.fail_record_analysis(
  p_workspace_id uuid,
  p_record_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_workspace_member(p_workspace_id);
  update public.records
  set review_status = 'AI 실패'
  where workspace_id = p_workspace_id and id = p_record_id;
  if not found then
    raise exception 'record not found' using errcode = 'P0002';
  end if;
  update public.ai_suggestions
  set status = 'failed', reviewed_at = now()
  where workspace_id = p_workspace_id and record_id = p_record_id;
  return private.record_payload(p_workspace_id, p_record_id);
end;
$$;

create or replace function public.save_unclassified_record(
  p_workspace_id uuid,
  p_class_id uuid,
  p_record_id uuid,
  p_context_student_id uuid,
  p_text text,
  p_source public.record_source,
  p_idempotency_key uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing_record_id uuid;
begin
  perform private.assert_class_access(p_workspace_id, p_class_id);
  if p_idempotency_key is null then
    raise exception 'idempotency key is required' using errcode = '22023';
  end if;
  select r.id into existing_record_id
  from public.records r
  where r.workspace_id = p_workspace_id and r.idempotency_key = p_idempotency_key;
  if existing_record_id is not null then
    return private.record_payload(p_workspace_id, existing_record_id);
  end if;

  insert into public.records (
    id, workspace_id, class_id, category, raw_text, summary,
    review_status, source, idempotency_key, created_by
  ) values (
    p_record_id, p_workspace_id, p_class_id, '미분류', p_text, p_text,
    '미분류', p_source, p_idempotency_key, (select auth.uid())
  );

  if p_context_student_id is not null then
    perform private.assert_active_students(
      p_workspace_id, p_class_id, array[p_context_student_id]
    );
    insert into public.record_students (workspace_id, class_id, record_id, enrollment_id)
    select p_workspace_id, p_class_id, p_record_id, e.id
    from public.enrollments e
    where e.workspace_id = p_workspace_id
      and e.class_id = p_class_id
      and e.student_id = p_context_student_id
      and e.status = 'active';
  end if;

  insert into public.audit_events (
    workspace_id, actor_id, event_type, entity_type, entity_id
  ) values (
    p_workspace_id, (select auth.uid()), 'record.unclassified_created', 'record', p_record_id
  );
  return private.record_payload(p_workspace_id, p_record_id);
end;
$$;

create or replace function public.confirm_record_suggestion(
  p_workspace_id uuid,
  p_record_id uuid,
  p_summary text,
  p_category public.record_category,
  p_student_ids uuid[],
  p_tags text[],
  p_task jsonb
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_class_id uuid;
  tag_name text;
  target_tag_id uuid;
  target_task_id uuid;
begin
  perform private.assert_workspace_member(p_workspace_id);
  select r.class_id into target_class_id
  from public.records r
  where r.workspace_id = p_workspace_id and r.id = p_record_id;
  if target_class_id is null then
    raise exception 'record not found' using errcode = 'P0002';
  end if;
  perform private.assert_active_students(p_workspace_id, target_class_id, p_student_ids);

  update public.records
  set summary = p_summary, category = p_category, review_status = '확정'
  where workspace_id = p_workspace_id and id = p_record_id;

  delete from public.record_students
  where workspace_id = p_workspace_id and record_id = p_record_id;
  insert into public.record_students (workspace_id, class_id, record_id, enrollment_id)
  select p_workspace_id, target_class_id, p_record_id, e.id
  from public.enrollments e
  where e.workspace_id = p_workspace_id
    and e.class_id = target_class_id
    and e.status = 'active'
    and e.student_id = any(p_student_ids);

  delete from public.record_tags
  where workspace_id = p_workspace_id and record_id = p_record_id;
  foreach tag_name in array p_tags loop
    tag_name := btrim(tag_name);
    if char_length(tag_name) between 1 and 24 then
      insert into public.tags (workspace_id, name)
      values (p_workspace_id, tag_name)
      on conflict (workspace_id, name) do update set name = excluded.name
      returning id into target_tag_id;
      insert into public.record_tags (workspace_id, record_id, tag_id, source)
      values (p_workspace_id, p_record_id, target_tag_id, 'ai')
      on conflict do nothing;
      insert into public.student_tags (workspace_id, student_id, tag_id)
      select p_workspace_id, student_id, target_tag_id from unnest(p_student_ids) as target(student_id)
      on conflict do nothing;
    end if;
  end loop;

  select task.id into target_task_id
  from public.tasks task
  where task.workspace_id = p_workspace_id and task.source_record_id = p_record_id;
  if coalesce((p_task->>'needed')::boolean, false) and target_task_id is null then
    target_task_id := gen_random_uuid();
    insert into public.tasks (
      id, workspace_id, class_id, title, scope, category, due_date,
      importance, source_record_id, created_by
    ) values (
      target_task_id,
      p_workspace_id,
      target_class_id,
      coalesce(nullif(p_task->>'title', ''), '후속 확인'),
      '학생',
      p_category::text,
      nullif(p_task->>'dueDate', '')::date,
      coalesce((p_task->>'importance')::public.task_importance, '보통'),
      p_record_id,
      (select auth.uid())
    );
    insert into public.task_students (workspace_id, class_id, task_id, enrollment_id)
    select p_workspace_id, target_class_id, target_task_id, e.id
    from public.enrollments e
    where e.workspace_id = p_workspace_id
      and e.class_id = target_class_id
      and e.status = 'active'
      and e.student_id = any(p_student_ids);
  end if;

  update public.ai_suggestions
  set status = 'accepted', reviewed_at = now()
  where workspace_id = p_workspace_id and record_id = p_record_id;
  insert into public.audit_events (
    workspace_id, actor_id, event_type, entity_type, entity_id
  ) values (
    p_workspace_id, (select auth.uid()), 'record.confirmed', 'record', p_record_id
  );
  return private.record_mutation_payload(p_workspace_id, p_record_id);
end;
$$;

create or replace function public.save_detailed_record(
  p_workspace_id uuid,
  p_class_id uuid,
  p_record_id uuid,
  p_student_ids uuid[],
  p_category public.record_category,
  p_text text,
  p_occurred_at timestamptz,
  p_tags text[],
  p_task jsonb,
  p_idempotency_key uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing_record_id uuid;
  tag_name text;
  target_tag_id uuid;
  target_task_id uuid;
begin
  perform private.assert_class_access(p_workspace_id, p_class_id);
  if p_idempotency_key is null then
    raise exception 'idempotency key is required' using errcode = '22023';
  end if;
  select r.id into existing_record_id
  from public.records r
  where r.workspace_id = p_workspace_id and r.idempotency_key = p_idempotency_key;
  if existing_record_id is not null then
    return private.record_mutation_payload(p_workspace_id, existing_record_id);
  end if;
  perform private.assert_active_students(p_workspace_id, p_class_id, p_student_ids);

  insert into public.records (
    id, workspace_id, class_id, category, raw_text, summary, occurred_at,
    review_status, source, idempotency_key, created_by
  ) values (
    p_record_id, p_workspace_id, p_class_id, p_category, p_text, p_text, p_occurred_at,
    '확정', '상세 기록', p_idempotency_key, (select auth.uid())
  );
  insert into public.record_students (workspace_id, class_id, record_id, enrollment_id)
  select p_workspace_id, p_class_id, p_record_id, e.id
  from public.enrollments e
  where e.workspace_id = p_workspace_id
    and e.class_id = p_class_id
    and e.status = 'active'
    and e.student_id = any(p_student_ids);

  foreach tag_name in array p_tags loop
    tag_name := btrim(tag_name);
    if char_length(tag_name) between 1 and 24 then
      insert into public.tags (workspace_id, name)
      values (p_workspace_id, tag_name)
      on conflict (workspace_id, name) do update set name = excluded.name
      returning id into target_tag_id;
      insert into public.record_tags (workspace_id, record_id, tag_id, source)
      values (p_workspace_id, p_record_id, target_tag_id, 'manual')
      on conflict do nothing;
      insert into public.student_tags (workspace_id, student_id, tag_id)
      select p_workspace_id, student_id, target_tag_id from unnest(p_student_ids) as target(student_id)
      on conflict do nothing;
    end if;
  end loop;

  if coalesce((p_task->>'needed')::boolean, false)
    and nullif(p_task->>'title', '') is not null then
    target_task_id := gen_random_uuid();
    insert into public.tasks (
      id, workspace_id, class_id, title, scope, category, due_date,
      importance, source_record_id, created_by
    ) values (
      target_task_id, p_workspace_id, p_class_id, p_task->>'title', '학생',
      p_category::text, nullif(p_task->>'dueDate', '')::date,
      coalesce((p_task->>'importance')::public.task_importance, '보통'),
      p_record_id, (select auth.uid())
    );
    insert into public.task_students (workspace_id, class_id, task_id, enrollment_id)
    select p_workspace_id, p_class_id, target_task_id, e.id
    from public.enrollments e
    where e.workspace_id = p_workspace_id
      and e.class_id = p_class_id
      and e.status = 'active'
      and e.student_id = any(p_student_ids);
  end if;

  insert into public.audit_events (
    workspace_id, actor_id, event_type, entity_type, entity_id
  ) values (
    p_workspace_id, (select auth.uid()), 'record.detailed_created', 'record', p_record_id
  );
  return private.record_mutation_payload(p_workspace_id, p_record_id);
end;
$$;

create or replace function public.create_task_with_targets(
  p_workspace_id uuid,
  p_class_id uuid,
  p_task_id uuid,
  p_title text,
  p_scope public.task_scope,
  p_student_ids uuid[],
  p_category text,
  p_due_date date,
  p_status public.task_status,
  p_importance public.task_importance,
  p_idempotency_key uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing_task_id uuid;
begin
  perform private.assert_workspace_member(p_workspace_id);
  if p_idempotency_key is null then
    raise exception 'idempotency key is required' using errcode = '22023';
  end if;
  select task.id into existing_task_id
  from public.tasks task
  where task.workspace_id = p_workspace_id and task.idempotency_key = p_idempotency_key;
  if existing_task_id is not null then
    return private.task_payload(p_workspace_id, existing_task_id);
  end if;

  if p_scope = '부서' then
    if p_class_id is not null or coalesce(cardinality(p_student_ids), 0) <> 0 then
      raise exception 'department task cannot have class or student targets' using errcode = '22023';
    end if;
  else
    if p_class_id is null then
      raise exception 'class is required for student and class tasks' using errcode = '22023';
    end if;
    perform private.assert_class_access(p_workspace_id, p_class_id);
    if p_scope = '학생' then
      perform private.assert_active_students(p_workspace_id, p_class_id, p_student_ids);
    elsif coalesce(cardinality(p_student_ids), 0) <> 0 then
      raise exception 'class task does not accept explicit student targets' using errcode = '22023';
    end if;
  end if;

  insert into public.tasks (
    id, workspace_id, class_id, title, scope, category, due_date,
    status, importance, idempotency_key, created_by
  ) values (
    p_task_id, p_workspace_id, p_class_id, p_title, p_scope, p_category, p_due_date,
    p_status, p_importance, p_idempotency_key, (select auth.uid())
  );

  if p_scope = '학급 전체' then
    insert into public.task_check_items (workspace_id, class_id, task_id, enrollment_id)
    select p_workspace_id, p_class_id, p_task_id, e.id
    from public.enrollments e
    where e.workspace_id = p_workspace_id
      and e.class_id = p_class_id
      and e.status = 'active';
  elsif p_scope = '학생' then
    insert into public.task_students (workspace_id, class_id, task_id, enrollment_id)
    select p_workspace_id, p_class_id, p_task_id, e.id
    from public.enrollments e
    where e.workspace_id = p_workspace_id
      and e.class_id = p_class_id
      and e.status = 'active'
      and e.student_id = any(p_student_ids);
  end if;

  insert into public.audit_events (
    workspace_id, actor_id, event_type, entity_type, entity_id
  ) values (
    p_workspace_id, (select auth.uid()), 'task.created', 'task', p_task_id
  );
  return private.task_payload(p_workspace_id, p_task_id);
end;
$$;

create or replace function public.transition_task(
  p_workspace_id uuid,
  p_task_id uuid,
  p_status public.task_status
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  previous_status public.task_status;
begin
  perform private.assert_workspace_member(p_workspace_id);
  select task.status into previous_status
  from public.tasks task
  where task.workspace_id = p_workspace_id and task.id = p_task_id;
  if previous_status is null then
    raise exception 'task not found' using errcode = 'P0002';
  end if;
  if previous_status = p_status then
    return private.task_payload(p_workspace_id, p_task_id);
  end if;

  update public.tasks
  set status = p_status
  where workspace_id = p_workspace_id and id = p_task_id;
  insert into public.audit_events (
    workspace_id, actor_id, event_type, entity_type, entity_id,
    metadata
  ) values (
    p_workspace_id, (select auth.uid()), 'task.transitioned', 'task', p_task_id,
    jsonb_build_object('status', p_status)
  );
  return private.task_payload(p_workspace_id, p_task_id);
end;
$$;

create or replace function public.postpone_task(
  p_workspace_id uuid,
  p_task_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_workspace_member(p_workspace_id);
  update public.tasks
  set due_date = due_date + 1
  where workspace_id = p_workspace_id and id = p_task_id and due_date is not null;
  if not found then
    raise exception 'task with due date not found' using errcode = 'P0002';
  end if;
  return private.task_payload(p_workspace_id, p_task_id);
end;
$$;

create or replace function public.set_task_check_item(
  p_workspace_id uuid,
  p_task_id uuid,
  p_student_id uuid,
  p_done boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_workspace_member(p_workspace_id);
  update public.task_check_items item
  set done = p_done, completed_at = case when p_done then now() else null end
  from public.enrollments e
  where item.workspace_id = p_workspace_id
    and item.task_id = p_task_id
    and e.id = item.enrollment_id
    and e.workspace_id = item.workspace_id
    and e.student_id = p_student_id;
  if not found then
    raise exception 'task check item not found' using errcode = 'P0002';
  end if;
  return private.task_payload(p_workspace_id, p_task_id);
end;
$$;

create or replace function public.commit_roster(
  p_workspace_id uuid,
  p_rows jsonb,
  p_idempotency_key uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  item jsonb;
  first_item jsonb;
  target_year_id uuid;
  target_class_id uuid;
  target_import_id uuid;
  target_student_id uuid;
  imported integer := 0;
  result_students jsonb := '[]'::jsonb;
begin
  perform private.assert_workspace_member(p_workspace_id);
  if p_idempotency_key is null then
    raise exception 'idempotency key is required' using errcode = '22023';
  end if;
  if p_rows is null
    or jsonb_typeof(p_rows) is distinct from 'array'
    or jsonb_array_length(p_rows) = 0 then
    raise exception 'roster rows are required' using errcode = '22023';
  end if;

  select ri.id, ri.class_id into target_import_id, target_class_id
  from public.roster_imports ri
  where ri.workspace_id = p_workspace_id and ri.idempotency_key = p_idempotency_key;
  if target_import_id is not null then
    select coalesce(jsonb_agg(private.student_payload(e.id) order by e.number), '[]'::jsonb)
      into result_students
    from public.enrollments e
    where e.workspace_id = p_workspace_id and e.roster_import_id = target_import_id;
    return jsonb_build_object(
      'imported', jsonb_array_length(result_students),
      'classId', target_class_id,
      'students', result_students
    );
  end if;

  first_item := p_rows->0;
  if exists (
    select 1
    from jsonb_array_elements(p_rows) row_item
    where (row_item->>'academicYear')::integer <> (first_item->>'academicYear')::integer
       or (row_item->>'grade')::integer <> (first_item->>'grade')::integer
       or row_item->>'className' <> first_item->>'className'
  ) then
    raise exception 'one roster import must contain exactly one academic year and class' using errcode = '22023';
  end if;

  update public.academic_years
  set is_current = false
  where workspace_id = p_workspace_id and is_current;
  insert into public.academic_years (workspace_id, year, is_current)
  values (p_workspace_id, (first_item->>'academicYear')::integer, true)
  on conflict (workspace_id, year) do update set is_current = true
  returning id into target_year_id;

  insert into public.classes (workspace_id, academic_year_id, grade, name)
  values (
    p_workspace_id,
    target_year_id,
    (first_item->>'grade')::integer,
    first_item->>'className'
  )
  on conflict (workspace_id, academic_year_id, grade, name)
  do update set name = excluded.name
  returning id into target_class_id;

  insert into public.roster_imports (
    workspace_id, class_id, idempotency_key, created_by
  ) values (
    p_workspace_id, target_class_id, p_idempotency_key, (select auth.uid())
  ) returning id into target_import_id;

  for item in select value from jsonb_array_elements(p_rows) loop
    if exists (
      select 1 from public.enrollments e
      where e.workspace_id = p_workspace_id
        and e.class_id = target_class_id
        and e.number = (item->>'number')::integer
    ) then
      raise exception 'duplicate enrollment number %', item->>'number' using errcode = '23505';
    end if;
    insert into public.students (workspace_id, name)
    values (p_workspace_id, item->>'name')
    returning id into target_student_id;
    insert into public.enrollments (
      workspace_id, student_id, class_id, roster_import_id, number
    ) values (
      p_workspace_id,
      target_student_id,
      target_class_id,
      target_import_id,
      (item->>'number')::integer
    );
    imported := imported + 1;
  end loop;

  update public.roster_imports
  set imported_count = imported
  where workspace_id = p_workspace_id and id = target_import_id;
  update public.workspace_preferences
  set active_class_id = target_class_id
  where workspace_id = p_workspace_id;

  select coalesce(jsonb_agg(private.student_payload(e.id) order by e.number), '[]'::jsonb)
    into result_students
  from public.enrollments e
  where e.workspace_id = p_workspace_id and e.roster_import_id = target_import_id;

  insert into public.audit_events (
    workspace_id, actor_id, event_type, entity_type, entity_id, metadata
  ) values (
    p_workspace_id,
    (select auth.uid()),
    'roster.committed',
    'class',
    target_class_id,
    jsonb_build_object('imported', imported)
  );
  return jsonb_build_object(
    'imported', imported,
    'classId', target_class_id,
    'students', result_students
  );
end;
$$;

create or replace function public.set_active_class(
  p_workspace_id uuid,
  p_class_id uuid
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_class_access(p_workspace_id, p_class_id);
  update public.workspace_preferences
  set active_class_id = p_class_id
  where workspace_id = p_workspace_id;
  return p_class_id;
end;
$$;

create or replace function public.set_pseudonym_mode(
  p_workspace_id uuid,
  p_enabled boolean
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_workspace_member(p_workspace_id);
  update public.workspaces
  set pseudonym_mode = p_enabled
  where id = p_workspace_id;
  return p_enabled;
end;
$$;

create or replace function public.load_active_students(
  p_workspace_id uuid,
  p_class_id uuid
) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_class_access(p_workspace_id, p_class_id);
  return (
    select coalesce(jsonb_agg(private.student_payload(e.id) order by e.number), '[]'::jsonb)
    from public.enrollments e
    where e.workspace_id = p_workspace_id
      and e.class_id = p_class_id
      and e.status = 'active'
  );
end;
$$;

create or replace function public.load_app_data(
  p_workspace_id uuid
) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  target_class_id uuid;
  target_year integer;
  target_grade integer;
  target_class_name text;
  target_pseudonym_mode boolean;
  result_students jsonb;
  result_records jsonb;
  result_tasks jsonb;
begin
  perform private.assert_workspace_member(p_workspace_id);

  select
    pref.active_class_id,
    ay.year,
    c.grade,
    c.name,
    w.pseudonym_mode
  into
    target_class_id,
    target_year,
    target_grade,
    target_class_name,
    target_pseudonym_mode
  from public.workspaces w
  join public.workspace_preferences pref on pref.workspace_id = w.id
  left join public.classes c
    on c.workspace_id = w.id and c.id = pref.active_class_id
  left join public.academic_years ay
    on ay.workspace_id = w.id and ay.id = c.academic_year_id
  where w.id = p_workspace_id;

  select coalesce(jsonb_agg(private.student_payload(e.id) order by e.number), '[]'::jsonb)
  into result_students
  from public.enrollments e
  where e.workspace_id = p_workspace_id
    and e.class_id = target_class_id
    and e.status = 'active';

  select coalesce(jsonb_agg(private.record_payload(r.workspace_id, r.id) order by r.created_at desc), '[]'::jsonb)
  into result_records
  from public.records r
  where r.workspace_id = p_workspace_id
    and r.class_id = target_class_id;

  select coalesce(jsonb_agg(private.task_payload(task.workspace_id, task.id)
    order by task.due_date nulls last, task.created_at desc), '[]'::jsonb)
  into result_tasks
  from public.tasks task
  where task.workspace_id = p_workspace_id
    and (task.class_id = target_class_id or task.scope = '부서');

  return jsonb_build_object(
    'activeClassId', target_class_id,
    'academicYear', target_year,
    'grade', target_grade,
    'className', target_class_name,
    'pseudonymMode', target_pseudonym_mode,
    'students', result_students,
    'records', result_records,
    'tasks', result_tasks
  );
end;
$$;

alter table public.profiles enable row level security;
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

alter table public.workspaces enable row level security;
create policy workspaces_select_member on public.workspaces
  for select to authenticated using (private.is_workspace_member(id));

alter table public.workspace_members enable row level security;
create policy workspace_members_select_member on public.workspace_members
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_workspace_member(workspace_id));

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'academic_years', 'classes', 'workspace_preferences', 'students',
    'roster_imports', 'enrollments', 'records', 'record_students', 'tags',
    'student_tags', 'record_tags', 'ai_suggestions', 'tasks', 'task_students',
    'task_check_items', 'task_status_history', 'audit_events', 'product_events'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format(
      'create policy %I on public.%I for select to authenticated using (private.is_workspace_member(workspace_id))',
      table_name || '_select_member',
      table_name
    );
  end loop;
end $$;

revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;
grant update (display_name) on public.profiles to authenticated;

revoke all on function public.handle_new_user() from public;
revoke all on function public.begin_quick_record(uuid, uuid, uuid, text, public.record_source, uuid) from public;
revoke all on function public.complete_record_analysis(uuid, uuid, jsonb) from public;
revoke all on function public.fail_record_analysis(uuid, uuid) from public;
revoke all on function public.save_unclassified_record(uuid, uuid, uuid, uuid, text, public.record_source, uuid) from public;
revoke all on function public.confirm_record_suggestion(uuid, uuid, text, public.record_category, uuid[], text[], jsonb) from public;
revoke all on function public.save_detailed_record(uuid, uuid, uuid, uuid[], public.record_category, text, timestamptz, text[], jsonb, uuid) from public;
revoke all on function public.create_task_with_targets(uuid, uuid, uuid, text, public.task_scope, uuid[], text, date, public.task_status, public.task_importance, uuid) from public;
revoke all on function public.transition_task(uuid, uuid, public.task_status) from public;
revoke all on function public.postpone_task(uuid, uuid) from public;
revoke all on function public.set_task_check_item(uuid, uuid, uuid, boolean) from public;
revoke all on function public.commit_roster(uuid, jsonb, uuid) from public;
revoke all on function public.set_active_class(uuid, uuid) from public;
revoke all on function public.set_pseudonym_mode(uuid, boolean) from public;
revoke all on function public.load_active_students(uuid, uuid) from public;
revoke all on function public.load_app_data(uuid) from public;

grant execute on function public.begin_quick_record(uuid, uuid, uuid, text, public.record_source, uuid) to authenticated;
grant execute on function public.complete_record_analysis(uuid, uuid, jsonb) to authenticated;
grant execute on function public.fail_record_analysis(uuid, uuid) to authenticated;
grant execute on function public.save_unclassified_record(uuid, uuid, uuid, uuid, text, public.record_source, uuid) to authenticated;
grant execute on function public.confirm_record_suggestion(uuid, uuid, text, public.record_category, uuid[], text[], jsonb) to authenticated;
grant execute on function public.save_detailed_record(uuid, uuid, uuid, uuid[], public.record_category, text, timestamptz, text[], jsonb, uuid) to authenticated;
grant execute on function public.create_task_with_targets(uuid, uuid, uuid, text, public.task_scope, uuid[], text, date, public.task_status, public.task_importance, uuid) to authenticated;
grant execute on function public.transition_task(uuid, uuid, public.task_status) to authenticated;
grant execute on function public.postpone_task(uuid, uuid) to authenticated;
grant execute on function public.set_task_check_item(uuid, uuid, uuid, boolean) to authenticated;
grant execute on function public.commit_roster(uuid, jsonb, uuid) to authenticated;
grant execute on function public.set_active_class(uuid, uuid) to authenticated;
grant execute on function public.set_pseudonym_mode(uuid, boolean) to authenticated;
grant execute on function public.load_active_students(uuid, uuid) to authenticated;
grant execute on function public.load_app_data(uuid) to authenticated;
