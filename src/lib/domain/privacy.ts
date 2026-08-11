import type { Student } from "@/lib/domain/types";

const DIRECT_IDENTIFIER_PATTERNS: Array<[string, RegExp]> = [
  ["주민등록번호", /\b\d{6}\s*[- ]?\s*[1-4]\d{6}\b/g],
  ["전화번호", /\b(?:01[016789])[- .]?\d{3,4}[- .]?\d{4}\b/g],
  ["이메일", /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi],
];

export interface MaskResult {
  maskedText: string;
  tokenToStudentId: Record<string, string>;
  matchedStudentIds: string[];
  removedIdentifiers: string[];
  safe: boolean;
}

export function maskSensitiveText(text: string, students: Student[]): MaskResult {
  let maskedText = text;
  const tokenToStudentId: Record<string, string> = {};
  const matchedStudentIds: string[] = [];
  const removedIdentifiers: string[] = [];

  [...students]
    .sort((a, b) => b.name.length - a.name.length)
    .forEach((student) => {
      if (!student.name || !maskedText.includes(student.name)) return;
      const token = `[학생_${student.number}]`;
      maskedText = maskedText.split(student.name).join(token);
      tokenToStudentId[token] = student.id;
      matchedStudentIds.push(student.id);
    });

  for (const [label, pattern] of DIRECT_IDENTIFIER_PATTERNS) {
    if (pattern.test(maskedText)) {
      removedIdentifiers.push(label);
      pattern.lastIndex = 0;
      maskedText = maskedText.replace(pattern, `[${label}_삭제]`);
    }
    pattern.lastIndex = 0;
  }

  return {
    maskedText,
    tokenToStudentId,
    matchedStudentIds: [...new Set(matchedStudentIds)],
    removedIdentifiers,
    safe: !DIRECT_IDENTIFIER_PATTERNS.some(([, pattern]) => {
      pattern.lastIndex = 0;
      return pattern.test(maskedText);
    }),
  };
}

export function sanitizeSpreadsheetCell(value: unknown): string {
  const text = String(value ?? "").trim();
  return /^[=+\-@]/.test(text) ? `'${text}` : text;
}
