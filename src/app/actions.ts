"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { analyzeRecord } from "@/lib/openai/analyze";
import { hasSupabaseConfig } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { addCalendarDays } from "@/lib/domain/date";
import {
  RECORD_CATEGORIES,
  RECORD_SOURCES,
  TASK_IMPORTANCE,
  TASK_SCOPES,
  TASK_STATUSES,
  type AiSuggestion,
  type RosterRow,
  type Student,
} from "@/lib/domain/types";

export interface ActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
  demo?: boolean;
}

const quickSchema = z.object({
  text: z.string().trim().min(1).max(500),
  source: z.enum(RECORD_SOURCES),
  contextStudentId: z.string().optional(),
  students: z.array(z.object({
    id: z.string(), number: z.number().int().positive(), name: z.string(), grade: z.number(),
    className: z.string(), tags: z.array(z.string()), active: z.boolean(),
  })).max(60),
  idempotencyKey: z.string().uuid(),
});

async function workspaceForUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("로그인이 필요합니다.");
  if (!hasSupabaseConfig()) return { user, workspaceId: "demo-workspace" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("workspace_members").select("workspace_id").eq("user_id", user.id).limit(1).single();
  if (error || !data) throw new Error("워크스페이스를 찾을 수 없습니다.");
  return { user, workspaceId: data.workspace_id };
}

export async function startQuickAnalysis(input: z.infer<typeof quickSchema>): Promise<ActionResult<AiSuggestion>> {
  const parsed = quickSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "기록 내용을 확인하세요." };
  let students = parsed.data.students as Student[];
  let recordId = crypto.randomUUID();

  if (hasSupabaseConfig()) {
    try {
      const { workspaceId } = await workspaceForUser();
      const supabase = await createClient();
      const { data, error } = await supabase.from("records").insert({
        workspace_id: workspaceId,
        category: "미분류",
        raw_text: parsed.data.text,
        summary: parsed.data.text,
        review_status: "AI 분석 중",
        source: parsed.data.source,
        idempotency_key: parsed.data.idempotencyKey,
      }).select("id").single();
      if (error) throw error;
      recordId = data.id;
      const { data: enrollmentRows, error: rosterError } = await supabase
        .from("enrollments")
        .select("number, status, students(id, name), classes(grade, name)")
        .eq("workspace_id", workspaceId)
        .eq("status", "active");
      if (rosterError) {
        await supabase.from("records").update({ review_status: "AI 실패" }).eq("id", recordId).eq("workspace_id", workspaceId);
        return { ok: false, error: "명렬을 확인하지 못했습니다. 원문 기록은 미분류 상태로 안전하게 저장되었습니다." };
      }
      students = (enrollmentRows ?? []).map((row) => {
        const student = Array.isArray(row.students) ? row.students[0] : row.students;
        const klass = Array.isArray(row.classes) ? row.classes[0] : row.classes;
        return {
          id: student?.id ?? "",
          number: row.number,
          name: student?.name ?? "학생",
          grade: klass?.grade ?? 0,
          className: klass?.name ?? "",
          tags: [],
          active: row.status === "active",
        } satisfies Student;
      }).filter((student) => Boolean(student.id));
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : "기록 저장에 실패했습니다." };
    }
  }

  try {
    const suggestion = await analyzeRecord(parsed.data.text, students);
    if (parsed.data.contextStudentId && !suggestion.studentIds.length && students.some((student) => student.id === parsed.data.contextStudentId)) {
      suggestion.studentIds = [parsed.data.contextStudentId];
    }
    suggestion.recordId = recordId;

    if (hasSupabaseConfig()) {
      const { workspaceId } = await workspaceForUser();
      const supabase = await createClient();
      await Promise.all([
        supabase.from("records").update({ review_status: "확인 필요" }).eq("id", recordId).eq("workspace_id", workspaceId),
        supabase.from("ai_suggestions").insert({
          workspace_id: workspaceId,
          record_id: recordId,
          suggested_student_ids: suggestion.studentIds,
          suggested_category: suggestion.category,
          suggested_summary: suggestion.summary,
          suggested_tags: suggestion.tags,
          suggested_task: suggestion.task,
          confidence: suggestion.confidence,
          provider: suggestion.provider,
          status: "pending",
        }),
      ]);
    }
    return { ok: true, data: suggestion, demo: !hasSupabaseConfig() };
  } catch {
    if (hasSupabaseConfig()) {
      const { workspaceId } = await workspaceForUser();
      const supabase = await createClient();
      await supabase.from("records").update({ review_status: "AI 실패" }).eq("id", recordId).eq("workspace_id", workspaceId);
    }
    return { ok: false, error: "AI 분석에 실패했습니다. 기록은 미분류 상태로 안전하게 저장되었습니다." };
  }
}

const unclassifiedSchema = z.object({
  text: z.string().trim().min(1).max(500),
  source: z.enum(RECORD_SOURCES),
  contextStudentId: z.string().optional(),
  idempotencyKey: z.string().uuid(),
});

