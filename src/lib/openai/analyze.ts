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

export async function analyzeRecord(text: string, students: Student[]): Promise<AiSuggestion> {
  const masked = maskSensitiveText(text, students);
  if (!masked.safe || !isLiveAiEnabled()) return analyzeWithRules(text, students);

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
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
