import { describe, expect, it } from "vitest";
import { needsTeacherReview } from "@/lib/domain/review";
import type { RecordEntry, RecordReviewStatus } from "@/lib/domain/types";

function record(reviewStatus: RecordReviewStatus): RecordEntry {
  return {
    id: "record-1",
    classId: "class-1",
    studentIds: [],
    category: "미분류",
    rawText: "원문",
    summary: "원문",
    occurredAt: "2026-08-12T09:00:00+09:00",
    createdAt: "2026-08-12T09:00:00+09:00",
    reviewStatus,
    source: "빠른 기록",
    tags: [],
  };
}

describe("needsTeacherReview", () => {
  it("확정된 기록은 확인 목록에서 빠진다", () => {
    expect(needsTeacherReview(record("확정"))).toBe(false);
  });

  it("교사 확인이 남은 상태를 모두 포함한다", () => {
    expect(needsTeacherReview(record("확인 필요"))).toBe(true);
    expect(needsTeacherReview(record("미분류"))).toBe(true);
    expect(needsTeacherReview(record("AI 실패"))).toBe(true);
  });

  /**
   * 이 한 줄이 회귀 방지의 핵심이다. 'AI 분석 중'이 빠지면 함수가 끊겨 분석을
   * 끝내지 못한 기록이 DB에는 남고 어느 화면에도 나오지 않는다.
   */
  it("끊긴 분석이 남긴 'AI 분석 중'을 놓치지 않는다", () => {
    expect(needsTeacherReview(record("AI 분석 중"))).toBe(true);
  });
});