export async function saveUnclassifiedRecord(input: z.infer<typeof unclassifiedSchema>): Promise<ActionResult<{ recordId: string }>> {
  const parsed = unclassifiedSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "기록 내용을 확인하세요." };
  const recordId = crypto.randomUUID();
  if (!hasSupabaseConfig()) return { ok: true, data: { recordId }, demo: true };
  try {
    const { workspaceId } = await workspaceForUser();
    const supabase = await createClient();
    const { error } = await supabase.from("records").insert({
      id: recordId,
      workspace_id: workspaceId,
      category: "미분류",
      raw_text: parsed.data.text,
      summary: parsed.data.text,
      review_status: "미분류",
      source: parsed.data.source,
      idempotency_key: parsed.data.idempotencyKey,
    });
    if (error) throw error;
    if (parsed.data.contextStudentId) {
      const { error: linkError } = await supabase.from("record_students").insert({
        workspace_id: workspaceId,
        record_id: recordId,
        student_id: parsed.data.contextStudentId,
      });
      if (linkError) throw linkError;
    }
    revalidatePath("/today");
    return { ok: true, data: { recordId } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "기록 저장에 실패했습니다." };
  }
}

const confirmSchema = z.object({
  recordId: z.string().uuid(),
  rawText: z.string().min(1).max(500),
  summary: z.string().min(1).max(180),
  studentIds: z.array(z.string()).min(1).max(10),
  category: z.enum(RECORD_CATEGORIES),
  tags: z.array(z.string().max(24)).max(6),
  task: z.object({
    needed: z.boolean(), title: z.string().max(80), dueDate: z.string().optional(), importance: z.enum(TASK_IMPORTANCE),
  }),
});

export async function confirmSuggestion(input: z.infer<typeof confirmSchema>): Promise<ActionResult> {
  const parsed = confirmSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "학생과 제안 내용을 확인하세요." };
  if (!hasSupabaseConfig()) return { ok: true, demo: true };
  try {
    const { workspaceId } = await workspaceForUser();
    const supabase = await createClient();
    const { error } = await supabase.rpc("confirm_record_suggestion", {
      p_workspace_id: workspaceId,
      p_record_id: parsed.data.recordId,
      p_summary: parsed.data.summary,
      p_category: parsed.data.category,
      p_student_ids: parsed.data.studentIds,
      p_tags: parsed.data.tags,
      p_task: parsed.data.task,
    });
    if (error) throw error;
    revalidatePath("/today");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "확정 저장에 실패했습니다." };
  }
}

const detailedSchema = z.object({
  studentIds: z.array(z.string()).min(1).max(30),
  category: z.enum(RECORD_CATEGORIES),
  text: z.string().trim().min(1).max(500),
  occurredAt: z.string(),
  tags: z.array(z.string()).max(6),
  task: z.object({
    needed: z.boolean(), title: z.string().max(80), dueDate: z.string().optional(), importance: z.enum(TASK_IMPORTANCE),
  }),
  idempotencyKey: z.string().uuid(),
});

export async function saveDetailedRecord(input: z.infer<typeof detailedSchema>): Promise<ActionResult<{ recordId: string }>> {
  const parsed = detailedSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "필수 기록 항목을 확인하세요." };
  const recordId = crypto.randomUUID();
  if (!hasSupabaseConfig()) return { ok: true, data: { recordId }, demo: true };
  try {
    const { workspaceId } = await workspaceForUser();
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("save_detailed_record", {
      p_workspace_id: workspaceId,
      p_record_id: recordId,
      p_student_ids: parsed.data.studentIds,
      p_category: parsed.data.category,
      p_text: parsed.data.text,
      p_occurred_at: parsed.data.occurredAt,
      p_tags: parsed.data.tags,
      p_task: parsed.data.task,
      p_idempotency_key: parsed.data.idempotencyKey,
    });
    if (error) throw error;
    revalidatePath("/today");
    return { ok: true, data: { recordId: String(data ?? recordId) } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "상세 기록 저장에 실패했습니다." };
  }
}

const taskSchema = z.object({
  title: z.string().trim().min(1).max(80),
  scope: z.enum(TASK_SCOPES),
  studentIds: z.array(z.string()).max(60),
  category: z.string().min(1).max(30),
  dueDate: z.string().optional(),
  status: z.enum(TASK_STATUSES),
  importance: z.enum(TASK_IMPORTANCE),
  idempotencyKey: z.string().uuid(),
});

export async function createTask(input: z.infer<typeof taskSchema>): Promise<ActionResult<{ taskId: string }>> {
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "업무 필수 항목을 확인하세요." };
  const taskId = crypto.randomUUID();
  if (!hasSupabaseConfig()) return { ok: true, data: { taskId }, demo: true };
  try {
    const { workspaceId } = await workspaceForUser();
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("create_task_with_targets", {
      p_workspace_id: workspaceId,
      p_task_id: taskId,
      p_title: parsed.data.title,
      p_scope: parsed.data.scope,
      p_student_ids: parsed.data.studentIds,
      p_category: parsed.data.category,
      p_due_date: parsed.data.dueDate ?? null,
      p_status: parsed.data.status,
      p_importance: parsed.data.importance,
      p_idempotency_key: parsed.data.idempotencyKey,
    });
    if (error) throw error;
    revalidatePath("/tasks");
    return { ok: true, data: { taskId: String(data ?? taskId) } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "업무 생성에 실패했습니다." };
  }
}

