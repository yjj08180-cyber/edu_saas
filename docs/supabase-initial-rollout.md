# Supabase 최초 적용 런북

이 문서는 빈 Supabase 환경에 담임수첩 스키마를 최초 적용하는 절차입니다. `202608100001_initial.sql`은 2026-08-12 현재 Seoul Production 원격에 적용됐으므로 동결됐습니다. 이후 변경은 새 forward-only migration으로만 추가합니다.

## 1. 로컬 기준선 확정

Docker가 실행 중인 상태에서 다음 검증을 모두 통과시킵니다.

```bash
npm run supabase:start
npm run supabase:reset
npm run supabase:test
npm run supabase:types
npm run typecheck
npm test
npm run test:e2e:supabase
npm run build
```

GitHub Actions의 `Database` 작업도 동일한 migration reset, pgTAP, 생성 타입 diff, 실제 인증 E2E를 독립 실행합니다.

`supabase:reset`은 로컬 DB를 다시 만들므로 로컬 테스트 데이터가 필요하면 먼저 백업합니다. 생성 타입 파일은 migration 변경 직후 다시 생성하고 함께 커밋합니다.

## 2. 전용 Supabase 프로젝트 준비

1. 담임수첩 `edu_saas`의 현재 Production 대상은 `igojywrlvbxqgqckgqgz` (`https://igojywrlvbxqgqckgqgz.supabase.co`, Seoul `ap-northeast-2`)입니다.
2. 같은 서비스 계정이나 제품군에 속한 프로젝트라도 기존 `public` 스키마와 migration history가 있으면 빈 최초 적용 대상으로 간주하지 않습니다.
3. 프로젝트에 사용자 데이터가 없고 migration history도 없는지 확인합니다.
4. 적용할 프로젝트 ref를 연결합니다.

```bash
npx --yes supabase@2.113.0 link --project-ref <PREVIEW_PROJECT_REF>
npx --yes supabase@2.113.0 migration list --linked
npx --yes supabase@2.113.0 db push --dry-run
```

새 빈 환경에서는 예상 변경이 아래 두 파일뿐일 때 최초 적용합니다.

- `202608100001_initial.sql`: 담임수첩 도메인 스키마
- `202608110001_enable_pgtap.sql`: DB 테스트용 pgTAP 확장

```bash
npx --yes supabase@2.113.0 db push
npx --yes supabase@2.113.0 migration list --linked
```

Supabase CLI가 만드는 원격 임시 로그인 역할은 `auth`와 `extensions` 스키마 권한이 제한되므로 현재 테스트 파일은 `test db --linked`로 실행하지 않습니다. `supabase/tests/database.test.sql`은 로컬에서 `npm run supabase:test`로 실행하고, 원격에서는 프로젝트 관리자 SQL 세션에서 실행합니다. 테스트는 `finish(true)`로 실패 시 예외를 발생시키며 마지막 `rollback`으로 테스트 데이터를 제거합니다.

## 3. Preview 앱 연결 확인

Vercel Preview 환경에 Preview 전용 `SUPABASE_PROJECT_REF`, URL, publishable key를 설정합니다. Supabase Auth Redirect URL에는 Preview 도메인의 `/auth/confirm`을 등록합니다.

아래 흐름을 실계정으로 확인합니다.

1. 매직링크 로그인 및 프로필·워크스페이스 자동 생성
2. 한 학년도·한 학급 명렬 등록
3. 학생/학급 전체/부서 업무 생성과 상태 변경
4. 빠른 기록 분석 실패 시 원문 보존
5. AI 제안 확인 후 기록과 후속업무의 동일 트랜잭션 저장
6. 새로고침 후 ID와 데이터 유지
7. 다른 계정에서 첫 계정 데이터가 보이지 않는지 확인

## 4. Production 최초 적용과 초기 파일 동결

Production은 Preview와 다른 Supabase 프로젝트를 사용합니다.

```bash
npm run verify:db-isolation -- <PREVIEW_PROJECT_REF> <PRODUCTION_PROJECT_REF>
npx --yes supabase@2.113.0 link --project-ref <PRODUCTION_PROJECT_REF>
npx --yes supabase@2.113.0 migration list --linked
npx --yes supabase@2.113.0 db push --dry-run
npx --yes supabase@2.113.0 db push
```

적용 직후 migration list와 주요 인증·명렬·기록 흐름을 다시 확인합니다. 그 시점부터 `202608100001_initial.sql`을 동결하고, 이후 변경은 시간순 새 파일로만 배포합니다.

## 현재 원격 적용 상태

`gwanje`와 `Compy_Consulting_SaaS`는 담임수첩과 별도 서비스입니다. 이 저장소에서 두 프로젝트를 link하거나 migration을 적용하지 않습니다.

2026-08-12 담임수첩 Production 대상 `igojywrlvbxqgqckgqgz` (`edu_work`, Seoul `ap-northeast-2`)에 다음 migration을 적용했습니다.

| 원격 migration | 상태 |
| --- | --- |
| `202608100001_initial.sql` | 적용 완료·동결 |
| `202608110001_enable_pgtap.sql` | 적용 완료 |

최종 `db push --dry-run` 결과는 `Remote database is up to date`이며, 로컬 fresh reset과 pgTAP 42개가 통과했습니다. 동일한 42개 테스트를 원격 관리자 SQL 세션에서도 `finish(true)`와 `rollback`으로 검증했습니다. Staged Production에서 실계정 가입·매직링크 로그인·세션 유지까지 확인했고, 원격에는 해당 사용자와 자동 생성된 profile/workspace/membership/preferences가 각각 1개씩 존재합니다.

Supabase Auth Site URL은 `https://edu-saas-phi.vercel.app`이며, 운영·Vercel Preview·로컬 3000·E2E 3100 콜백을 허용했습니다. 최초 적용에 사용한 임시 access token은 작업 직후 삭제했습니다. 저장소의 Supabase project link만 유지하며 계정 access token은 저장하지 않습니다.

로컬 앱의 gitignored `.env.local`과 Vercel Production에는 `igojywrlvbxqgqckgqgz`의 project ref, URL, publishable key가 설정돼 있습니다. `SUPABASE_SERVICE_ROLE_KEY`는 앱 실행에 필요하지 않아 저장하지 않았습니다. Preview에는 Production DB 자격 증명을 넣지 않았습니다.

기존 Tokyo 프로젝트 `qirkswpktdrwtyqvgjzy`는 현재 앱 대상에서 제외했습니다. rollback 관찰 기간 동안 보존하며 별도 승인 없이 삭제하거나 다시 연결하지 않습니다.
