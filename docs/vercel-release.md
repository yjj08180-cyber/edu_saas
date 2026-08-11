# Vercel 배포·승격 운영 런북

## 운영 모델

```text
기능 브랜치/PR -> Preview 배포(Preview DB) -> CI·수동 검증
              -> main 병합 -> Staged Production(Production DB)
              -> 스모크 테스트 -> Production 승격
              -> 장애 발생 시 즉시 rollback
```

기능 브랜치의 Preview 빌드를 Production에 그대로 재사용하지 않는다. `main`에서 Production 환경변수로 새 후보 빌드를 만든 뒤 검증하고 승격한다. 이 방식은 공개 도메인에 연결되는 산출물과 실제 Production DB 조합을 최종 확인할 수 있다.

## 현재 Vercel 프로젝트 설정

- 팀: `jaejuns-projects-c3b2a178`
- 프로젝트: `edu-saas`
- Production 브랜치: `main`
- Framework: Next.js
- Node.js: `22.x`
- Function 리전: `icn1` (Seoul)
- Auto-assign Custom Production Domains: 비활성화
- PR 코멘트: 활성화
- 기본 Production 도메인: `https://edu-saas-phi.vercel.app`
- `main` 보호 규칙: PR 필수, 최신 `main` 기준 `Quality`·`E2E`·`Vercel` 성공 필수, 미해결 대화 차단

1인 운영을 고려해 승인 리뷰 수는 요구하지 않는다. 강제 push와 브랜치 삭제는 허용하지 않는다.

`main` 커밋은 Production 환경으로 빌드되지만 도메인에는 자동 연결되지 않는다. 배포가 `Staged` 상태일 때 검증한 후 명시적으로 승격한다.

## GitHub 연동

Vercel GitHub App과 `yjj08180-cyber/edu_saas` 저장소는 연결되어 있다. Vercel Project Settings의 Git에서 연결 상태를 확인한다.

로컬 CLI를 연결할 때는 먼저 `jaejuns-projects-c3b2a178` 팀을 사용할 수 있는 Vercel 계정으로 로그인한 뒤 실행한다.

```bash
npx vercel@58.9.1 login
npx vercel@58.9.1 link --scope jaejuns-projects-c3b2a178 --project edu-saas --yes
```

연결 후 Vercel Project Settings의 Environments에서 Production Branch가 `main`인지, Production의 `Auto-assign Custom Production Domains`가 꺼져 있는지 다시 확인한다.

## DB와 환경변수 분리

담임수첩용 Supabase Preview/Production 프로젝트를 서로 분리한다. 같은 서비스 계정의 기존 프로젝트라도 담임수첩 초기 스키마와 다른 기존 스키마나 migration history가 있으면 빈 최초 적용 대상으로 취급하지 않는다. Production 데이터를 Preview로 복제하거나 Preview 접속값을 Production에 등록하지 않는다.

현재 담임수첩 `edu_saas`의 지정 Production Supabase 프로젝트는 Seoul 리전의 `igojywrlvbxqgqckgqgz`다. 초기 스키마는 2026-08-12 적용되어 동결됐다. 기존 Tokyo 프로젝트 `qirkswpktdrwtyqvgjzy`는 rollback 관찰용으로만 보존한다. `gwanje`와 `Compy_Consulting_SaaS`는 별도 서비스이므로 이 저장소의 배포 대상 또는 Preview/Production 후보로 사용하지 않는다.

2026-08-12 Vercel Production의 `SUPABASE_PROJECT_REF`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`를 Seoul 프로젝트 값으로 교체했다. Preview에는 Production DB 값을 등록하지 않았다. 커밋 `4e180da`로 Staged Production `3PDypyw9rTvdnCdWujcufBejsAbB`를 새로 빌드했고, `https://edu-saas-118hh8xoy-jaejuns-projects-c3b2a178.vercel.app`에서 실계정 가입·매직링크 로그인·세션 유지·설정 화면 접근을 확인했다. 이 후보는 아직 Production 도메인으로 승격하지 않았다.

| 변수 | Preview | Production |
| --- | --- | --- |
| `APP_ENV` | `preview` | `production` |
| `SUPABASE_PROJECT_REF` | Preview 프로젝트 ref | Production 프로젝트 ref |
| `NEXT_PUBLIC_SUPABASE_URL` | Preview URL | Production URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Preview key | Production key |
| `SUPABASE_SERVICE_ROLE_KEY` | Preview key, 필요한 서버 작업에만 사용 | Production key, 필요한 서버 작업에만 사용 |
| `NEXT_PUBLIC_SITE_URL` | 등록하지 않음. Vercel Preview URL 사용 | `https://edu-saas-phi.vercel.app` 또는 운영 도메인 |
| `OPENAI_MODEL` | `gpt-5-mini` | `gpt-5-mini` |
| `OPENAI_LIVE_DATA_ENABLED` | 개인정보 검토 전 `false` | 개인정보 검토 전 `false` |
| `OPENAI_API_KEY` | 필요할 때 별도 Preview key | 필요할 때 별도 Production key |

