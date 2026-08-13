import { execFileSync, spawnSync } from "node:child_process";

const cliVersion = "2.113.0";
const statusOutput = execFileSync(
  "npx",
  ["--yes", `supabase@${cliVersion}`, "status", "-o", "env"],
  { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
);

const localEnv = {};
for (const line of statusOutput.split("\n")) {
  const match = line.match(/^([A-Z_]+)=(.*)$/);
  if (!match) continue;
  const [, name, rawValue] = match;
  try {
    localEnv[name] = JSON.parse(rawValue);
  } catch {
    localEnv[name] = rawValue;
  }
}

if (!localEnv.API_URL || !localEnv.PUBLISHABLE_KEY) {
  throw new Error("로컬 Supabase가 실행 중이 아닙니다. npm run supabase:start를 먼저 실행하세요.");
}

const result = spawnSync(
  "npx",
  ["playwright", "test", "tests/e2e/supabase.spec.ts", "--project=chromium"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: localEnv.API_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: localEnv.PUBLISHABLE_KEY,
      NEXT_PUBLIC_SITE_URL: "http://localhost:3100",
      E2E_SUPABASE: "true",
      PLAYWRIGHT_HOST: "localhost",
      PLAYWRIGHT_PORT: "3100",
      SUPABASE_INBUCKET_URL: localEnv.INBUCKET_URL ?? localEnv.MAILPIT_URL,
    },
  },
);

process.exit(result.status ?? 1);
