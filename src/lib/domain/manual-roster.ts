export interface ManualStudentDraft {
  id: string;
  number: string;
  name: string;
}

export interface ManualStudentDraftIssue {
  number?: string;
  name?: string;
}

export function parseManualStudentNumber(value: string): number | undefined {
  const normalized = value.trim();
  if (!/^[1-9]\d*$/.test(normalized)) return undefined;
  const parsed = Number(normalized);
  return Number.isSafeInteger(parsed) ? parsed : undefined;
}

export function validateManualStudentDrafts(
  drafts: readonly ManualStudentDraft[],
  existingNumbers: readonly number[],
): Map<string, ManualStudentDraftIssue> {
  const existing = new Set(existingNumbers);
  const numberCounts = new Map<number, number>();

  for (const draft of drafts) {
    const number = parseManualStudentNumber(draft.number);
    if (number !== undefined) numberCounts.set(number, (numberCounts.get(number) ?? 0) + 1);
  }

  return new Map(drafts.map((draft) => {
    const issue: ManualStudentDraftIssue = {};
    const number = parseManualStudentNumber(draft.number);
    const name = draft.name.trim();

    if (number === undefined) issue.number = "1 이상의 정수로 입력하세요.";
    else if (existing.has(number)) issue.number = "현재 명렬에서 사용 중인 번호입니다.";
    else if ((numberCounts.get(number) ?? 0) > 1) issue.number = "등록 대기 목록에서 번호가 중복됩니다.";

    if (!name) issue.name = "성명을 입력하세요.";
    else if (name.length > 30) issue.name = "성명은 30자 이하로 입력하세요.";

    return [draft.id, issue];
  }));
}

export function hasManualStudentDraftIssues(
  issues: ReadonlyMap<string, ManualStudentDraftIssue>,
): boolean {
  return Array.from(issues.values()).some((issue) => Boolean(issue.number || issue.name));
}

export function nextAvailableStudentNumber(
  existingNumbers: readonly number[],
  drafts: readonly Pick<ManualStudentDraft, "number">[],
): number {
  const used = new Set(existingNumbers);
  for (const draft of drafts) {
    const number = parseManualStudentNumber(draft.number);
    if (number !== undefined) used.add(number);
  }

  let candidate = 1;
  while (used.has(candidate)) candidate += 1;
  return candidate;
}
