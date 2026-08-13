"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { nowSeoulIso } from "@/lib/domain/date";
import {
  recordMutationPayloadSchema,
  recordPayloadSchema,
  rosterCommitPayloadSchema,
  studentPayloadSchema,
  taskPayloadSchema,
} from "@/lib/domain/payloads";
import { analyzeRecord } from "@/lib/openai/analyze";
import { hasSupabaseConfig } from "@/lib/env";
import { createDemoStudents } from "@/lib/mock-data";
import { createClient } from "@/lib/supabase/server";
import {
  RECORD_CATEGORIES,
  RECORD_SOURCES,
  TASK_IMPORTANCE,
  TASK_SCOPES,
  TASK_STATUSES,
  type AiSuggestion,
  type QuickAnalysisResult,
  type RecordEntry,
  type RecordMutation,
  type RosterCommitResult,
  type RosterRow,
  type Student,
  type TaskItem,
} from "@/lib/domain/types";

export interface ActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
  demo?: boolean;
}

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const quickSchema = z.object({
  text: z.string().trim().min(1).max(500),
  source: z.enum(RECORD_SOURCES),
  contextStudentId: z.string().optional(),
  idempotencyKey: z.string().uuid(),
});

const unclassifiedSchema = z.object({
  text: z.string().trim().min(1).max(500),
  source: z.enum(RECORD_SOURCES),
  contextStudentId: z.string().optional(),
  idempotencyKey: z.string().uuid(),
});

const confirmSchema = z.object({
  recordId: z.string().min(1),
  rawText: z.string().min(1).max(500),
  summary: z.string().min(1).max(180),
  studentIds: z.array(z.string()).min(1).max(10),
  category: z.enum(RECORD_CATEGORIES),
  tags: z.array(z.string().max(24)).max(6),
  task: z.object({
    needed: z.boolean(),
    title: z.string().max(80),
    dueDate: dateSchema.optional(),
    importance: z.enum(TASK_IMPORTANCE),
  }),
});

const detailedSchema = z.object({
  studentIds: z.array(z.string()).min(1).max(30),
  category: z.enum(RECORD_CATEGORIES),
  text: z.string().trim().min(1).max(500),
  occurredAt: z.string().datetime({ offset: true }),
  tags: z.array(z.string().max(24)).max(6),
  task: z.object({
    needed: z.boolean(),
    title: z.string().max(80),
    dueDate: dateSchema.optional(),
    importance: z.enum(TASK_IMPORTANCE),
  }),
  idempotencyKey: z.string().uuid(),
});

const taskSchema = z.object({
  title: z.string().trim().min(1).max(80),
  scope: z.enum(TASK_SCOPES),
  studentIds: z.array(z.string()).max(60),
  classStudentIds: z.array(z.string()).max(60).optional(),
  category: z.string().min(1).max(30),
  dueDate: dateSchema.optional(),
  status: z.enum(TASK_STATUSES),
  importance: z.enum(TASK_IMPORTANCE),
  idempotencyKey: z.string().uuid(),
});

const rosterSchema = z.object({
  rows: z.array(z.object({
    rowNumber: z.number().int().positive(),
    academicYear: z.number().int().min(2020).max(2100),
    grade: z.number().int().min(1).max(6),
    className: z.string().trim().min(1).max(20),
    number: z.number().int().positive(),
    name: z.string().trim().min(1).max(30),
    excluded: z.boolean().optional(),
    conflict: z.string().optional(),
  })).min(1).max(60),
  idempotencyKey: z.string().uuid(),
});

class UserFacingError extends Error {}

async function workspaceForUser(requireActiveClass = false) {
  const user = await getCurrentUser();
  if (!user) throw new UserFacingError("로그인이 필요합니다.");
  if (!hasSupabaseConfig()) {
    if (user.demo) {
      return { user, workspaceId: "demo-workspace", classId: "demo-class", supabase: null };
    }
    throw new UserFacingError("서버 데이터베이스 설정을 확인하세요.");
  }

  const supabase = await createClient();
  const { data: membership, error: membershipError } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();
  if (membershipError || !membership) {
    throw new UserFacingError("워크스페이스를 찾을 수 없습니다.");
  }

  const { data: preferences, error: preferencesError } = await supabase
    .from("workspace_preferences")
    .select("active_class_id")
    .eq("workspace_id", membership.workspace_id)
    .maybeSingle();
  if (preferencesError) throw new UserFacingError("워크스페이스 설정을 확인하지 못했습니다.");
  if (requireActiveClass && !preferences?.active_class_id) {
    throw new UserFacingError("먼저 설정에서 담임반 명렬을 등록하세요.");
  }

  return {
    user,
    workspaceId: membership.workspace_id,
    classId: preferences?.active_class_id ?? null,
    supabase,
  };
}

