# 담임수첩 MVP

교사의 학생 기록을 후속업무와 연결해 누락을 줄이는 Next.js/Supabase 기반 PWA입니다.

## 로컬 실행

```bash
npm install
cp .env.example .env.local
npm run dev
```

Supabase 환경변수가 없으면 샘플 데이터가 있는 데모 모드로 실행됩니다. 실제 데이터는 저장되지 않으며 새로고침 시 초기화됩니다.

실제 DB 연동을 로컬에서 실행하려면 다음 순서를 사용합니다.

```bash
npm run supabase:start
npm run supabase:reset
npm run supabase:test
npm run supabase:types
npm run test:e2e:supabase
```

## 운영 설정

1. 담임수첩 전용 Supabase 프로젝트 `igojywrlvbxqgqckgqgz` (`https://igojywrlvbxqgqckgqgz.supabase.co`, Seoul `ap-northeast-2`)를 사용합니다. `gwanje`와 `Compy_Consulting_SaaS`는 별도 서비스이므로 연결하지 않습니다.
2. 적용·검증 상태와 후속 migration 절차는 [Supabase 최초 적용 런북](docs/supabase-initial-rollout.md)을 따릅니다.
3. `.env.example`의 Supabase 값을 설정하고 Magic Link Redirect URL에 `/auth/confirm`을 등록합니다.
4. OpenAI 사용 전 개인정보 처리 검토를 마친 뒤 `OPENAI_LIVE_DATA_ENABLED=true`를 설정합니다.
5. Vercel 프로젝트의 Function region을 `icn1`로 확인합니다.

Preview/Production DB 분리, `main`의 Staged Production 승격, 장애 롤백 절차는 [Vercel 배포·승격 운영 런북](docs/vercel-release.md)을 따릅니다.

`202608100001_initial.sql`은 2026-08-12 현재 Seoul 원격에 적용되어 동결됐습니다. 앞으로는 변경마다 시간순 새 forward-only migration을 추가합니다.

## 검증

```bash
npm run typecheck
npm run lint
npm test
npm run supabase:test
npm run build
npm run test:e2e
npm run test:e2e:supabase
```
