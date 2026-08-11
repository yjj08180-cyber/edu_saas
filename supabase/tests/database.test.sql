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
    from public.academic_years
    where workspace_id = (select user_one_workspace from test_context)
      and is_current
  ),
  1::bigint,
  'workspace has exactly one current academic year'
);

select * from extensions.finish(true);
rollback;