function mutationTask(input: {
  title: string;
  dueDate?: string;
  importance: TaskItem["importance"];
}, record: RecordEntry): TaskItem {
  const now = nowSeoulIso();
  return {
    id: crypto.randomUUID(),
    classId: record.classId,
    title: input.title || "후속 확인",
    scope: "학생",
    studentIds: record.studentIds,
    category: record.category,
    dueDate: input.dueDate,
    status: "할 일",
    importance: input.importance,
    statusChangedAt: now,
    createdAt: now,
    sourceRecordId: record.id,
    checklist: [],
  };
}

/**
 * 여기에는 `revalidatePath`가 없다 — 의도적이다.
 *
 * 모든 mutation은 방금 쓴 행을 payload로 되돌려 주고, 클라이언트는
 * `upsertRecord` / `upsertTask` / `applyRecordMutation` / `mergeRoster`로 그 값을
 * 그대로 반영한다. `AppDataProvider`는 `useState(initialData)`라서 레이아웃이 다시
 * 렌더돼도 새 `initialData`를 받지 않는다.
 *
 * 따라서 `revalidatePath("/", "layout")`는 mutation마다 `load_app_data`(학생·기록·
 * 업무 전체와 레코드당 상관 서브쿼리 4개)를 다시 실행시킨 뒤 그 결과를 통째로
 * 버리는 일만 했다. 체크박스 하나에 학기치 기록 전체를 왕복시키는 비용이라
 * 학기 말 부하에서 가장 먼저 문제가 된다.
 *
 * 낙관적 반영과 서버 재조회 중 하나만 골라야 하며, 이 코드베이스는 전자를 이미
 * 정확하게 구현해 두었다. 전체 새로고침은 레이아웃이 `force-dynamic`이라
 * 그때마다 최신 데이터를 받는다.
 */
function errorMessage(error: unknown, fallback: string) {
  return error instanceof UserFacingError ? error.message : fallback;
}

function databaseErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object" || !("code" in error)) return undefined;
  return typeof error.code === "string" ? error.code : undefined;
}

