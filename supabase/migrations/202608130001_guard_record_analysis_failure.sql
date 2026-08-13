-- A timeout can make the application call fail_record_analysis after the
-- completion transaction already committed. Serialize on the record row and
-- move only the still-analyzing state so a retry can never regress teacher data.
create or replace function public.fail_record_analysis(
  p_workspace_id uuid,
  p_record_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_review_status public.record_review_status;
begin
  perform private.assert_workspace_member(p_workspace_id);

  select r.review_status
  into target_review_status
  from public.records r
  where r.workspace_id = p_workspace_id and r.id = p_record_id
  for update;

  if not found then
    raise exception 'record not found' using errcode = 'P0002';
  end if;

  if target_review_status <> 'AI 분석 중' then
    return private.record_payload(p_workspace_id, p_record_id);
  end if;

  update public.records
  set review_status = 'AI 실패'
  where workspace_id = p_workspace_id
    and id = p_record_id
    and review_status = 'AI 분석 중';

  update public.ai_suggestions
  set status = 'failed', reviewed_at = now()
  where workspace_id = p_workspace_id
    and record_id = p_record_id
    and status = 'pending';

  return private.record_payload(p_workspace_id, p_record_id);
end;
$$;

revoke all on function public.fail_record_analysis(uuid, uuid) from public;
grant execute on function public.fail_record_analysis(uuid, uuid) to authenticated;
