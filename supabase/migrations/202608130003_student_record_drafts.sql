-- Persist subject-specific student-record drafts as editable evidence-linked blocks.

create table public.class_subjects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  class_id uuid not null,
  semester smallint not null check (semester in (1, 2)),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  display_order integer not null default 0 check (display_order >= 0),
  active boolean not null default true,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, class_id, semester, name),
  unique (workspace_id, id),
  unique (workspace_id, class_id, id),
  constraint class_subjects_class_same_workspace_fk
    foreign key (workspace_id, class_id)
    references public.classes(workspace_id, id) on delete cascade
);
create index class_subjects_class_semester_idx
  on public.class_subjects(workspace_id, class_id, semester, active, display_order, name);

create table public.student_record_drafts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  class_id uuid not null,
  class_subject_id uuid not null,
  enrollment_id uuid not null,
  observation text not null default '' check (char_length(observation) <= 2000),
  achievement_standard text not null default '' check (char_length(achievement_standard) <= 1000),
  teacher_request text not null default '' check (char_length(teacher_request) <= 1000),
  status text not null default 'draft' check (status in ('draft', 'confirmed')),
  version integer not null default 1 check (version > 0),
  confirmed_at timestamptz,
  confirmed_by uuid references auth.users(id),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (class_subject_id, enrollment_id),
  unique (workspace_id, id),
  constraint student_record_drafts_subject_same_class_fk
    foreign key (workspace_id, class_id, class_subject_id)
    references public.class_subjects(workspace_id, class_id, id) on delete cascade,
  constraint student_record_drafts_enrollment_same_class_fk
    foreign key (workspace_id, class_id, enrollment_id)
    references public.enrollments(workspace_id, class_id, id) on delete restrict,
  constraint student_record_drafts_confirmation_check check (
    (status = 'draft' and confirmed_at is null and confirmed_by is null)
    or (status = 'confirmed' and confirmed_at is not null and confirmed_by is not null)
  )
);
create index student_record_drafts_subject_status_idx
  on public.student_record_drafts(workspace_id, class_subject_id, status, enrollment_id);

create table public.student_record_draft_blocks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  draft_id uuid not null,
  position integer not null check (position > 0),
  text text not null check (char_length(btrim(text)) between 1 and 1500),
  origin text not null check (origin in ('template', 'manual')),
  tag_name text check (tag_name is null or char_length(tag_name) between 1 and 24),
  created_at timestamptz not null default now(),
  unique (draft_id, position),
  unique (workspace_id, id),
  constraint student_record_draft_blocks_draft_same_workspace_fk
    foreign key (workspace_id, draft_id)
    references public.student_record_drafts(workspace_id, id) on delete cascade
);

create table public.student_record_block_evidence (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  block_id uuid not null,
  record_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (block_id, record_id),
  constraint student_record_block_evidence_block_same_workspace_fk
    foreign key (workspace_id, block_id)
    references public.student_record_draft_blocks(workspace_id, id) on delete cascade,
  constraint student_record_block_evidence_record_same_workspace_fk
    foreign key (workspace_id, record_id)
    references public.records(workspace_id, id) on delete restrict
);
create index student_record_block_evidence_record_idx
  on public.student_record_block_evidence(workspace_id, record_id);

create trigger class_subjects_set_updated_at before update on public.class_subjects
for each row execute procedure private.set_updated_at();
create trigger student_record_drafts_set_updated_at before update on public.student_record_drafts
for each row execute procedure private.set_updated_at();

alter table public.class_subjects enable row level security;
alter table public.student_record_drafts enable row level security;
alter table public.student_record_draft_blocks enable row level security;
alter table public.student_record_block_evidence enable row level security;

create policy class_subjects_select_member on public.class_subjects
  for select to authenticated using (private.is_workspace_member(workspace_id));
create policy student_record_drafts_select_member on public.student_record_drafts
  for select to authenticated using (private.is_workspace_member(workspace_id));
create policy student_record_draft_blocks_select_member on public.student_record_draft_blocks
  for select to authenticated using (private.is_workspace_member(workspace_id));
create policy student_record_block_evidence_select_member on public.student_record_block_evidence
  for select to authenticated using (private.is_workspace_member(workspace_id));

revoke all on public.class_subjects from anon, authenticated;
revoke all on public.student_record_drafts from anon, authenticated;
revoke all on public.student_record_draft_blocks from anon, authenticated;
revoke all on public.student_record_block_evidence from anon, authenticated;
grant select on public.class_subjects to authenticated;
grant select on public.student_record_drafts to authenticated;
grant select on public.student_record_draft_blocks to authenticated;
grant select on public.student_record_block_evidence to authenticated;