export async function startQuickAnalysis(
  input: z.infer<typeof quickSchema>,
): Promise<ActionResult<QuickAnalysisResult>> {
  const parsed = quickSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "기록 내용을 확인하세요." };

  let context: Awaited<ReturnType<typeof workspaceForUser>>;
  try {
    context = await workspaceForUser(true);
  } catch (error) {
    return { ok: false, error: errorMessage(error, "기록 저장에 실패했습니다.") };
  }

  const now = nowSeoulIso();
  const recordId = crypto.randomUUID();
  let students: Student[] = [];
  let savedRecord: RecordEntry = {
    id: recordId,
    classId: context.classId!,
    studentIds: [],
    category: "미분류",
    rawText: parsed.data.text,
    summary: parsed.data.text,
    occurredAt: now,
    createdAt: now,
    reviewStatus: "AI 분석 중",
    source: parsed.data.source,
    tags: [],
  };

  if (context.supabase) {
    let recordPersisted = false;
    try {
      const { data, error } = await context.supabase.rpc("begin_quick_record", {
        p_workspace_id: context.workspaceId,
        p_class_id: context.classId!,
        p_record_id: recordId,
        p_text: parsed.data.text,
        p_source: parsed.data.source,
        p_idempotency_key: parsed.data.idempotencyKey,
      });
      if (error) throw error;
      savedRecord = recordPayloadSchema.parse(data);
      recordPersisted = true;

      const { data: studentPayload, error: loadError } = await context.supabase.rpc("load_active_students", {
        p_workspace_id: context.workspaceId,
        p_class_id: context.classId!,
      });
      if (loadError) throw loadError;
      students = z.array(studentPayloadSchema).parse(studentPayload);
    } catch {
      if (!recordPersisted) {
        return { ok: false, error: "원문 기록을 저장하지 못했습니다. 잠시 후 다시 시도하세요." };
      }
      const { data: failedData, error: failError } = await context.supabase.rpc("fail_record_analysis", {
        p_workspace_id: context.workspaceId,
        p_record_id: savedRecord.id,
      });
      let failedRecord = savedRecord;
      if (!failError && failedData) {
        const parsedFailedRecord = recordPayloadSchema.safeParse(failedData);
        if (parsedFailedRecord.success) failedRecord = parsedFailedRecord.data;
      }
      return {
        ok: false,
        data: { record: failedRecord },
        error: failError
          ? "명렬을 확인하지 못했습니다. 원문은 저장됐지만 상태 갱신을 확인하지 못했습니다."
          : "명렬을 확인하지 못했습니다. 원문 기록은 안전하게 저장되었습니다.",
      };
    }
  } else {
    students = createDemoStudents();
  }

  try {
    const suggestion = await analyzeRecord(parsed.data.text, students);
    if (
      parsed.data.contextStudentId
      && !suggestion.studentIds.length
      && students.some((student) => student.id === parsed.data.contextStudentId)
    ) {
      suggestion.studentIds = [parsed.data.contextStudentId];
    }
    suggestion.recordId = savedRecord.id;

    if (!context.supabase) {
      const record: RecordEntry = {
        ...savedRecord,
        reviewStatus: "확인 필요",
        suggestion,
      };
      return { ok: true, data: { record, suggestion }, demo: true };
    }

    const { data, error } = await context.supabase.rpc("complete_record_analysis", {
      p_workspace_id: context.workspaceId,
      p_record_id: savedRecord.id,
      p_suggestion: {
        studentIds: suggestion.studentIds,
        category: suggestion.category,
        summary: suggestion.summary,
        tags: suggestion.tags,
        task: {
          ...suggestion.task,
          dueDate: suggestion.task.dueDate ?? null,
        },
        confidence: suggestion.confidence,
        provider: suggestion.provider,
      },
    });
    if (error) throw error;
    const record = recordPayloadSchema.parse(data);
    const canonicalSuggestion = record.reviewStatus === "확인 필요"
      ? record.suggestion ?? suggestion
      : undefined;
    return {
      ok: true,
      data: {
        record,
        suggestion: canonicalSuggestion,
        analysisDiscarded: !canonicalSuggestion,
      },
    };
  } catch {
    if (!context.supabase) {
      return {
        ok: false,
        data: { record: { ...savedRecord, reviewStatus: "AI 실패" } },
        error: "AI 분석에 실패했습니다. 기록은 안전하게 저장되었습니다.",
        demo: true,
      };
    }
    const { data, error: failError } = await context.supabase.rpc("fail_record_analysis", {
      p_workspace_id: context.workspaceId,
      p_record_id: savedRecord.id,
    });
    if (failError) {
      return {
        ok: false,
        data: { record: savedRecord },
        error: "AI 분석에 실패했고 저장 상태를 확인하지 못했습니다. 원문 기록은 보존돼 있습니다.",
      };
    }
    const failedRecord = data ? recordPayloadSchema.safeParse(data) : null;
    return {
      ok: false,
      data: { record: failedRecord?.success ? failedRecord.data : savedRecord },
      error: "AI 분석에 실패했습니다. 기록은 안전하게 저장되었습니다.",
    };
  }
}

export async function saveUnclassifiedRecord(
  input: z.infer<typeof unclassifiedSchema>,
): Promise<ActionResult<RecordEntry>> {
  const parsed = unclassifiedSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "기록 내용을 확인하세요." };
  try {
    const context = await workspaceForUser(true);
    const recordId = crypto.randomUUID();
    if (!context.supabase) {
      const now = nowSeoulIso();
      return {
        ok: true,
        demo: true,
        data: {
          id: recordId,
          classId: context.classId!,
          studentIds: parsed.data.contextStudentId ? [parsed.data.contextStudentId] : [],
          category: "미분류",
          rawText: parsed.data.text,
          summary: parsed.data.text,
          occurredAt: now,
          createdAt: now,
          reviewStatus: "미분류",
          source: parsed.data.source,
          tags: [],
        },
      };
    }
    const contextStudentId = parsed.data.contextStudentId
      ? z.string().uuid().parse(parsed.data.contextStudentId)
      : null;
    const { data, error } = await context.supabase.rpc("save_unclassified_record", {
      p_workspace_id: context.workspaceId,
      p_class_id: context.classId!,
      p_record_id: recordId,
      p_context_student_id: contextStudentId as unknown as string,
      p_text: parsed.data.text,
      p_source: parsed.data.source,
      p_idempotency_key: parsed.data.idempotencyKey,
    });
    if (error) throw error;
    return { ok: true, data: recordPayloadSchema.parse(data) };
  } catch (error) {
    return { ok: false, error: errorMessage(error, "기록 저장에 실패했습니다.") };
  }
}

