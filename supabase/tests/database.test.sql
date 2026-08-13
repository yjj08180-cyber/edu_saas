begin;

insert into auth.users (id, email, role, raw_user_meta_data)
values
  ('11111111-1111-1111-1111-111111111111', 'teacher-one@example.com', 'authenticated', '{"full_name":"테스트 교사 1"}'),
  ('22222222-2222-2222-2222-222222222222', 'teacher-two@example.com', 'authenticated', '{"full_name":"테스트 교사 2"}');

create temporary table test_context (
  user_one_workspace uuid not null,
  user_two_workspace uuid not null,
  active_class uuid,
  first_student uuid
);

insert into test_context (user_one_workspace, user_two_workspace)
select
  (select workspace_id from public.workspace_members where user_id = '11111111-1111-1111-1111-111111111111'),
  (select workspace_id from public.workspace_members where user_id = '22222222-2222-2222-2222-222222222222');
grant select, update on test_context to authenticated;

select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
set local role authenticated;

select extensions.no_plan();

select extensions.is(
  (select count(*) from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  1::bigint,
  'auth user creation provisions a profile'
);
select extensions.is(
  (select count(*) from public.workspace_members where user_id = '11111111-1111-1111-1111-111111111111'),
  1::bigint,
  'auth user creation provisions a workspace membership'
);
select extensions.is(
  (select count(*) from public.workspace_preferences where workspace_id = (select user_one_workspace from test_context)),
  1::bigint,
  'auth user creation provisions workspace preferences'
);

select extensions.is(
  (
    public.commit_roster(
      (select user_one_workspace from test_context),
      '[
        {"academicYear":2026,"grade":3,"className":"2","number":1,"name":"김학생"},
        {"academicYear":2026,"grade":3,"className":"2","number":2,"name":"이학생"}
      ]'::jsonb,
      '30000000-0000-0000-0000-000000000001'
    )->>'imported'
  )::integer,
  2,
  'roster commit returns imported count'
);

update test_context
set
  active_class = (
    select active_class_id
    from public.workspace_preferences
    where workspace_id = user_one_workspace
  ),
  first_student = (
    select e.student_id
    from public.enrollments e
    where e.workspace_id = user_one_workspace
    order by e.number
    limit 1
  );

select extensions.is(
  jsonb_array_length(
    public.commit_roster(
      (select user_one_workspace from test_context),
      '[
        {"academicYear":2026,"grade":3,"className":"2","number":1,"name":"김학생"},
        {"academicYear":2026,"grade":3,"className":"2","number":2,"name":"이학생"}
      ]'::jsonb,
      '30000000-0000-0000-0000-000000000001'
    )->'students'
  ),
  2,
  'roster idempotency returns the original canonical students'
);
select extensions.is(
  (select count(*) from public.enrollments where workspace_id = (select user_one_workspace from test_context)),
  2::bigint,
  'roster idempotency does not duplicate enrollments'
);
select extensions.ok(
  (select active_class_id from public.workspace_preferences where workspace_id = (select user_one_workspace from test_context))
    = (select active_class from test_context),
  'roster commit selects the imported class as active'
);

select extensions.throws_ok(
  $$
    select public.commit_roster(
      (select user_one_workspace from test_context),
      '[
        {"academicYear":2026,"grade":3,"className":"2","number":3,"name":"박학생"},
        {"academicYear":2026,"grade":3,"className":"3","number":4,"name":"최학생"}
      ]'::jsonb,
      '30000000-0000-0000-0000-000000000002'
    )
  $$,
  '22023',
  'one roster import must contain exactly one academic year and class',
  'one roster transaction cannot mix classes'
);

