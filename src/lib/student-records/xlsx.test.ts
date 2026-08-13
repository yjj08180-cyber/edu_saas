import { describe, expect, it } from "vitest";
import { buildStudentRecordWorkbook, safeWorkbookFileSegment, sanitizeSpreadsheetText } from "./xlsx";

describe("sanitizeSpreadsheetText", () => {
  it("수식으로 해석될 수 있는 시작 문자를 무력화한다", () => {
    expect(sanitizeSpreadsheetText("=HYPERLINK(\"https://evil.example\")")).toBe("'=HYPERLINK(\"https://evil.example\")");
    expect(sanitizeSpreadsheetText("  +1+1")).toBe("'  +1+1");
    expect(sanitizeSpreadsheetText("정상 내용")).toBe("정상 내용");
  });

  it("파일명에 허용되지 않는 문자를 치환한다", () => {
    expect(safeWorkbookFileSegment("진로/직업:1학기")).toBe("진로_직업_1학기");
  });
});

describe("buildStudentRecordWorkbook", () => {
  it("검증 열과 텍스트 셀을 가진 XLSX를 만든다", async () => {
    const ExcelJS = (await import("exceljs")).default;
    const buffer = await buildStudentRecordWorkbook([{
      number: 1,
      name: "=위험",
      subject: "진로와 직업",
      content: "자료를 근거로 진로 계획을 구체화함.",
      byteCount: 58,
    }]);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);
    const worksheet = workbook.getWorksheet("학생부 초안");
    expect(worksheet?.getRow(4).values).toEqual([undefined, "번호", "이름", "과목", "내용", "바이트"]);
    expect(worksheet?.getCell("B5").value).toBe("'=위험");
    expect(worksheet?.getCell("D5").value).toBe("자료를 근거로 진로 계획을 구체화함.");
    expect(worksheet?.getCell("E5").value).toBe(58);
    expect(worksheet?.getCell("B5").formula).toBeUndefined();
  });
});
