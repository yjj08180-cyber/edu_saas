import { resolveKoreanDueDate } from "@/lib/domain/date";
import { maskSensitiveText } from "@/lib/domain/privacy";
import type { AiSuggestion, RecordCategory, Student } from "@/lib/domain/types";

export function analyzeWithRules(text: string, students: Student[]): AiSuggestion {
  const masked = maskSensitiveText(text, students);
  let category: RecordCategory = "미분류";
  if (/지각|결석|청소|교실|체육|생활/.test(text)) category = "생활";
  if (/수행|과제|평가|자료|숙제|재제출/.test(text)) category = "과제·평가";
  if (/상담|고민/.test(text)) category = "상담";
  if (/학부모|어머니|아버지|보호자/.test(text)) category = "학부모";
  if (/진로|학과|진학/.test(text)) category = "진로";

  const taskNeeded = /재제출|까지|확인|제출|연락|전화|안내|신청|상담|보기로/.test(text);
  let title = "후속 확인";
  if (/재제출/.test(text)) title = "재제출 확인";
  else if (/전화|연락/.test(text)) title = "보호자 연락";
  else if (/상담/.test(text)) title = "상담 진행";
  else if (/제출/.test(text)) title = "제출 확인";

  const summary = text.trim().length > 80 ? `${text.trim().slice(0, 80)}…` : text.trim();
  const tags = [category];
  if (/진로|학과|진학/.test(text) && !tags.includes("진로")) tags.push("진로");

  return {
    studentIds: masked.matchedStudentIds,
    category,
    summary,
    tags,
    task: {
      needed: taskNeeded,
      title,
      dueDate: resolveKoreanDueDate(text),
      importance: /반드시|긴급|오늘|지연/.test(text) ? "높음" : "보통",
    },
    confidence: masked.matchedStudentIds.length ? 0.84 : 0.58,
    provider: "rules",
  };
}
