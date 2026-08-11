import { describe, expect, it } from "vitest";
import { parseCsv, parseRosterMatrix } from "@/lib/domain/roster";

describe("명렬 파싱", () => {
  it("1~5행의 헤더를 감지하고 민감 컬럼을 제외한다", () => {
    const matrix = [
      ["2026학년도 명렬"],
      [],
      ["학년", "반", "번호", "성명", "주민등록번호", "보호자 연락처"],
      [3, 2, 1, "강다은", "000000-0000000", "010-0000-0000"],
      [3, 2, 2, "고윤서", "000000-0000000", "010-0000-0000"],
    ];
    const result = parseRosterMatrix(matrix, 2026);
    expect(result.headerRow).toBe(3);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toMatchObject({ academicYear: 2026, grade: 3, className: "2", number: 1, name: "강다은" });
    expect(result.droppedColumns).toEqual(["주민등록번호", "보호자연락처"]);
  });

  it("학급 번호 중복을 충돌로 표시한다", () => {
    const result = parseRosterMatrix([
      ["학년", "반", "번호", "성명"],
      [3, 2, 1, "강다은"],
      [3, 2, 1, "고윤서"],
    ], 2026);
    expect(result.rows[1].conflict).toContain("중복");
  });

  it("따옴표와 쉼표가 포함된 CSV를 읽는다", () => {
    expect(parseCsv('학년,반,번호,성명\n3,2,1,"홍,지안"')[1][3]).toBe("홍,지안");
  });
});
