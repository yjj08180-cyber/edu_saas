import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { analyzeWithRules } from "@/lib/domain/ai-rules";
import { maskSensitiveText } from "@/lib/domain/privacy";
import { RECORD_CATEGORIES, TASK_IMPORTANCE, type AiSuggestion, type Student } from "@/lib/domain/types";
import { isLiveAiEnabled } from "@/lib/env";

const SuggestionOutput = z.object({
  studentTokens: z.array(z.string()).max(10),
  category: z.enum(RECORD_CATEGORIES),
  summary: z.string().min(1).max(180),
  tags: z.array(z.string().max(24)).max(6),
  task: z.object({
    needed: z.boolean(),
    title: z.string().max(80),
    dueDate: z.string().nullable(),
    importance: z.enum(TASK_IMPORTANCE),
  }),
  confidence: z.number().min(0).max(1),
});

/**
 * OpenAI 호출 상한.
 *
 * 이 호출은 `startQuickAnalysis` 서버 액션 안에서 인라인으로 일어난다. 실패하면
 * 호출자가 `fail_record_analysis`로 레코드를 'AI 실패'로 내려야 교사가 대시보드에서
 * 다시 만날 수 있다. SDK 기본값(타임아웃 10분)은 함수 실행 한도보다 훨씬 길어서,
 * 그대로 두면 플랫폼이 함수를 먼저 죽이고 실패 처리 자체가 실행되지 않는다 —
 * 레코드가 'AI 분석 중'에 갇힌 채 남는다.
 *
 * 페이지의 maxDuration은 30초다. 최악의 경우 12s + 백오프 + 12s ≈ 25초로,
 * 실패 처리와 응답에 쓸 여유가 남는다.
 */
const OPENAI_TIMEOUT_MS = 12_000;
const OPENAI_MAX_RETRIES = 1;

export async function analyzeRecord(text: string, students: Student[]): Promise<AiSuggestion> {
  const masked = maskSensitiveText(text, students);
  if (!masked.safe || !isLiveAiEnabled()) return analyzeWithRules(text, students);

  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    timeout: OPENAI_TIMEOUT_MS,
    maxRetries: OPENAI_MAX_RETRIES,
  });
  const tokens = Object.keys(masked.tokenToStudentId);
  const response = await client.responses.parse({
    model: process.env.OPENAI_MODEL ?? "gpt-5-mini",
    store: false,
    input: [
      {
        role: "system",
        content: [
          "대한민국 담임교사의 익명화된 학생 관찰 기록을 구조화한다.",
          `사용 가능한 학생 토큰: ${tokens.length ? tokens.join(", ") : "없음"}.`,
          "본문에 실제로 등장한 토큰만 studentTokens에 포함한다.",
          "교사가 확인하기 전 어떤 업무도 실행되지 않는다.",
          "날짜는 YYYY-MM-DD, 기한을 확정할 수 없으면 null로 반환한다.",
        ].join(" "),
      },
      { role: "user", content: masked.maskedText },
    ],
    text: { format: zodTextFormat(SuggestionOutput, "teacher_note_suggestion") },
  });

  const parsed = response.output_parsed;
  if (!parsed) throw new Error("AI 구조화 응답을 해석하지 못했습니다.");
  return {
    studentIds: parsed.studentTokens
      .map((token) => masked.tokenToStudentId[token])
      .filter((value): value is string => Boolean(value)),
    category: parsed.category,
    summary: parsed.summary,
    tags: parsed.tags,
    task: {
      needed: parsed.task.needed,
      title: parsed.task.title || "후속 확인",
      dueDate: parsed.task.dueDate ?? undefined,
      importance: parsed.task.importance,
    },
    confidence: parsed.confidence,
    provider: "openai",
  };
}
