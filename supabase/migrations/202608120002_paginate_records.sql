-- Keep the shared app bootstrap bounded. Older records are fetched separately
-- with a stable (created_at, id) keyset cursor from load_record_page.
create index if not exists records_class_created_idx
  on public.records(workspace_id, class_id, created_at desc, id desc);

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
  result_records_has_more boolean;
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

  select coalesce(
    jsonb_agg(private.record_payload(page.workspace_id, page.id)
      order by page.created_at desc, page.id desc),
    '[]'::jsonb
  )
  into result_records
  from (
    select r.workspace_id, r.id, r.created_at
    from public.records r
    where r.workspace_id = p_workspace_id
      and r.class_id = target_class_id
    order by r.created_at desc, r.id desc
    limit 50
  ) page;

  select exists (
    select 1
    from public.records r
    where r.workspace_id = p_workspace_id
      and r.class_id = target_class_id
    order by r.created_at desc, r.id desc
    offset 50
    limit 1
  )
  into result_records_has_more;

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
    'recordsHasMore', result_records_has_more,
    'tasks', result_tasks
  );
end;
$$;

create or replace function public.load_record_page(
  p_workspace_id uuid,
  p_class_id uuid,
  p_student_id uuid default null,
  p_before_created_at timestamptz default null,
  p_before_id uuid default null,
  p_limit integer default 20
) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_class_access(p_workspace_id, p_class_id);

  if p_limit < 1 or p_limit > 50 then
    raise exception 'record page limit must be between 1 and 50' using errcode = '22023';
  end if;
  if (p_before_created_at is null) <> (p_before_id is null) then
    raise exception 'record page cursor fields must be provided together' using errcode = '22023';
  end if;

  return (
    with page as materialized (
      select r.workspace_id, r.id, r.created_at
      from public.records r
      where r.workspace_id = p_workspace_id
        and r.class_id = p_class_id
        and (
          p_before_created_at is null
          or (r.created_at, r.id) < (p_before_created_at, p_before_id)
        )
        and (
          p_student_id is null
          or exists (
            select 1
            from public.record_students rs
            join public.enrollments e
              on e.workspace_id = rs.workspace_id
              and e.class_id = rs.class_id
              and e.id = rs.enrollment_id
            where rs.workspace_id = r.workspace_id
              and rs.class_id = r.class_id
              and rs.record_id = r.id
              and e.student_id = p_student_id
          )
        )
      order by r.created_at desc, r.id desc
      limit (p_limit + 1)
    ),
    returned as materialized (
      select page.workspace_id, page.id, page.created_at
      from page
      order by page.created_at desc, page.id desc
      limit p_limit
    )
    select jsonb_build_object(
      'records', coalesce((
        select jsonb_agg(private.record_payload(item.workspace_id, item.id)
          order by item.created_at desc, item.id desc)
        from returned item
      ), '[]'::jsonb),
      'hasMore', (select count(*) > p_limit from page),
      'nextCursor', (
        select jsonb_build_object('createdAt', item.created_at, 'id', item.id)
        from returned item
        order by item.created_at, item.id
        limit 1
      )
    )
  );
end;
$$;

revoke all on function public.load_record_page(uuid, uuid, uuid, timestamptz, uuid, integer) from public;
grant execute on function public.load_record_page(uuid, uuid, uuid, timestamptz, uuid, integer) to authenticated;
