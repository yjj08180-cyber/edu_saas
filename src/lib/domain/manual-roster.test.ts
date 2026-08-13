import { describe, expect, it } from "vitest";
import {
  hasManualStudentDraftIssues,
  nextAvailableStudentNumber,
  parseManualStudentNumber,
  validateManualStudentDrafts,
} from "@/lib/domain/manual-roster";

describe("수동 명렬 등록", () => {
  it("기존 명렬과 대기 목록에서 비어 있는 첫 번호를 제안한다", () => {
    expect(nextAvailableStudentNumber([1, 3], [{ number: "2" }])).toBe(4);
    expect(nextAvailableStudentNumber([2, 3], [])).toBe(1);
  });

  it("양의 정수만 학생 번호로 허용한다", () => {
    expect(parseManualStudentNumber("12")).toBe(12);
    expect(parseManualStudentNumber("0")).toBeUndefined();
    expect(parseManualStudentNumber("1.5")).toBeUndefined();
    expect(parseManualStudentNumber("01")).toBeUndefined();
  });

  it("기존 번호와 대기 목록 중복을 각각 표시한다", () => {
    const issues = validateManualStudentDrafts([
      { id: "existing", number: "2", name: "기존 번호" },
      { id: "duplicate-a", number: "4", name: "중복 A" },
      { id: "duplicate-b", number: "4", name: "중복 B" },
    ], [1, 2, 3]);

    expect(issues.get("existing")?.number).toContain("현재 명렬");
    expect(issues.get("duplicate-a")?.number).toContain("대기 목록");
    expect(issues.get("duplicate-b")?.number).toContain("대기 목록");
    expect(hasManualStudentDraftIssues(issues)).toBe(true);
  });

  it("번호와 성명이 모두 유효하면 등록 준비 상태가 된다", () => {
    const issues = validateManualStudentDrafts([
      { id: "ready-1", number: "4", name: " 윤다정 " },
      { id: "ready-2", number: "5", name: "김하늘" },
    ], [1, 2, 3]);

    expect(hasManualStudentDraftIssues(issues)).toBe(false);
  });
});
