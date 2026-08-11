import { getCurrentUser } from "@/lib/auth";
import { createDemoData } from "@/lib/mock-data";
import { hasSupabaseConfig } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { AiSuggestion, AppData, RecordEntry, Student, TaskItem } from "@/lib/domain/types";

export async function loadAppData(): Promise<AppData> {
  const user = await getCurrentUser();
  if (!user || !hasSupabaseConfig()) return createDemoData();

  const supabase = await createClient();
  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id, workspaces(name, pseudonym_mode)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership) {
    const empty = createDemoData();
    return {
      ...empty,
      workspace: { ...empty.workspace, id: "", teacherName: user.name, email: user.email, demo: false },
      students: [], records: [], tasks: [],
    };
  }

  const workspaceId = membership.workspace_id;
  const [{ data: enrollmentRows }, { data: recordRows }, { data: taskRows }] = await Promise.all([
    supabase.from("enrollments").select("id, number, status, students(id, name), classes(grade, name, academic_years(year))").eq("workspace_id", workspaceId).eq("status", "active").order("number"),
    supabase.from("records").select("id, category, raw_text, summary, occurred_at, created_at, review_status, source, record_students(student_id), record_tags(tags(name)), tasks(id), ai_suggestions(suggested_student_ids, suggested_category, suggested_summary, suggested_tags, suggested_task, confidence, provider)").eq("workspace_id", workspaceId).order("created_at", { ascending: false }),
    supabase.from("tasks").select("id, title, scope, category, due_date, status, importance, status_changed_at, created_at, source_record_id, task_students(student_id), task_check_items(student_id, done, completed_at)").eq("workspace_id", workspaceId).order("due_date"),
  ]);

  const students: Student[] = (enrollmentRows ?? []).map((row) => {
    const student = Array.isArray(row.students) ? row.students[0] : row.students;
    const klass = Array.isArray(row.classes) ? row.classes[0] : row.classes;
    return {
      id: student?.id ?? row.id,
      number: row.number,
      name: student?.name ?? "학생",
      grade: klass?.grade ?? 0,
      className: klass?.name ?? "",
      tags: [],
      active: row.status === "active",
    };
  });

  const records: RecordEntry[] = (recordRows ?? []).map((row) => {
    const aiRow = (row.ai_suggestions ?? [])[0];
    return {
      id: row.id,
      studentIds: (row.record_students ?? []).map((link) => link.student_id),
      category: row.category,
      rawText: row.raw_text,
      summary: row.summary ?? row.raw_text,
      occurredAt: row.occurred_at,
      createdAt: row.created_at,
      reviewStatus: row.review_status,
      source: row.source,
      tags: (row.record_tags ?? []).flatMap((link) => {
        const tag = Array.isArray(link.tags) ? link.tags[0] : link.tags;
        return tag?.name ? [tag.name] : [];
      }),
      taskId: (row.tasks ?? [])[0]?.id,
      suggestion: aiRow ? {
        recordId: row.id,
        studentIds: aiRow.suggested_student_ids,
        category: aiRow.suggested_category,
        summary: aiRow.suggested_summary,
        tags: aiRow.suggested_tags,
        task: aiRow.suggested_task as unknown as AiSuggestion["task"],
        confidence: Number(aiRow.confidence),
        provider: aiRow.provider,
      } : undefined,
    };
  });

  const tasks: TaskItem[] = (taskRows ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    scope: row.scope,
    studentIds: (row.task_students ?? []).map((link) => link.student_id),
    category: row.category,
    dueDate: row.due_date ?? undefined,
    status: row.status,
    importance: row.importance,
    statusChangedAt: row.status_changed_at,
    createdAt: row.created_at,
    sourceRecordId: row.source_record_id ?? undefined,
    checklist: (row.task_check_items ?? []).map((item) => ({
      studentId: item.student_id,
      done: item.done,
      completedAt: item.completed_at ?? undefined,
    })),
  }));

  const first = students[0];
  const workspace = Array.isArray(membership.workspaces) ? membership.workspaces[0] : membership.workspaces;
  return {
    workspace: {
      id: workspaceId,
      teacherName: user.name,
      email: user.email,
      academicYear: new Date().getFullYear(),
      grade: first?.grade ?? 0,
      className: first?.className ?? "",
      demo: false,
    },
    students,
    records,
    tasks,
    pseudonymMode: workspace?.pseudonym_mode ?? false,
  };
}