export async function confirmSuggestion(
  input: z.infer<typeof confirmSchema>,
): Promise<ActionResult<RecordMutation>> {
  const parsed = confirmSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "학생과 제안 내용을 확인하세요." };
  try {
    const context = await workspaceForUser(true);
    if (!context.supabase) {
      const now = nowSeoulIso();
      const suggestion: AiSuggestion = {
        recordId: parsed.data.recordId,
        studentIds: parsed.data.studentIds,
        category: parsed.data.category,
        summary: parsed.data.summary,
        tags: parsed.data.tags,
        task: parsed.data.task,
        confidence: 0,
        provider: "rules",
      };
      const record: RecordEntry = {
        id: parsed.data.recordId,
        classId: context.classId!,
        studentIds: parsed.data.studentIds,
        category: parsed.data.category,
        rawText: parsed.data.rawText,
        summary: parsed.data.summary,
        occurredAt: now,
        createdAt: now,
        reviewStatus: "확정",
        source: "빠른 기록",
        tags: parsed.data.tags,
        suggestion,
      };
      const task = parsed.data.task.needed ? mutationTask(parsed.data.task, record) : undefined;
      if (task) record.taskId = task.id;
      return { ok: true, data: { record, task }, demo: true };
    }
    const { data, error } = await context.supabase.rpc("confirm_record_suggestion", {
      p_workspace_id: context.workspaceId,
      p_record_id: z.string().uuid().parse(parsed.data.recordId),
      p_summary: parsed.data.summary,
      p_category: parsed.data.category,
      p_student_ids: z.array(z.string().uuid()).parse(parsed.data.studentIds),
      p_tags: parsed.data.tags,
      p_task: {
        ...parsed.data.task,
        dueDate: parsed.data.task.dueDate ?? null,
      },
    });
    if (error) throw error;
    return { ok: true, data: recordMutationPayloadSchema.parse(data) };
  } catch (error) {
    return { ok: false, error: errorMessage(error, "확정 저장에 실패했습니다.") };
  }
}

export async function saveDetailedRecord(
  input: z.infer<typeof detailedSchema>,
): Promise<ActionResult<RecordMutation>> {
  const parsed = detailedSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "필수 기록 항목을 확인하세요." };
  try {
    const context = await workspaceForUser(true);
    const recordId = crypto.randomUUID();
    if (!context.supabase) {
      const now = nowSeoulIso();
      const record: RecordEntry = {
        id: recordId,
        classId: context.classId!,
        studentIds: parsed.data.studentIds,
        category: parsed.data.category,
        rawText: parsed.data.text,
        summary: parsed.data.text,
        occurredAt: parsed.data.occurredAt,
        createdAt: now,
        reviewStatus: "확정",
        source: "상세 기록",
        tags: parsed.data.tags,
      };
      const task = parsed.data.task.needed ? mutationTask(parsed.data.task, record) : undefined;
      if (task) record.taskId = task.id;
      return { ok: true, data: { record, task }, demo: true };
    }
    const { data, error } = await context.supabase.rpc("save_detailed_record", {
      p_workspace_id: context.workspaceId,
      p_class_id: context.classId!,
      p_record_id: recordId,
      p_student_ids: z.array(z.string().uuid()).parse(parsed.data.studentIds),
      p_category: parsed.data.category,
      p_text: parsed.data.text,
      p_occurred_at: parsed.data.occurredAt,
      p_tags: parsed.data.tags,
      p_task: {
        ...parsed.data.task,
        dueDate: parsed.data.task.dueDate ?? null,
      },
      p_idempotency_key: parsed.data.idempotencyKey,
    });
    if (error) throw error;
    return { ok: true, data: recordMutationPayloadSchema.parse(data) };
  } catch (error) {
    return { ok: false, error: errorMessage(error, "상세 기록 저장에 실패했습니다.") };
  }
}

