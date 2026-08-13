import { describe, expect, it } from "vitest";
import { addCalendarDays, daysFromToday, formatKoreanDateTime, formatKoreanFullDate, resolveKoreanDueDate, waitingDays } from "@/lib/domain/date";

describe("서울 시간 날짜 계산", () => {
  it("달력일을 더하고 지연일을 계산한다", () => {
    expect(addCalendarDays("2026-08-10", 1)).toBe("2026-08-11");
    expect(daysFromToday("2026-08-08", "2026-08-10")).toBe(-2);
  });

  it("한국어 상대 기한을 해석한다", () => {
    expect(resolveKoreanDueDate("내일까지 제출", "2026-08-10")).toBe("2026-08-11");
    expect(resolveKoreanDueDate("다음 주 월요일 상담", "2026-08-10")).toBe("2026-08-17");
  });

  it("상태 변경일부터 대기 경과일을 계산한다", () => {
    expect(waitingDays("2026-08-06T09:00:00+09:00", "2026-08-10")).toBe(4);
  });

  it("한국어 날짜 표기를 런타임 로캘과 무관하게 고정한다", () => {
    expect(formatKoreanFullDate("2026-08-10")).toBe("2026년 8월 10일 월요일");
    expect(formatKoreanDateTime("2026-08-10T12:55:00+09:00")).toBe("8월 10일 오후 12:55");
  });
});
