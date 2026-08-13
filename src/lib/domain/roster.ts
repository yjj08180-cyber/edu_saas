import { sanitizeSpreadsheetCell } from "@/lib/domain/privacy";
import type { RosterParseResult, RosterRow } from "@/lib/domain/types";

const REQUIRED_HEADERS = {
  grade: ["학년"],
  className: ["반", "학급"],
  number: ["번호", "출석번호"],
  name: ["성명", "이름", "학생명"],
};

const SENSITIVE_HEADERS = [
  "주민등록번호", "주민번호", "연락처", "전화번호", "주소", "보호자", "성별", "생년월일", "건강", "가정환경",
];

function normalizeHeader(value: unknown): string {
  return String(value ?? "").replace(/\s+/g, "").trim();
}

function findHeaderIndex(headers: string[], candidates: string[]): number {
  return headers.findIndex((header) => candidates.includes(header));
}

export function parseRosterMatrix(matrix: unknown[][], academicYear: number): RosterParseResult {
  const scanLimit = Math.min(5, matrix.length);
  let headerIndex = -1;
  let indexes = { grade: -1, className: -1, number: -1, name: -1 };

  for (let index = 0; index < scanLimit; index += 1) {
    const headers = (matrix[index] ?? []).map(normalizeHeader);
    const candidateIndexes = {
      grade: findHeaderIndex(headers, REQUIRED_HEADERS.grade),
      className: findHeaderIndex(headers, REQUIRED_HEADERS.className),
      number: findHeaderIndex(headers, REQUIRED_HEADERS.number),
      name: findHeaderIndex(headers, REQUIRED_HEADERS.name),
    };
    if (Object.values(candidateIndexes).every((value) => value >= 0)) {
      headerIndex = index;
      indexes = candidateIndexes;
      break;
    }
  }

  if (headerIndex < 0) {
    throw new Error("1~5행에서 학년·반·번호·성명 헤더를 찾지 못했습니다.");
  }

  const headers = (matrix[headerIndex] ?? []).map(normalizeHeader);
  const droppedColumns = headers.filter((header) =>
    SENSITIVE_HEADERS.some((sensitive) => header.includes(sensitive)),
  );
  const rows: RosterRow[] = [];

  matrix.slice(headerIndex + 1).forEach((row, offset) => {
    const grade = Number(row[indexes.grade]);
    const className = sanitizeSpreadsheetCell(row[indexes.className]);
    const number = Number(row[indexes.number]);
    const name = sanitizeSpreadsheetCell(row[indexes.name]);
    if (!grade && !className && !number && !name) return;
    const conflict = !Number.isInteger(grade) || !Number.isInteger(number) || !className || !name
      ? "필수 값 형식을 확인하세요"
      : undefined;
    rows.push({
      rowNumber: headerIndex + offset + 2,
      academicYear,
      grade,
      className,
      number,
      name,
      conflict,
    });
  });

  const seen = new Map<string, number>();
  rows.forEach((row) => {
    const key = `${row.academicYear}:${row.grade}:${row.className}:${row.number}`;
    if (seen.has(key)) row.conflict = `${seen.get(key)}행과 번호가 중복됩니다`;
    else seen.set(key, row.rowNumber);
  });

  return {
    headerRow: headerIndex + 1,
    rows,
    droppedColumns,
    mapping: {
      [headers[indexes.grade]]: "학년",
      [headers[indexes.className]]: "반",
      [headers[indexes.number]]: "번호",
      [headers[indexes.name]]: "성명",
    },
  };
}

export function parseCsv(text: string): unknown[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (char === '"' && quoted && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  row.push(cell);
  if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}