export async function createTask(
  input: z.infer<typeof taskSchema>,
): Promise<ActionResult<TaskItem>> {
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success || (parsed.data.scope === "학생" && !parsed.data.studentIds.length)) {
    return { ok: false, error: "업무 필수 항목을 확인하세요." };
  }
  try {
    const context = await workspaceForUser(parsed.data.scope !== "부서");
    const taskId = crypto.randomUUID();
    if (!context.supabase) {
      const now = nowSeoulIso();
      return {
        ok: true,
        demo: true,
        data: {
          id: taskId,
          classId: parsed.data.scope === "부서" ? undefined : context.classId!,
          title: parsed.data.title,
          scope: parsed.data.scope,
          studentIds: parsed.data.scope === "학생" ? parsed.data.studentIds : [],
          category: parsed.data.category,
          dueDate: parsed.data.dueDate,
          status: parsed.data.status,
          importance: parsed.data.importance,
          statusChangedAt: now,
          createdAt: now,
          checklist: parsed.data.scope === "학급 전체"
            ? (parsed.data.classStudentIds ?? []).map((studentId) => ({ studentId, done: false }))
            : [],
        },
      };
    }
    const { data, error } = await context.supabase.rpc("create_task_with_targets", {
      p_workspace_id: context.workspaceId,
      p_class_id: (parsed.data.scope === "부서" ? null : context.classId) as unknown as string,
      p_task_id: taskId,
      p_title: parsed.data.title,
      p_scope: parsed.data.scope,
      p_student_ids: parsed.data.scope === "학생"
        ? z.array(z.string().uuid()).parse(parsed.data.studentIds)
        : [],
      p_category: parsed.data.category,
      p_due_date: (parsed.data.dueDate ?? null) as unknown as string,
      p_status: parsed.data.status,
      p_importance: parsed.data.importance,
      p_idempotency_key: parsed.data.idempotencyKey,
    });
    if (error) throw error;
    return { ok: true, data: taskPayloadSchema.parse(data) };
  } catch (error) {
    return { ok: false, error: errorMessage(error, "업무 생성에 실패했습니다.") };
  }
}

export async function transitionTask(taskId: string, status: string): Promise<ActionResult<TaskItem>> {
  const parsed = z.object({ taskId: z.string(), status: z.enum(TASK_STATUSES) }).safeParse({ taskId, status });
  if (!parsed.success) return { ok: false, error: "올바르지 않은 상태입니다." };
  try {
    const context = await workspaceForUser();
    if (!context.supabase) return { ok: true, demo: true };
    const { data, error } = await context.supabase.rpc("transition_task", {
      p_workspace_id: context.workspaceId,
      p_task_id: z.string().uuid().parse(parsed.data.taskId),
      p_status: parsed.data.status,
    });
    if (error) throw error;
    return { ok: true, data: taskPayloadSchema.parse(data) };
  } catch (error) {
    return { ok: false, error: errorMessage(error, "상태 변경에 실패했습니다.") };
  }
}

export async function postponeTask(taskId: string): Promise<ActionResult<TaskItem>> {
  const parsed = z.string().min(1).safeParse(taskId);
  if (!parsed.success) return { ok: false, error: "올바르지 않은 업무입니다." };
  try {
    const context = await workspaceForUser();
    if (!context.supabase) return { ok: true, demo: true };
    const { data, error } = await context.supabase.rpc("postpone_task", {
      p_workspace_id: context.workspaceId,
      p_task_id: z.string().uuid().parse(parsed.data),
    });
    if (error) throw error;
    return { ok: true, data: taskPayloadSchema.parse(data) };
  } catch (error) {
    return { ok: false, error: errorMessage(error, "업무 연기에 실패했습니다.") };
  }
}

export async function setTaskCheckItem(
  taskId: string,
  studentId: string,
  done: boolean,
): Promise<ActionResult<TaskItem>> {
  const parsed = z.object({
    taskId: z.string(),
    studentId: z.string(),
    done: z.boolean(),
  }).safeParse({ taskId, studentId, done });
  if (!parsed.success) return { ok: false, error: "올바르지 않은 체크 항목입니다." };
  try {
    const context = await workspaceForUser();
    if (!context.supabase) return { ok: true, demo: true };
    const { data, error } = await context.supabase.rpc("set_task_check_item", {
      p_workspace_id: context.workspaceId,
      p_task_id: z.string().uuid().parse(parsed.data.taskId),
      p_student_id: z.string().uuid().parse(parsed.data.studentId),
      p_done: parsed.data.done,
    });
    if (error) throw error;
    return { ok: true, data: taskPayloadSchema.parse(data) };
  } catch (error) {
    return { ok: false, error: errorMessage(error, "체크 항목 저장에 실패했습니다.") };
  }
}