create or replace function private.seed_default_class_subjects()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.class_subjects (
    workspace_id, class_id, semester, name, display_order, created_by
  ) values
    (new.workspace_id, new.id, 1, '진로와 직업', 10, coalesce(
      (select auth.uid()),
      (select w.owner_id from public.workspaces w where w.id = new.workspace_id)
    )),
    (new.workspace_id, new.id, 1, '사회문제 탐구', 20, coalesce(
      (select auth.uid()),
      (select w.owner_id from public.workspaces w where w.id = new.workspace_id)
    ))
  on conflict do nothing;
  return new;
end;
$$;

-- Existing production classes predate the subject table. Their owner is the
-- stable actor for this one-time backfill; the trigger uses the creating user.
insert into public.class_subjects (
  workspace_id, class_id, semester, name, display_order, created_by
)
select c.workspace_id, c.id, defaults.semester, defaults.name, defaults.display_order, w.owner_id
from public.classes c
join public.workspaces w on w.id = c.workspace_id
cross join (values
  (1::smallint, '진로와 직업'::text, 10),
  (1::smallint, '사회문제 탐구'::text, 20)
) defaults(semester, name, display_order)
on conflict do nothing;

create trigger classes_seed_default_subjects
after insert on public.classes
for each row execute procedure private.seed_default_class_subjects();

create or replace function private.student_record_draft_payload(
  target_workspace_id uuid,
  target_draft_id uuid
) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', d.id,
    'classSubjectId', d.class_subject_id,
    'enrollmentId', d.enrollment_id,
    'observation', d.observation,
    'achievementStandard', d.achievement_standard,
    'teacherRequest', d.teacher_request,
    'status', d.status,
    'version', d.version,
    'confirmedAt', d.confirmed_at,
    'updatedAt', d.updated_at,
    'blocks', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', b.id,
        'text', b.text,
        'origin', b.origin,
        'tagName', b.tag_name,
        'evidenceRecordIds', coalesce((
          select jsonb_agg(link.record_id order by link.record_id)
          from public.student_record_block_evidence link
          where link.workspace_id = b.workspace_id and link.block_id = b.id
        ), '[]'::jsonb)
      ) order by b.position)
      from public.student_record_draft_blocks b
      where b.workspace_id = d.workspace_id and b.draft_id = d.id
    ), '[]'::jsonb)
  )
  from public.student_record_drafts d
  where d.workspace_id = target_workspace_id and d.id = target_draft_id;
$$;