export async function transitionTask(taskId: string, status: string): Promise<ActionResult> {
  const parsed = z.object({ taskId: z.string(), status: z.enum(TASK_STATUSES) }).safeParse({ taskId, status });
  if (!parsed.success) return { ok: false, error: "올바르지 않은 상태입니다." };
  if (!hasSupabaseConfig()) return { ok: true, demo: true };
  try {
    const { workspaceId } = await workspaceForUser();
    const supabase = await createClient();
    const { error } = await supabase.from("tasks").update({ status: parsed.data.status, status_changed_at: new Date().toISOString(), completed_at: parsed.data.status === "완료" ? new Date().toISOString() : null }).eq("id", parsed.data.taskId).eq("workspace_id", workspaceId);
    if (error) throw error;
    revalidatePath("/tasks");
    revalidatePath("/today");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "상태 변경에 실패했습니다." };
  }
}

export async function postponeTask(taskId: string): Promise<ActionResult<{ dueDate: string }>> {
  if (!hasSupabaseConfig()) return { ok: true, data: { dueDate: "" }, demo: true };
  const parsed = z.string().uuid().safeParse(taskId);
  if (!parsed.success) return { ok: false, error: "올바르지 않은 업무입니다." };
  try {
    const { workspaceId } = await workspaceForUser();
    const supabase = await createClient();
    const { data: task, error: readError } = await supabase
      .from("tasks")
      .select("due_date")
      .eq("id", parsed.data)
      .eq("workspace_id", workspaceId)
      .single();
    if (readError || !task?.due_date) throw readError ?? new Error("마감일이 없는 업무입니다.");
    const nextDate = addCalendarDays(task.due_date, 1);
    const { error } = await supabase
      .from("tasks")
      .update({ due_date: nextDate })
      .eq("id", parsed.data)
      .eq("workspace_id", workspaceId);
    if (error) throw error;
    revalidatePath("/tasks");
    revalidatePath("/today");
    return { ok: true, data: { dueDate: nextDate } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "업무 연기에 실패했습니다." };
  }
}

export async function setTaskCheckItem(taskId: string, studentId: string, done: boolean): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return { ok: true, demo: true };
  const parsed = z.object({
    taskId: z.string().uuid(),
    studentId: z.string().uuid(),
    done: z.boolean(),
  }).safeParse({ taskId, studentId, done });
  if (!parsed.success) return { ok: false, error: "올바르지 않은 체크 항목입니다." };
  try {
    const { workspaceId } = await workspaceForUser();
    const supabase = await createClient();
    const { error } = await supabase
      .from("task_check_items")
      .update({ done: parsed.data.done, completed_at: parsed.data.done ? new Date().toISOString() : null })
      .eq("task_id", parsed.data.taskId)
      .eq("student_id", parsed.data.studentId)
      .eq("workspace_id", workspaceId);
    if (error) throw error;
    revalidatePath("/tasks");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "체크 항목 저장에 실패했습니다." };
  }
}

const rosterSchema = z.object({
  rows: z.array(z.object({
    rowNumber: z.number().int().positive(), academicYear: z.number().int(), grade: z.number().int().min(1).max(6),
    className: z.string().min(1).max(20), number: z.number().int().positive(), name: z.string().min(1).max(30),
    excluded: z.boolean().optional(), conflict: z.string().optional(),
  })).min(1).max(60),
  idempotencyKey: z.string().uuid(),
});

export async function commitRoster(input: { rows: RosterRow[]; idempotencyKey: string }): Promise<ActionResult<{ imported: number }>> {
  const parsed = rosterSchema.safeParse(input);
  if (!parsed.success || parsed.data.rows.some((row) => !row.excluded && row.conflict)) {
    return { ok: false, error: "해결되지 않은 충돌이 있습니다." };
  }
  const activeRows = parsed.data.rows.filter((row) => !row.excluded);
  if (!hasSupabaseConfig()) return { ok: true, data: { imported: activeRows.length }, demo: true };
  try {
    const { workspaceId } = await workspaceForUser();
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("commit_roster", {
      p_workspace_id: workspaceId,
      p_rows: activeRows,
      p_idempotency_key: parsed.data.idempotencyKey,
    });
    if (error) throw error;
    revalidatePath("/students");
    return { ok: true, data: { imported: Number(data ?? activeRows.length) } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "명렬 등록에 실패했습니다." };
  }
}

export async function setPseudonymMode(enabled: boolean): Promise<ActionResult> {
  if (!hasSupabaseConfig()) return { ok: true, demo: true };
  try {
    const { workspaceId } = await workspaceForUser();
    const supabase = await createClient();
    const { error } = await supabase.from("workspaces").update({ pseudonym_mode: enabled }).eq("id", workspaceId);
    if (error) throw error;
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "설정 저장에 실패했습니다." };
  }
}
