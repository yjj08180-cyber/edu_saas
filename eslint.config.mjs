import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // .claude/**, .github/skills/** 는 impeccable 스킬이 프로젝트에 설치한 벤더 코드다.
  // 우리가 유지보수하지 않으며, 린트 대상에 들어가면 경고 302건이 실제 소스의
  // 문제를 덮는다.
  globalIgnores([
    ".next/**",
    ".vercel/**",
    "node_modules/**",
    "teacher_note_prototype_UI/**",
    ".claude/**",
    ".github/skills/**",
    ".github/agents/**",
    "tmp/**",
    "output/**",
  ]),
]);