create or replace function public.load_student_record_workspace(
  p_workspace_id uuid,
  p_class_id uuid,
  p_semester smallint
) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_class_access(p_workspace_id, p_class_id);
  if p_semester is null or p_semester not in (1, 2) then
    raise exception 'semester must be 1 or 2' using errcode = '22023';
  end if;

  return jsonb_build_object(
    'semester', p_semester,
    'subjects', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', subject.id,
        'name', subject.name,
        'semester', subject.semester,
        'displayOrder', subject.display_order,
        'active', subject.active
      ) order by subject.display_order, subject.name)
      from public.class_subjects subject
      where subject.workspace_id = p_workspace_id
        and subject.class_id = p_class_id
        and subject.semester = p_semester
        and subject.active
    ), '[]'::jsonb),
    'enrollments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.student_id,
        'enrollmentId', e.id,
        'number', e.number,
        'name', s.name,
        'grade', c.grade,
        'className', c.name,
        'status', e.status
      ) order by e.number, e.id)
      from public.enrollments e
      join public.students s on s.workspace_id = e.workspace_id and s.id = e.student_id
      join public.classes c on c.workspace_id = e.workspace_id and c.id = e.class_id
      where e.workspace_id = p_workspace_id and e.class_id = p_class_id
    ), '[]'::jsonb),
    'drafts', coalesce((
      select jsonb_agg(private.student_record_draft_payload(d.workspace_id, d.id)
        order by subject.display_order, e.number)
      from public.student_record_drafts d
      join public.class_subjects subject
        on subject.workspace_id = d.workspace_id and subject.id = d.class_subject_id
      join public.enrollments e
        on e.workspace_id = d.workspace_id and e.id = d.enrollment_id
      where d.workspace_id = p_workspace_id
        and d.class_id = p_class_id
        and subject.semester = p_semester
    ), '[]'::jsonb),
    'evidenceRecords', coalesce((
      with ranked as (
        select distinct
          r.workspace_id,
          r.id,
          r.created_at,
          rs.enrollment_id,
          row_number() over (
            partition by rs.enrollment_id
            order by r.created_at desc, r.id desc
          ) as student_rank
        from public.record_students rs
        join public.records r
          on r.workspace_id = rs.workspace_id
          and r.class_id = rs.class_id
          and r.id = rs.record_id
        where rs.workspace_id = p_workspace_id
          and rs.class_id = p_class_id
          and r.review_status = '확정'
          and exists (
            select 1 from public.record_tags rt
            where rt.workspace_id = r.workspace_id and rt.record_id = r.id
          )
      ), evidence as (
        select distinct ranked.workspace_id, ranked.id, ranked.created_at
        from ranked
        where ranked.student_rank <= 20
      )
      select jsonb_agg(private.record_payload(item.workspace_id, item.id)
        order by item.created_at desc, item.id desc)
      from evidence item
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.create_class_subject(
  p_workspace_id uuid,
  p_class_id uuid,
  p_semester smallint,
  p_name text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_subject public.class_subjects%rowtype;
begin
  perform private.assert_class_access(p_workspace_id, p_class_id);
  if p_semester is null or p_semester not in (1, 2)
    or p_name is null or char_length(btrim(p_name)) not between 1 and 40 then
    raise exception 'invalid subject' using errcode = '22023';
  end if;

  insert into public.class_subjects (
    workspace_id, class_id, semester, name, display_order, created_by
  ) values (
    p_workspace_id,
    p_class_id,
    p_semester,
    btrim(p_name),
    coalesce((select max(display_order) + 10 from public.class_subjects
      where workspace_id = p_workspace_id and class_id = p_class_id and semester = p_semester), 10),
    (select auth.uid())
  )
  on conflict (workspace_id, class_id, semester, name) do update set active = true
  returning * into target_subject;

  return jsonb_build_object(
    'id', target_subject.id,
    'name', target_subject.name,
    'semester', target_subject.semester,
    'displayOrder', target_subject.display_order,
    'active', target_subject.active
  );
end;
$$;

create or replace function public.save_student_record_draft(
  p_workspace_id uuid,
  p_class_id uuid,
  p_class_subject_id uuid,
  p_enrollment_id uuid,
  p_observation text,
  p_achievement_standard text,
  p_teacher_request text,
  p_blocks jsonb,
  p_status text,
  p_expected_version integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_draft_id uuid;
  target_version integer;
  combined_text text;
  block jsonb;
  block_id uuid;
  block_position integer := 0;
  evidence_record_id uuid;
  block_tag text;
begin
  perform private.assert_class_access(p_workspace_id, p_class_id);

  if not exists (
    select 1 from public.class_subjects subject
    where subject.workspace_id = p_workspace_id
      and subject.class_id = p_class_id
      and subject.id = p_class_subject_id
      and subject.active
  ) then
    raise exception 'active subject not found' using errcode = 'P0002';
  end if;
  if not exists (
    select 1 from public.enrollments e
    where e.workspace_id = p_workspace_id
      and e.class_id = p_class_id
      and e.id = p_enrollment_id
      and e.status = 'active'
  ) then
    raise exception 'active enrollment not found' using errcode = 'P0002';
  end if;
  if p_status is null or p_status not in ('draft', 'confirmed')
    or p_expected_version is null or p_expected_version < 0
    or char_length(coalesce(p_observation, '')) > 2000
    or char_length(coalesce(p_achievement_standard, '')) > 1000
    or char_length(coalesce(p_teacher_request, '')) > 1000
    or p_blocks is null
    or coalesce(jsonb_typeof(p_blocks), '') <> 'array'
    or coalesce(jsonb_array_length(p_blocks), 0) > 20 then
    raise exception 'invalid draft payload' using errcode = '22023';
  end if;
  if p_status = 'confirmed' and jsonb_array_length(p_blocks) = 0 then
    raise exception 'confirmed draft requires blocks' using errcode = '22023';
  end if;

  select string_agg(btrim(value->>'text'), ' ' order by ordinal)
  into combined_text
  from jsonb_array_elements(p_blocks) with ordinality as blocks(value, ordinal);
  combined_text := coalesce(combined_text, '');
  if octet_length(convert_to(combined_text, 'UTF8')) > 1500 then
    raise exception 'draft exceeds 1500 bytes' using errcode = '22001';
  end if;
  if exists (
    select 1 from public.students s
    where s.workspace_id = p_workspace_id
      and char_length(btrim(s.name)) >= 2
      and strpos(combined_text, btrim(s.name)) > 0
  ) then
    raise exception 'draft contains a roster name' using errcode = '22023';
  end if;

  select d.id, d.version into target_draft_id, target_version
  from public.student_record_drafts d
  where d.class_subject_id = p_class_subject_id and d.enrollment_id = p_enrollment_id
  for update;

  if found then
    if p_expected_version <> target_version then
      raise exception 'draft changed since it was loaded' using errcode = '40001';
    end if;
    update public.student_record_drafts
    set observation = coalesce(p_observation, ''),
        achievement_standard = coalesce(p_achievement_standard, ''),
        teacher_request = coalesce(p_teacher_request, ''),
        status = p_status,
        version = version + 1,
        confirmed_at = case when p_status = 'confirmed' then now() else null end,
        confirmed_by = case when p_status = 'confirmed' then (select auth.uid()) else null end
    where id = target_draft_id;
    delete from public.student_record_draft_blocks
    where workspace_id = p_workspace_id and draft_id = target_draft_id;
  else
    if p_expected_version <> 0 then
      raise exception 'draft changed since it was loaded' using errcode = '40001';
    end if;
    target_draft_id := gen_random_uuid();
    insert into public.student_record_drafts (
      id, workspace_id, class_id, class_subject_id, enrollment_id,
      observation, achievement_standard, teacher_request, status,
      confirmed_at, confirmed_by, created_by
    ) values (
      target_draft_id, p_workspace_id, p_class_id, p_class_subject_id, p_enrollment_id,
      coalesce(p_observation, ''), coalesce(p_achievement_standard, ''),
      coalesce(p_teacher_request, ''), p_status,
      case when p_status = 'confirmed' then now() else null end,
      case when p_status = 'confirmed' then (select auth.uid()) else null end,
      (select auth.uid())
    );
  end if;

  for block in select value from jsonb_array_elements(p_blocks) loop
    block_position := block_position + 1;
    if char_length(btrim(coalesce(block->>'text', ''))) not between 1 and 1500
      or coalesce(block->>'origin', '') not in ('template', 'manual')
      or coalesce(jsonb_typeof(block->'evidenceRecordIds'), '') <> 'array'
      or coalesce(jsonb_array_length(block->'evidenceRecordIds'), 0) = 0 then
      raise exception 'every block requires valid text and evidence' using errcode = '22023';
    end if;

    block_tag := nullif(btrim(block->>'tagName'), '');
    if block_tag is null or char_length(block_tag) > 24 then
      raise exception 'every block requires a valid evidence tag' using errcode = '22023';
    end if;
    block_id := coalesce(nullif(block->>'id', '')::uuid, gen_random_uuid());

    insert into public.student_record_draft_blocks (
      id, workspace_id, draft_id, position, text, origin, tag_name
    ) values (
      block_id, p_workspace_id, target_draft_id, block_position,
      btrim(block->>'text'), block->>'origin', block_tag
    );

    for evidence_record_id in
      select value::uuid from jsonb_array_elements_text(block->'evidenceRecordIds')
    loop
      if not exists (
        select 1
        from public.records r
        join public.record_students rs
          on rs.workspace_id = r.workspace_id
          and rs.class_id = r.class_id
          and rs.record_id = r.id
        join public.record_tags rt
          on rt.workspace_id = r.workspace_id and rt.record_id = r.id
        join public.tags tag
          on tag.workspace_id = rt.workspace_id and tag.id = rt.tag_id
        where r.workspace_id = p_workspace_id
          and r.class_id = p_class_id
          and r.id = evidence_record_id
          and r.review_status = '확정'
          and rs.enrollment_id = p_enrollment_id
          and tag.name = block_tag
      ) then
        raise exception 'block evidence does not match the student and tag' using errcode = '23503';
      end if;

      insert into public.student_record_block_evidence (workspace_id, block_id, record_id)
      values (p_workspace_id, block_id, evidence_record_id)
      on conflict do nothing;
    end loop;
  end loop;

  insert into public.audit_events (
    workspace_id, actor_id, event_type, entity_type, entity_id,
    metadata
  ) values (
    p_workspace_id, (select auth.uid()),
    case when p_status = 'confirmed' then 'student_record.confirmed' else 'student_record.saved' end,
    'student_record_draft', target_draft_id,
    jsonb_build_object('classSubjectId', p_class_subject_id, 'enrollmentId', p_enrollment_id)
  );

  return private.student_record_draft_payload(p_workspace_id, target_draft_id);
end;
$$;

create or replace function public.load_student_record_export(
  p_workspace_id uuid,
  p_class_subject_id uuid
) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  target_class_id uuid;
  export_row record;
begin
  perform private.assert_workspace_member(p_workspace_id);
  select subject.class_id into target_class_id
  from public.class_subjects subject
  join public.workspace_preferences pref
    on pref.workspace_id = subject.workspace_id and pref.active_class_id = subject.class_id
  where subject.workspace_id = p_workspace_id
    and subject.id = p_class_subject_id
    and subject.active;
  if not found then
    raise exception 'active class subject not found' using errcode = 'P0002';
  end if;

  for export_row in
    select d.id,
      string_agg(b.text, ' ' order by b.position) as content,
      count(b.id) as block_count,
      bool_and(
        exists (
          select 1 from public.student_record_block_evidence link
          where link.workspace_id = b.workspace_id and link.block_id = b.id
        )
        and not exists (
          select 1
          from public.student_record_block_evidence link
          where link.workspace_id = b.workspace_id
            and link.block_id = b.id
            and not exists (
              select 1
              from public.records r
              join public.record_students rs
                on rs.workspace_id = r.workspace_id
                and rs.class_id = r.class_id
                and rs.record_id = r.id
              join public.record_tags rt
                on rt.workspace_id = r.workspace_id and rt.record_id = r.id
              join public.tags tag
                on tag.workspace_id = rt.workspace_id and tag.id = rt.tag_id
              where r.workspace_id = p_workspace_id
                and r.class_id = target_class_id
                and r.id = link.record_id
                and r.review_status = '확정'
                and rs.enrollment_id = d.enrollment_id
                and tag.name = b.tag_name
            )
        )
      ) as all_blocks_have_valid_evidence
    from public.student_record_drafts d
    left join public.student_record_draft_blocks b
      on b.workspace_id = d.workspace_id and b.draft_id = d.id
    join public.enrollments e
      on e.workspace_id = d.workspace_id and e.id = d.enrollment_id and e.status = 'active'
    where d.workspace_id = p_workspace_id
      and d.class_id = target_class_id
      and d.class_subject_id = p_class_subject_id
      and d.status = 'confirmed'
    group by d.id
  loop
    if export_row.block_count = 0
      or not export_row.all_blocks_have_valid_evidence
      or octet_length(convert_to(coalesce(export_row.content, ''), 'UTF8')) > 1500
      or exists (
        select 1 from public.students s
        where s.workspace_id = p_workspace_id
          and char_length(btrim(s.name)) >= 2
          and strpos(coalesce(export_row.content, ''), btrim(s.name)) > 0
      ) then
      raise exception 'confirmed draft failed export validation' using errcode = '22023';
    end if;
  end loop;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'number', e.number,
      'name', student.name,
      'subject', subject.name,
      'content', blocks.content,
      'byteCount', octet_length(convert_to(blocks.content, 'UTF8'))
    ) order by e.number, e.id)
    from public.student_record_drafts d
    join public.class_subjects subject
      on subject.workspace_id = d.workspace_id and subject.id = d.class_subject_id
    join public.enrollments e
      on e.workspace_id = d.workspace_id and e.id = d.enrollment_id and e.status = 'active'
    join public.students student
      on student.workspace_id = e.workspace_id and student.id = e.student_id
    join lateral (
      select string_agg(b.text, ' ' order by b.position) as content
      from public.student_record_draft_blocks b
      where b.workspace_id = d.workspace_id and b.draft_id = d.id
    ) blocks on blocks.content is not null
    where d.workspace_id = p_workspace_id
      and d.class_id = target_class_id
      and d.class_subject_id = p_class_subject_id
      and d.status = 'confirmed'
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.load_student_record_workspace(uuid, uuid, smallint) from public;
revoke all on function public.create_class_subject(uuid, uuid, smallint, text) from public;
revoke all on function public.save_student_record_draft(uuid, uuid, uuid, uuid, text, text, text, jsonb, text, integer) from public;
revoke all on function public.load_student_record_export(uuid, uuid) from public;
grant execute on function public.load_student_record_workspace(uuid, uuid, smallint) to authenticated;
grant execute on function public.create_class_subject(uuid, uuid, smallint, text) to authenticated;
grant execute on function public.save_student_record_draft(uuid, uuid, uuid, uuid, text, text, text, jsonb, text, integer) to authenticated;
grant execute on function public.load_student_record_export(uuid, uuid) to authenticated;