select extensions.is(
  (
    public.commit_roster(
      (select user_one_workspace from test_context),
      '[{"academicYear":2026,"grade":3,"className":"2","number":3,"name":"박학생"}]'::jsonb,
      '30000000-0000-0000-0000-000000000003'
    )->>'imported'
  )::integer,
  1,
  'a later roster commit can append a student to the active class'
);
select extensions.is(
  (select count(*) from public.enrollments where workspace_id = (select user_one_workspace from test_context)),
  3::bigint,
  'the active class now has three enrollments'
);
select extensions.throws_ok(
  $$
    select public.commit_roster(
      (select user_one_workspace from test_context),
      '[{"academicYear":2026,"grade":3,"className":"2","number":4,"name":"최학생"}]'::jsonb,
      null
    )
  $$,
  '22023',
  'idempotency key is required',
  'roster RPC rejects a missing idempotency key'
);

select extensions.is(
  public.create_task_with_targets(
    (select user_one_workspace from test_context),
    (select active_class from test_context),
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '개별 학생 확인',
    '학생',
    array[(select first_student from test_context)],
    '담임',
    '2026-08-12',
    '할 일',
    '높음',
    '40000000-0000-0000-0000-000000000001'
  )->>'id',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'task creation returns the persisted task id'
);
select extensions.is(
  jsonb_array_length(
    public.create_task_with_targets(
      (select user_one_workspace from test_context),
      (select active_class from test_context),
      'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      '개별 학생 확인',
      '학생',
      array[(select first_student from test_context)],
      '담임',
      '2026-08-12',
      '할 일',
      '높음',
      '40000000-0000-0000-0000-000000000001'
    )->'studentIds'
  ),
  1,
  'student task idempotency preserves its target'
);
select extensions.is(
  jsonb_array_length(
    public.create_task_with_targets(
      (select user_one_workspace from test_context),
      (select active_class from test_context),
      'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      '학급 제출 확인',
      '학급 전체',
      '{}'::uuid[],
      '서류',
      '2026-08-12',
      '할 일',
      '보통',
      '40000000-0000-0000-0000-000000000002'
    )->'checklist'
  ),
  3,
  'class task checklist contains only active class enrollments'
);
select extensions.is(
  public.create_task_with_targets(
    (select user_one_workspace from test_context),
    null,
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    '부서 공통 업무',
    '부서',
    '{}'::uuid[],
    '교무',
    null,
    '할 일',
    '보통',
    '40000000-0000-0000-0000-000000000003'
  )->'classId',
  'null'::jsonb,
  'department task has no class id'
);

select extensions.is(
  jsonb_array_length(public.load_app_data((select user_one_workspace from test_context))->'students'),
  3,
  'app loader returns only the active class students'
);
select extensions.is(
  jsonb_array_length(public.load_active_students(
    (select user_one_workspace from test_context),
    (select active_class from test_context)
  )),
  3,
  'quick-analysis roster loader returns only active class students'
);
select extensions.is(
  jsonb_array_length(public.load_app_data((select user_one_workspace from test_context))->'tasks'),
  3,
  'app loader includes active-class and department tasks'
);

