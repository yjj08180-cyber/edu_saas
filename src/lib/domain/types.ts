export const RECORD_CATEGORIES = [
  "생활",
  "과제·평가",
  "상담",
  "학부모",
  "진로",
  "미분류",
] as const;

export const TASK_STATUSES = [
  "할 일",
  "진행 중",
  "학생 대기",
  "보호자 대기",
  "완료",
] as const;

export const TASK_IMPORTANCE = ["높음", "보통", "낮음"] as const;
export const TASK_SCOPES = ["학생", "학급 전체", "부서"] as const;
export const RECORD_SOURCES = ["빠른 기록", "상세 기록", "모바일"] as const;
export const RECORD_REVIEW_STATUSES = [
  "AI 분석 중",
  "확인 필요",
  "확정",
  "미분류",
  "AI 실패",
] as const;

export type RecordCategory = (typeof RECORD_CATEGORIES)[number];
export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskImportance = (typeof TASK_IMPORTANCE)[number];
export type TaskScope = (typeof TASK_SCOPES)[number];
export type RecordSource = (typeof RECORD_SOURCES)[number];
export type RecordReviewStatus = (typeof RECORD_REVIEW_STATUSES)[number];
export type EnrollmentStatus = "active" | "inactive" | "transferred";
export type StudentRecordDraftStatus = "draft" | "confirmed";

export interface WorkspaceSummary {
  id: string;
  activeClassId?: string;
  teacherName: string;
  email: string;
  academicYear: number;
  grade: number;
  className: string;
  demo: boolean;
}

export interface Student {
  id: string;
  enrollmentId: string;
  number: number;
  name: string;
  grade: number;
  className: string;
  tags: string[];
  active: boolean;
}

export interface StudentChecklistItem {
  studentId: string;
  done: boolean;
  completedAt?: string;
}

export interface RecordEntry {
  id: string;
  classId: string;
  studentIds: string[];
  category: RecordCategory;
  rawText: string;
  summary: string;
  occurredAt: string;
  createdAt: string;
  reviewStatus: RecordReviewStatus;
  source: RecordSource;
  tags: string[];
  taskId?: string;
  suggestion?: AiSuggestion;
}

export interface TaskItem {
  id: string;
  classId?: string;
  title: string;
  scope: TaskScope;
  studentIds: string[];
  category: string;
  dueDate?: string;
  status: TaskStatus;
  importance: TaskImportance;
  statusChangedAt: string;
  createdAt: string;
  sourceRecordId?: string;
  checklist?: StudentChecklistItem[];
}

export interface AppData {
  workspace: WorkspaceSummary;
  students: Student[];
  records: RecordEntry[];
  recordsHasMore: boolean;
  reviewRecords: RecordEntry[];
  reviewCount: number;
  tasks: TaskItem[];
  pseudonymMode: boolean;
}

export interface RecordPageCursor {
  createdAt: string;
  id: string;
}

export interface RecordPage {
  records: RecordEntry[];
  hasMore: boolean;
  nextCursor?: RecordPageCursor;
}

export interface ClassSubject {
  id: string;
  name: string;
  semester: 1 | 2;
  displayOrder: number;
  active: boolean;
}

export interface DraftEnrollment extends Omit<Student, "tags" | "active"> {
  status: EnrollmentStatus;
}

export interface StudentRecordDraftBlock {
  id: string;
  text: string;
  origin: "template" | "manual";
  tagName: string;
  evidenceRecordIds: string[];
}

export interface StudentRecordDraft {
  id?: string;
  classSubjectId: string;
  enrollmentId: string;
  observation: string;
  achievementStandard: string;
  teacherRequest: string;
  status: StudentRecordDraftStatus;
  version: number;
  confirmedAt?: string;
  updatedAt?: string;
  blocks: StudentRecordDraftBlock[];
}

export interface StudentRecordWorkspace {
  classId?: string;
  semester: 1 | 2;
  subjects: ClassSubject[];
  enrollments: DraftEnrollment[];
  drafts: StudentRecordDraft[];
  evidenceRecords: RecordEntry[];
}

export interface StudentRecordExportRow {
  number: number;
  name: string;
  subject: string;
  content: string;
  byteCount: number;
}

export interface AiSuggestion {
  recordId?: string;
  studentIds: string[];
  category: RecordCategory;
  summary: string;
  tags: string[];
  task: {
    needed: boolean;
    title: string;
    dueDate?: string;
    importance: TaskImportance;
  };
  confidence: number;
  provider: "openai" | "rules";
}

export interface RecordMutation {
  record: RecordEntry;
  task?: TaskItem;
}

export interface QuickAnalysisResult {
  record: RecordEntry;
  suggestion?: AiSuggestion;
  analysisDiscarded?: boolean;
}

export interface RosterCommitResult {
  imported: number;
  classId: string;
  academicYear: number;
  grade: number;
  className: string;
  students: Student[];
}

export interface RosterRow {
  rowNumber: number;
  academicYear: number;
  grade: number;
  className: string;
  number: number;
  name: string;
  excluded?: boolean;
  conflict?: string;
}

export interface RosterParseResult {
  headerRow: number;
  rows: RosterRow[];
  droppedColumns: string[];
  mapping: Record<string, string>;
}
