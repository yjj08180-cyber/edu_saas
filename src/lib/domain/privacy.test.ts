import { describe, expect, it } from "vitest";
import { maskSensitiveText, sanitizeSpreadsheetCell } from "@/lib/domain/privacy";
import { createDemoStudents } from "@/lib/mock-data";

describe("개인정보 보호", () => {
  it("명렬 실명과 직접 식별자를 외부 전송 전 마스킹한다", () => {
    const result = maskSensitiveText(
      "박서연 보호자 010-1234-5678, seoyeon@example.com, 090101-4123456 확인",
      createDemoStudents(),
    );
    expect(result.maskedText).toContain("[학생_11]");
    expect(result.maskedText).not.toContain("박서연");
    expect(result.maskedText).not.toContain("010-1234-5678");
    expect(result.maskedText).not.toContain("seoyeon@example.com");
    expect(result.maskedText).not.toContain("090101-4123456");
    expect(result.matchedStudentIds).toEqual(["student-11"]);
    expect(result.safe).toBe(true);
  });

  it("스프레드시트 수식 주입 문자를 문자열로 고정한다", () => {
    expect(sanitizeSpreadsheetCell("=HYPERLINK(\"bad\")")).toBe("'=HYPERLINK(\"bad\")");
  });
});
