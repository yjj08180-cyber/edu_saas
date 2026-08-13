-- Keep dashboard review state independent from the bounded recent-record feed,
-- and make student history pagination use the enrollment link as its entry point.

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon;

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
  result_review_records jsonb;
  result_review_count integer;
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
  left join public.workspace_preferences pref on pref.workspace_id = w.id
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

  select count(*)::integer
  into result_review_count
  from public.records r
  where r.workspace_id = p_workspace_id
    and r.class_id = target_class_id
    and r.review_status in ('AI 분석 중', '확인 필요', '미분류', 'AI 실패');

  select coalesce(
    jsonb_agg(private.record_payload(review.workspace_id, review.id)
      order by review.created_at desc, review.id desc),
    '[]'::jsonb
  )
  into result_review_records
  from (
    select r.workspace_id, r.id, r.created_at
    from public.records r
    where r.workspace_id = p_workspace_id
      and r.class_id = target_class_id
      and r.review_status in ('AI 분석 중', '확인 필요', '미분류', 'AI 실패')
    order by r.created_at desc, r.id desc
    limit 20
  ) review;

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
    'reviewRecords', result_review_records,
    'reviewCount', coalesce(result_review_count, 0),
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
declare
  target_enrollment_id uuid;
begin
  perform private.assert_class_access(p_workspace_id, p_class_id);

  if p_limit is null or p_limit < 1 or p_limit > 50 then
    raise exception 'record page limit must be between 1 and 50' using errcode = '22023';
  end if;
  if (p_before_created_at is null) <> (p_before_id is null) then
    raise exception 'record page cursor fields must be provided together' using errcode = '22023';
  end if;

  if p_student_id is not null then
    select e.id into target_enrollment_id
    from public.enrollments e
    where e.workspace_id = p_workspace_id
      and e.class_id = p_class_id
      and e.student_id = p_student_id
      and e.status = 'active';
    if not found then
      raise exception 'active student not found' using errcode = 'P0002';
    end if;
  end if;

  return (
    with candidates as materialized (
      select r.workspace_id, r.id, r.created_at
      from public.records r
      where p_student_id is null
        and r.workspace_id = p_workspace_id
        and r.class_id = p_class_id
        and (
          p_before_created_at is null
          or (r.created_at, r.id) < (p_before_created_at, p_before_id)
        )
      union all
      select r.workspace_id, r.id, r.created_at
      from public.record_students rs
      join public.records r
        on r.workspace_id = rs.workspace_id
        and r.class_id = rs.class_id
        and r.id = rs.record_id
      where p_student_id is not null
        and rs.workspace_id = p_workspace_id
        and rs.class_id = p_class_id
        and rs.enrollment_id = target_enrollment_id
        and (
          p_before_created_at is null
          or (r.created_at, r.id) < (p_before_created_at, p_before_id)
        )
    ),
    page as materialized (
      select candidate.workspace_id, candidate.id, candidate.created_at
      from candidates candidate
      order by candidate.created_at desc, candidate.id desc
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
      'nextCursor', case when (select count(*) > p_limit from page) then (
        select jsonb_build_object('createdAt', item.created_at, 'id', item.id)
        from returned item
        order by item.created_at, item.id
        limit 1
      ) else null end
    )
  );
end;
$$;

revoke all on function public.load_app_data(uuid) from public;
grant execute on function public.load_app_data(uuid) to authenticated;
revoke all on function public.load_record_page(uuid, uuid, uuid, timestamptz, uuid, integer) from public;
grant execute on function public.load_record_page(uuid, uuid, uuid, timestamptz, uuid, integer) to authenticated;
