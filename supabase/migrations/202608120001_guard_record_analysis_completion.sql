-- A retried or delayed analysis must never move a record backwards after a
-- teacher has reviewed it. Serialize analysis completion on the record row and
-- accept the result only while the record is still in the analyzing state.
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
  target_review_status public.record_review_status;
  target_student_ids uuid[];
begin
  perform private.assert_workspace_member(p_workspace_id);

  select r.class_id, r.review_status
  into target_class_id, target_review_status
  from public.records r
  where r.workspace_id = p_workspace_id and r.id = p_record_id
  for update;

  if not found then
    raise exception 'record not found' using errcode = 'P0002';
  end if;

  -- This is intentionally a no-op for every later state. In particular, a
  -- delayed retry must preserve both an accepted suggestion and its confirmed
  -- record instead of reopening it as "확인 필요".
  if target_review_status <> 'AI 분석 중' then
    return private.record_payload(p_workspace_id, p_record_id);
  end if;

  select coalesce(array_agg(value::uuid), '{}'::uuid[])
  into target_student_ids
  from jsonb_array_elements_text(coalesce(p_suggestion->'studentIds', '[]'::jsonb));
  if cardinality(target_student_ids) > 0 then
    perform private.assert_active_students(p_workspace_id, target_class_id, target_student_ids);
  end if;

  update public.records
  set review_status = '확인 필요'
  where workspace_id = p_workspace_id
    and id = p_record_id
    and review_status = 'AI 분석 중';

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