export async function commitRoster(
  input: { rows: RosterRow[]; idempotencyKey: string },
): Promise<ActionResult<RosterCommitResult>> {
  const parsed = rosterSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "학급 정보와 학생 정보를 확인하세요." };
  }
  if (parsed.data.rows.some((row) => !row.excluded && row.conflict)) {
    return { ok: false, error: "해결되지 않은 충돌이 있습니다." };
  }
  const activeRows = parsed.data.rows.filter((row) => !row.excluded);
  if (!activeRows.length) return { ok: false, error: "등록할 학생이 없습니다." };
  if (new Set(activeRows.map((row) => row.number)).size !== activeRows.length) {
    return { ok: false, error: "등록 목록에 중복된 번호가 있습니다." };
  }
  const first = activeRows[0];
  if (activeRows.some((row) => (
    row.academicYear !== first.academicYear
    || row.grade !== first.grade
    || row.className !== first.className
  ))) {
    return { ok: false, error: "한 번의 명렬 등록에는 한 학년도·한 학급만 포함할 수 있습니다." };
  }

  try {
    const context = await workspaceForUser();
    if (!context.supabase) {
      const students: Student[] = activeRows.map((row) => ({
        id: crypto.randomUUID(),
        enrollmentId: crypto.randomUUID(),
        number: row.number,
        name: row.name,
        grade: row.grade,
        className: row.className,
        tags: [],
        active: true,
      }));
      return {
        ok: true,
        demo: true,
        data: {
          imported: students.length,
          classId: context.classId!,
          academicYear: first.academicYear,
          grade: first.grade,
          className: first.className,
          students,
        },
      };
    }
    const { data, error } = await context.supabase.rpc("commit_roster", {
      p_workspace_id: context.workspaceId,
      p_rows: activeRows.map((row) => ({
        academicYear: row.academicYear,
        grade: row.grade,
        className: row.className,
        number: row.number,
        name: row.name,
      })),
      p_idempotency_key: parsed.data.idempotencyKey,
    });
    if (error) throw error;
    const payload = rosterCommitPayloadSchema.parse(data);
    return {
      ok: true,
      data: {
        ...payload,
        academicYear: first.academicYear,
        grade: first.grade,
        className: first.className,
      },
    };
  } catch (error) {
    if (databaseErrorCode(error) === "23505") {
      return { ok: false, error: "이미 등록된 번호가 포함되어 있습니다. 목록을 확인하세요." };
    }
    return { ok: false, error: errorMessage(error, "명렬 등록에 실패했습니다.") };
  }
}

/**
 * 세션 종료.
 *
 * 교무실 공용 PC를 전제한 제품이므로 자리를 뜨기 전에 세션을 끊을 수단이 있어야
 * 한다. 성공을 알리기만 하고 리다이렉트는 호출부가 전체 페이지 이동으로 처리한다
 * — 소프트 내비게이션은 `AppDataProvider`가 메모리에 들고 있는 학생 명렬과 기록을
 * 그대로 남기기 때문이다.
 *
 * 데모 모드에는 끊을 세션이 없다. 성공으로 두고 로그인 화면으로 보낸다.
 */
export async function signOut(): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return { ok: true, demo: true };
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return { ok: true };
  } catch (error) {
    return { ok: false, error: errorMessage(error, "로그아웃에 실패했습니다.") };
  }
}

export async function setPseudonymMode(enabled: boolean): Promise<ActionResult<boolean>> {
  try {
    const context = await workspaceForUser();
    if (!context.supabase) return { ok: true, data: enabled, demo: true };
    const { data, error } = await context.supabase.rpc("set_pseudonym_mode", {
      p_workspace_id: context.workspaceId,
      p_enabled: enabled,
    });
    if (error) throw error;
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: errorMessage(error, "설정 저장에 실패했습니다.") };
  }
}
