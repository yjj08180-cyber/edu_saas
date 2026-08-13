import type { StudentRecordExportRow } from "@/lib/domain/types";

const FORMULA_PREFIX = /^[\s]*[=+\-@]/;

export function sanitizeSpreadsheetText(value: string): string {
  return FORMULA_PREFIX.test(value) ? `'${value}` : value;
}

export function safeWorkbookFileSegment(value: string): string {
  return value.normalize("NFKC").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim().slice(0, 60) || "학생부";
}

export async function buildStudentRecordWorkbook(rows: StudentRecordExportRow[]): Promise<Buffer> {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "담임수첩";
  workbook.created = new Date();
  workbook.modified = new Date();

  const worksheet = workbook.addWorksheet("학생부 초안", {
    views: [{ state: "frozen", ySplit: 4, showGridLines: false }],
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  worksheet.mergeCells("A1:E1");
  worksheet.getCell("A1").value = "학생부 세부능력 및 특기사항 검증본";
  worksheet.getCell("A1").font = { name: "Arial", size: 16, bold: true, color: { argb: "FF101820" } };
  worksheet.getCell("A1").alignment = { vertical: "middle", horizontal: "left" };
  worksheet.getRow(1).height = 30;

  worksheet.mergeCells("A2:E2");
  worksheet.getCell("A2").value = "확정된 활성 학생 초안만 포함 · 자동 업로드 없음";
  worksheet.getCell("A2").font = { name: "Arial", size: 10, color: { argb: "FF5B6573" } };
  worksheet.getRow(2).height = 21;

  const headers = ["번호", "이름", "과목", "내용", "바이트"];
  worksheet.getRow(4).values = headers;
  worksheet.getRow(4).height = 24;
  worksheet.getRow(4).eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF101820" } };
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.alignment = { vertical: "middle", horizontal: "center" };
  });

  rows.forEach((item) => {
    const row = worksheet.addRow([
      item.number,
      sanitizeSpreadsheetText(item.name),
      sanitizeSpreadsheetText(item.subject),
      sanitizeSpreadsheetText(item.content),
      item.byteCount,
    ]);
    row.height = 42;
    row.eachCell((cell, column) => {
      cell.font = { name: "Arial", size: 10, color: { argb: "FF25313C" } };
      cell.alignment = {
        vertical: "top",
        horizontal: column === 1 || column === 5 ? "center" : "left",
        wrapText: column === 4,
      };
      cell.border = { bottom: { style: "thin", color: { argb: "FFE3E7EB" } } };
    });
  });

  worksheet.columns = [
    { width: 9 },
    { width: 14 },
    { width: 20 },
    { width: 90 },
    { width: 11 },
  ];
  worksheet.autoFilter = { from: "A4", to: `E${Math.max(4, rows.length + 4)}` };
  worksheet.getColumn(1).numFmt = "0";
  worksheet.getColumn(5).numFmt = "0";

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