select extensions.is(
  public.transition_task(
    (select user_one_workspace from test_context),
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '완료'
  )->>'id',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'task transition keeps the canonical task id'
);
select extensions.is(
  public.transition_task(
    (select user_one_workspace from test_context),
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '완료'
  )->>'status',
  '완료',
  'idempotent status transition returns the requested status'
);
select extensions.is(
  (select count(*) from public.task_status_history where task_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1::bigint,
  'task history records only the actual status change'
);
select extensions.is(
  (
    select count(*)
    from public.audit_events
    where entity_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      and event_type = 'task.transitioned'
  ),
  1::bigint,
  'repeating the same task status does not duplicate audit events'
);
select extensions.is(
  public.postpone_task(
    (select user_one_workspace from test_context),
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  )->>'dueDate',
  '2026-08-13',
  'postpone task returns the persisted next date'
);
select extensions.is(
  (
    select count(*)
    from jsonb_array_elements(
      public.set_task_check_item(
        (select user_one_workspace from test_context),
        'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
        (select first_student from test_context),
        true
      )->'checklist'
    ) item
    where (item->>'done')::boolean
  ),
  1::bigint,
  'class checklist mutation returns the updated checklist'
);

select extensions.is(
  public.save_detailed_record(
    (select user_one_workspace from test_context),
    (select active_class from test_context),
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    array[(select first_student from test_context)],
    '상담',
    '진로 상담을 진행함',
    '2026-08-11T12:00:00+09:00',
    array['진로상담'],
    '{"needed":true,"title":"보호자 상담","dueDate":"2026-08-14","importance":"보통"}'::jsonb,
    '50000000-0000-0000-0000-000000000001'
  )->'record'->>'id',
  'dddddddd-dddd-dddd-dddd-dddddddddddd',
  'detailed record returns the persisted record id'
);
select extensions.is(
  public.save_detailed_record(
    (select user_one_workspace from test_context),
    (select active_class from test_context),
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    array[(select first_student from test_context)],
    '상담',
    '진로 상담을 진행함',
    '2026-08-11T12:00:00+09:00',
    array['진로상담'],
    '{"needed":true,"title":"보호자 상담","dueDate":"2026-08-14","importance":"보통"}'::jsonb,
    '50000000-0000-0000-0000-000000000001'
  )->'task'->>'sourceRecordId',
  'dddddddd-dddd-dddd-dddd-dddddddddddd',
  'detailed record idempotency returns its canonical generated task'
);
select extensions.is(
  (
    select count(*)
    from public.student_tags
    where student_id = (select first_student from test_context)
  ),
  1::bigint,
  'record tags are reflected in student tags'
);

select extensions.is(
  public.save_unclassified_record(
    (select user_one_workspace from test_context),
    (select active_class from test_context),
    'ffffffff-ffff-ffff-ffff-ffffffffffff',
    (select first_student from test_context),
    '분류 전 원문',
    '빠른 기록',
    '50000000-0000-0000-0000-000000000002'
  )->>'id',
  'ffffffff-ffff-ffff-ffff-ffffffffffff',
  'unclassified record returns its persisted id'
);
select extensions.is(
  (select count(*) from public.record_students where record_id = 'ffffffff-ffff-ffff-ffff-ffffffffffff'),
  1::bigint,
  'unclassified record links its context student enrollment'
);

select extensions.is(
  public.begin_quick_record(
    (select user_one_workspace from test_context),
    (select active_class from test_context),
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    '김학생 수행평가 재제출',
    '빠른 기록',
    '50000000-0000-0000-0000-000000000003'
  )->>'id',
  'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
  'quick record begin returns its persisted id'
);
select extensions.is(
  public.complete_record_analysis(
    (select user_one_workspace from test_context),
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    jsonb_build_object(
      'studentIds', jsonb_build_array((select first_student from test_context)),
      'category', '과제·평가',
      'summary', '수행평가 재제출 필요',
      'tags', jsonb_build_array('수행평가'),
      'task', '{"needed":false,"title":"","importance":"보통"}'::jsonb,
      'confidence', 0.91,
      'provider', 'rules'
    )
  )->>'reviewStatus',
  '확인 필요',
  'quick analysis completion returns review status'
);
select extensions.is(
  public.confirm_record_suggestion(
    (select user_one_workspace from test_context),
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    '수행평가 재제출 필요',
    '과제·평가',
    array[(select first_student from test_context)],
    array['수행평가'],
    '{"needed":false,"title":"","importance":"보통"}'::jsonb
  )->'record'->>'reviewStatus',
  '확정',
  'suggestion confirmation returns the canonical confirmed record'
);
select extensions.is(
  (select status from public.ai_suggestions where record_id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'),
  'accepted',
  'suggestion confirmation marks the AI suggestion accepted'
);
select extensions.is(
  public.complete_record_analysis(
    (select user_one_workspace from test_context),
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    jsonb_build_object(
      'studentIds', jsonb_build_array((select first_student from test_context)),
      'category', '생활',
      'summary', '늦게 도착한 분석 결과',
      'tags', jsonb_build_array('지연응답'),
      'task', '{"needed":true,"title":"생성되면 안 되는 업무","importance":"높음"}'::jsonb,
      'confidence', 0.99,
      'provider', 'rules'
    )
  )->>'reviewStatus',
  '확정',
  'late analysis completion cannot reopen a confirmed record'
);
select extensions.is(
  (select status from public.ai_suggestions where record_id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'),
  'accepted',
  'late analysis completion preserves the accepted suggestion state'
);
select extensions.is(
  (select suggested_summary from public.ai_suggestions where record_id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'),
  '수행평가 재제출 필요',
  'late analysis completion cannot overwrite the accepted suggestion'
);
select extensions.is(
  public.fail_record_analysis(
    (select user_one_workspace from test_context),
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'
  )->>'reviewStatus',
  '확정',
  'late analysis failure cannot regress a confirmed record'
);
select extensions.is(
  (select status from public.ai_suggestions where record_id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'),
  'accepted',
  'late analysis failure preserves the accepted suggestion state'
);

select public.begin_quick_record(
  (select user_one_workspace from test_context),
  (select active_class from test_context),
  'abababab-abab-abab-abab-abababababab',
  '분석 실패 상태 전이 테스트',
  '빠른 기록',
  '50000000-0000-0000-0000-000000000004'
);
select extensions.is(
  public.fail_record_analysis(
    (select user_one_workspace from test_context),
    'abababab-abab-abab-abab-abababababab'
  )->>'reviewStatus',
  'AI 실패',
  'analysis failure moves a still-analyzing record to failed'
);

select extensions.is(
  (public.load_app_data((select user_one_workspace from test_context))->>'reviewCount')::integer,
  2,
  'app loader counts all records that still need teacher review'
);
select extensions.is(
  jsonb_array_length(public.load_app_data((select user_one_workspace from test_context))->'reviewRecords'),
  2,
  'app loader returns a dedicated recent review queue'
);

select extensions.is(
  (
    select count(*)
    from public.class_subjects subject
    where subject.workspace_id = (select user_one_workspace from test_context)
      and subject.class_id = (select active_class from test_context)
      and subject.semester = 1
      and subject.active
  ),
  2::bigint,
  'existing classes receive semester-specific default subjects'
);

select extensions.is(
  public.save_student_record_draft(
    (select user_one_workspace from test_context),
    (select active_class from test_context),
    (select id from public.class_subjects
      where workspace_id = (select user_one_workspace from test_context)
        and class_id = (select active_class from test_context)
        and semester = 1
      order by display_order limit 1),
    (select id from public.enrollments
      where workspace_id = (select user_one_workspace from test_context)
        and student_id = (select first_student from test_context)),
    '진로 탐색 과정에서 근거를 구체화함.',
    '[12진로03-01] 진로 교육 기회를 탐색함.',
    '근거 중심으로 작성함.',
    jsonb_build_array(jsonb_build_object(
      'id', 'cdcdcdcd-cdcd-cdcd-cdcd-cdcdcdcdcdcd',
      'text', '진로 상담 기록을 바탕으로 진로 탐색 활동에 적극적으로 참여함.',
      'origin', 'template',
      'tagName', '진로상담',
      'evidenceRecordIds', jsonb_build_array('dddddddd-dddd-dddd-dddd-dddddddddddd')
    )),
    'draft',
    0
  )->>'version',
  '1',
  'student record draft saves atomically with its first version'
);
select extensions.is(
  (
    select count(*)
    from public.student_record_block_evidence link
    join public.student_record_draft_blocks block on block.id = link.block_id
    join public.student_record_drafts draft on draft.id = block.draft_id
    where draft.enrollment_id = (select id from public.enrollments
      where workspace_id = (select user_one_workspace from test_context)
        and student_id = (select first_student from test_context))
  ),
  1::bigint,
  'every persisted draft block keeps its source record link'
);
select extensions.is(
  public.save_student_record_draft(
    (select user_one_workspace from test_context),
    (select active_class from test_context),
    (select id from public.class_subjects
      where workspace_id = (select user_one_workspace from test_context)
        and class_id = (select active_class from test_context)
        and semester = 1
      order by display_order limit 1),
    (select id from public.enrollments
      where workspace_id = (select user_one_workspace from test_context)
        and student_id = (select first_student from test_context)),
    '진로 탐색 과정에서 근거를 구체화함.',
    '[12진로03-01] 진로 교육 기회를 탐색함.',
    '근거 중심으로 작성함.',
    jsonb_build_array(jsonb_build_object(
      'id', 'cdcdcdcd-cdcd-cdcd-cdcd-cdcdcdcdcdcd',
      'text', '진로 상담 기록을 바탕으로 진로 탐색 활동에 적극적으로 참여함.',
      'origin', 'manual',
      'tagName', '진로상담',
      'evidenceRecordIds', jsonb_build_array('dddddddd-dddd-dddd-dddd-dddddddddddd')
    )),
    'confirmed',
    1
  )->>'status',
  'confirmed',
  'student record draft can be confirmed after server-side evidence validation'
);
select extensions.throws_ok(
  $$
    select public.save_student_record_draft(
      (select user_one_workspace from test_context),
      (select active_class from test_context),
      (select id from public.class_subjects
        where workspace_id = (select user_one_workspace from test_context)
          and class_id = (select active_class from test_context)
          and semester = 1
        order by display_order limit 1),
      (select id from public.enrollments
        where workspace_id = (select user_one_workspace from test_context)
          and student_id = (select first_student from test_context)),
      '', '', '',
      jsonb_build_array(jsonb_build_object(
        'id', 'cdcdcdcd-cdcd-cdcd-cdcd-cdcdcdcdcdcd',
        'text', '진로 탐색 활동에 적극적으로 참여함.',
        'origin', 'manual',
        'tagName', '진로상담',
        'evidenceRecordIds', jsonb_build_array('dddddddd-dddd-dddd-dddd-dddddddddddd')
      )),
      'draft',
      1
    )
  $$,
  '40001',
  'draft changed since it was loaded',
  'student record draft rejects a stale expected version'
);
select extensions.throws_ok(
  $$
    select public.save_student_record_draft(
      (select user_one_workspace from test_context),
      (select active_class from test_context),
      (select id from public.class_subjects
        where workspace_id = (select user_one_workspace from test_context)
          and class_id = (select active_class from test_context)
          and semester = 1
        order by display_order limit 1),
      (select id from public.enrollments
        where workspace_id = (select user_one_workspace from test_context)
          and student_id = (select first_student from test_context)),
      '', '', '',
      jsonb_build_array(jsonb_build_object(
        'id', 'cdcdcdcd-cdcd-cdcd-cdcd-cdcdcdcdcdcd',
        'text', '김학생이 진로 탐색 활동에 적극적으로 참여함.',
        'origin', 'manual',
        'tagName', '진로상담',
        'evidenceRecordIds', jsonb_build_array('dddddddd-dddd-dddd-dddd-dddddddddddd')
      )),
      'confirmed',
      2
    )
  $$,
  '22023',
  'draft contains a roster name',
  'student record draft rejects a real roster name'
);
select extensions.is(
  jsonb_array_length(public.load_student_record_export(
    (select user_one_workspace from test_context),
    (select id from public.class_subjects
      where workspace_id = (select user_one_workspace from test_context)
        and class_id = (select active_class from test_context)
        and semester = 1
      order by display_order limit 1)
  )),
  1,
  'student record export includes only validated confirmed active drafts'
);

reset role;
update public.records
set review_status = '미분류'
where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
set local role authenticated;
select extensions.throws_ok(
  $$
    select public.load_student_record_export(
      (select user_one_workspace from test_context),
      (select id from public.class_subjects
        where workspace_id = (select user_one_workspace from test_context)
          and class_id = (select active_class from test_context)
          and semester = 1
        order by display_order limit 1)
    )
  $$,
  '22023',
  'confirmed draft failed export validation',
  'student record export revalidates evidence state at download time'
);
reset role;
update public.records
set review_status = '확정'
where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
set local role authenticated;

reset role;
insert into public.records (
  id, workspace_id, class_id, category, raw_text, summary, occurred_at,
  review_status, source, created_by, created_at
)
select
  gen_random_uuid(),
  (select user_one_workspace from test_context),
  (select active_class from test_context),
  '생활',
  '페이지네이션 테스트 기록 ' || item,
  '페이지네이션 테스트 기록 ' || item,
  '2026-07-01T09:00:00+09:00'::timestamptz + make_interval(secs => item),
  '확정',
  '상세 기록',
  (select auth.uid()),
  '2026-07-01T09:00:00+09:00'::timestamptz + make_interval(secs => item)
from generate_series(1, 51) item;

insert into public.records (
  id, workspace_id, class_id, category, raw_text, summary, occurred_at,
  review_status, source, created_by, created_at
)
select
  item.id,
  (select user_one_workspace from test_context),
  (select active_class from test_context),
  '생활',
  '동일 시각 커서 테스트',
  '동일 시각 커서 테스트',
  '2026-06-01T09:00:00+09:00',
  '확정',
  '상세 기록',
  (select auth.uid()),
  '2026-06-01T09:00:00+09:00'
from (values
  ('88888888-8888-8888-8888-888888888888'::uuid),
  ('99999999-9999-9999-9999-999999999999'::uuid)
) item(id);
set local role authenticated;

select extensions.is(
  jsonb_array_length(public.load_app_data((select user_one_workspace from test_context))->'records'),
  50,
  'app loader bounds the initial record payload'
);
select extensions.is(
  (public.load_app_data((select user_one_workspace from test_context))->>'recordsHasMore')::boolean,
  true,
  'app loader reports that older records are available'
);
select extensions.is(
  jsonb_array_length(
    public.load_record_page(
      (select user_one_workspace from test_context),
      (select active_class from test_context),
      null,
      null,
      null,
      20
    )->'records'
  ),
  20,
  'record page loader applies the requested page size'
);
select extensions.is(
  (
    with first_page as (
      select public.load_record_page(
        (select user_one_workspace from test_context),
        (select active_class from test_context),
        null,
        null,
        null,
        20
      ) as payload
    ),
    second_page as (
      select public.load_record_page(
        (select user_one_workspace from test_context),
        (select active_class from test_context),
        null,
        (payload->'nextCursor'->>'createdAt')::timestamptz,
        (payload->'nextCursor'->>'id')::uuid,
        20
      ) as payload
      from first_page
    )
    select count(*)
    from first_page, second_page,
      jsonb_array_elements(first_page.payload->'records') first_record,
      jsonb_array_elements(second_page.payload->'records') second_record
    where first_record->>'id' = second_record->>'id'
  ),
  0::bigint,
  'record cursor pages do not overlap'
);
select extensions.throws_ok(
  $$
    select public.load_record_page(
      (select user_one_workspace from test_context),
      (select active_class from test_context),
      null, null, null, 0
    )
  $$,
  '22023',
  'record page limit must be between 1 and 50',
  'record page loader rejects a zero limit'
);
select extensions.throws_ok(
  $$
    select public.load_record_page(
      (select user_one_workspace from test_context),
      (select active_class from test_context),
      null, now(), null, 20
    )
  $$,
  '22023',
  'record page cursor fields must be provided together',
  'record page loader rejects a half cursor'
);
select extensions.is(
  (
    with first_page as (
      select public.load_record_page(
        (select user_one_workspace from test_context),
        (select active_class from test_context),
        null,
        '2026-06-02T09:00:00+09:00',
        'ffffffff-ffff-ffff-ffff-ffffffffffff',
        1
      ) as payload
    ), second_page as (
      select public.load_record_page(
        (select user_one_workspace from test_context),
        (select active_class from test_context),
        null,
        (payload->'nextCursor'->>'createdAt')::timestamptz,
        (payload->'nextCursor'->>'id')::uuid,
        1
      ) as payload
      from first_page
    )
    select count(distinct record->>'id')
    from (
      select jsonb_array_elements(first_page.payload->'records') as record from first_page
      union all
      select jsonb_array_elements(second_page.payload->'records') as record from second_page
    ) pages
  ),
  2::bigint,
  'record cursor uses id as a stable tie breaker for identical timestamps'
);
select extensions.ok(
  (
    with first_page as (
      select public.load_record_page(
        (select user_one_workspace from test_context),
        (select active_class from test_context),
        null, null, null, 50
      ) as payload
    ), last_page as (
      select public.load_record_page(
        (select user_one_workspace from test_context),
        (select active_class from test_context),
        null,
        (payload->'nextCursor'->>'createdAt')::timestamptz,
        (payload->'nextCursor'->>'id')::uuid,
        50
      ) as payload
      from first_page
    )
    select last_page.payload->'nextCursor' = 'null'::jsonb from last_page
  ),
  'last record page returns a null cursor when no more rows remain'
);
select extensions.is(
  jsonb_array_length(
    public.load_record_page(
      (select user_one_workspace from test_context),
      (select active_class from test_context),
      (select first_student from test_context),
      null,
      null,
      20
    )->'records'
  ),
  3,
  'student record pages only return records linked to that student'
);

select extensions.is(
  public.set_pseudonym_mode((select user_one_workspace from test_context), true),
  true,
  'pseudonym mode RPC returns the stored value'
);
select extensions.is(
  (public.load_app_data((select user_one_workspace from test_context))->>'pseudonymMode')::boolean,
  true,
  'app loader reflects pseudonym mode'
);

reset role;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
set local role authenticated;

select extensions.is(
  (
    select count(*)
    from public.records
    where workspace_id = (select user_one_workspace from test_context)
  ),
  0::bigint,
  'RLS hides another workspace records'
);
select extensions.throws_ok(
  $$
    select public.transition_task(
      (select user_one_workspace from test_context),
      'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      '할 일'
    )
  $$,
  '42501',
  'forbidden',
  'RPC membership checks reject cross-workspace mutation'
);
select extensions.throws_ok(
  $$
    select public.load_record_page(
      (select user_one_workspace from test_context),
      (select active_class from test_context),
      null,
      null,
      null,
      20
    )
  $$,
  '42501',
  'forbidden',
  'record pagination rejects cross-workspace reads'
);

reset role;

select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
set local role authenticated;

select extensions.ok(
  not has_table_privilege('authenticated', 'public.audit_events', 'UPDATE'),
  'audit events cannot be updated directly'
);
select extensions.ok(
  not has_table_privilege('authenticated', 'public.task_status_history', 'DELETE'),
  'task history cannot be deleted directly'
);
select extensions.ok(
  not has_table_privilege('authenticated', 'public.tasks', 'UPDATE'),
  'domain tables can only be mutated through RPCs'
);
select extensions.ok(
  (select relrowsecurity from pg_class where oid = 'public.records'::regclass),
  'records have row level security enabled'
);
select extensions.is(
  (
    select count(*)
    from pg_class relation
    join pg_namespace namespace on namespace.oid = relation.relnamespace
    where namespace.nspname = 'public'
      and relation.relkind in ('r', 'p')
      and not relation.relrowsecurity
  ),
  0::bigint,
  'every public table has row level security enabled'
);
select extensions.is(
  (
    select count(*)
    from information_schema.role_table_grants privilege
    where privilege.table_schema = 'public' and privilege.grantee = 'anon'
  ),
  0::bigint,
  'anon has no direct privileges on public tables'
);
select extensions.is(
  (
    select count(*)
    from public.academic_years
    where workspace_id = (select user_one_workspace from test_context)
      and is_current
  ),
  1::bigint,
  'workspace has exactly one current academic year'
);

select * from extensions.finish(true);
rollback;