Vercel Dashboard의 Environment Variables에서 각 변수를 환경별로 따로 등록한다. `NEXT_PUBLIC_` 변수는 브라우저에 노출되므로 비밀키를 넣지 않는다.

두 Supabase 프로젝트가 다른지 배포 전 확인한다.

```bash
npm run verify:db-isolation -- <preview-project-ref> <production-project-ref>
```

Vercel 빌드에서는 `scripts/verify-deployment-env.mjs`가 다음 조건을 강제한다.

- `APP_ENV`와 `VERCEL_ENV` 일치
- Supabase URL과 `SUPABASE_PROJECT_REF` 일치
- Preview/Production Supabase 값 누락 시 빌드 실패
- Production 사이트 URL의 HTTPS 사용
- 실데이터 AI 활성화 시 OpenAI API 키 존재

각 Supabase 프로젝트가 사용자 데이터와 migration history가 없는 담임수첩 최초 적용 대상임을 확인한 뒤 초기 마이그레이션을 별도로 적용한다. 기존 스키마가 있는 프로젝트의 초기화·재사용은 데이터 처리 방침과 명시적 승인 없이 진행하지 않는다.

기존 프로젝트를 같은 서비스의 통합 DB로 재사용한다면 원격 선행 migration을 저장소 이력과 먼저 정합화하고, 담임수첩 변경을 그 다음 forward migration으로 검증한다. 이 경우 아래의 빈 DB 최초 적용 절차를 사용하지 않는다.

```bash
supabase link --project-ref <preview-project-ref>
supabase db push --dry-run
supabase db push

supabase link --project-ref <production-project-ref>
supabase db push --dry-run
supabase db push
```

Production에서는 `db reset --linked`와 `--include-seed`를 사용하지 않는다.

Supabase Auth 설정에는 다음 Redirect URL을 등록한다.

- Production: `https://edu-saas-phi.vercel.app/auth/confirm`
- Preview: `https://*-jaejuns-projects-c3b2a178.vercel.app/**`
- Local: `http://localhost:3000/auth/confirm`
- Local E2E: `http://localhost:3100/auth/confirm`

Magic-link의 `emailRedirectTo`는 빌드 시 고정된 `NEXT_PUBLIC_SITE_URL`이 아니라 현재 브라우저 origin을 사용한다. 따라서 허용 목록에 포함된 Staged Production 고유 URL에서 로그인한 뒤 같은 후보 배포로 돌아와 세션을 검증할 수 있다.

## Preview 검증

PR을 열거나 기능 브랜치에 push하면 Vercel이 Preview 배포를 만든다. 다음을 모두 통과해야 `main`에 병합한다.

1. GitHub Actions `Quality`, `E2E`, `Database`
2. Vercel Preview 빌드 성공
3. 로그인·명렬 등록·기록·업무·학생 타임라인 수동 스모크 테스트
4. Preview 데이터가 Production Supabase에 나타나지 않는지 확인
5. 브라우저 콘솔과 Vercel Function 로그에서 오류·민감정보 유출이 없는지 확인

## Production 후보 승격

PR을 `main`에 병합하면 Staged Production 배포가 생성된다. 후보 URL을 확인하고 Production 환경으로 스모크 테스트한다.

```bash
npx vercel@58.9.1 list --prod
npx vercel@58.9.1 inspect <candidate-deployment-url>
npx vercel@58.9.1 curl /login --deployment <candidate-deployment-url>
npx vercel@58.9.1 promote <candidate-deployment-url>
npx vercel@58.9.1 promote status
```

환경변수를 바꾼 뒤에는 기존 배포를 그대로 승격하지 말고 새 Production 후보를 빌드한다. `NEXT_PUBLIC_` 값은 빌드 시점에 고정된다.

## 장애 대응과 롤백

```bash
npx vercel@58.9.1 logs --environment production --status-code 5xx --since 30m
npx vercel@58.9.1 rollback
npx vercel@58.9.1 rollback status
npx vercel@58.9.1 logs --environment production --status-code 5xx --since 5m
```

롤백은 애플리케이션 배포만 되돌린다. DB 마이그레이션은 자동 복구되지 않으므로 Production 마이그레이션은 하위 호환 방식으로 설계하고 별도의 복구 절차를 준비한다.
