import { defineConfig, devices } from "@playwright/test";

const playwrightPort = process.env.PLAYWRIGHT_PORT ?? "3000";
const playwrightHost = process.env.PLAYWRIGHT_HOST ?? "127.0.0.1";
const playwrightBaseUrl = `http://${playwrightHost}:${playwrightPort}`;
const webServerCommand = process.env.E2E_SUPABASE === "true"
  ? `npm run build && npm run start -- --hostname 127.0.0.1 --port ${playwrightPort}`
  : `npm run dev -- --hostname 127.0.0.1 --port ${playwrightPort}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  use: { baseURL: playwrightBaseUrl, trace: "retain-on-failure" },
  webServer: {
    command: webServerCommand,
    url: playwrightBaseUrl,
    // smoke.spec.ts는 데모 모드(Supabase 미설정 → 샘플 데이터, 인증 없음)를 전제로
    // 작성되어 있다. 개발자 로컬에 .env.local이 생기면 앱이 실제 인증을 요구해
    // /login으로 리다이렉트하고 모든 테스트가 실패한다. CI에는 .env.local이 없어
    // 통과하므로 로컬에서만 깨지는, 알아채기 가장 어려운 형태였다.
    //
    // Next.js는 이미 정의된 process.env 값을 .env.local로 덮어쓰지 않으므로,
    // 빈 문자열을 넘기면 데모 모드가 확정된다. E2E_SUPABASE=true인 실DB 경로는
    // 반대로 실제 값이 필요하므로 건드리지 않는다.
    env: process.env.E2E_SUPABASE === "true" ? {} : {
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
    },
    // 이미 떠 있는 서버는 위 env가 적용되지 않은 상태일 수 있다. 데모 경로에서는
    // 환경이 어긋난 서버를 재사용하느니 새로 띄운다.
    reuseExistingServer: false,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["iPhone 13"] } },
  ],
});
