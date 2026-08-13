import "server-only";

import { getCurrentUser } from "@/lib/auth";
import { studentRecordWorkspacePayloadSchema } from "@/lib/domain/payloads";
import { hasSupabaseConfig } from "@/lib/env";
import { createDemoData } from "@/lib/mock-data";
import { createClient } from "@/lib/supabase/server";
import type { StudentRecordWorkspace } from "@/lib/domain/types";

export async function getStudentRecordContext() {
  const user = await getCurrentUser();
  if (!user) throw new Error("로그인이 필요합니다.");
  if (!hasSupabaseConfig()) {
    if (user.demo) {
      return { user, workspaceId: "demo-workspace", classId: "demo-class", supabase: null };
    }
    throw new Error("서버 데이터베이스 설정을 확인하세요.");
  }

  const supabase = await createClient();
  const { data: membership, error: membershipError } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();
  if (membershipError || !membership) throw new Error("워크스페이스를 찾을 수 없습니다.");

  const { data: preferences, error: preferencesError } = await supabase
    .from("workspace_preferences")
    .select("active_class_id")
    .eq("workspace_id", membership.workspace_id)
    .maybeSingle();
  if (preferencesError) throw new Error("워크스페이스 설정을 확인하지 못했습니다.");

  return {
    user,
    workspaceId: membership.workspace_id,
    classId: preferences?.active_class_id ?? null,
    supabase,
  };
}

function createDemoStudentRecordWorkspace(semester: 1 | 2): StudentRecordWorkspace {
  const data = createDemoData();
  return {
    classId: data.workspace.activeClassId,
    semester,
    subjects: [
      { id: `demo-career-${semester}`, name: "진로와 직업", semester, displayOrder: 10, active: true },
      { id: `demo-society-${semester}`, name: "사회문제 탐구", semester, displayOrder: 20, active: true },
    ],
    enrollments: data.students.map((student) => ({
      id: student.id,
      enrollmentId: student.enrollmentId,
      number: student.number,
      name: student.name,
      grade: student.grade,
      className: student.className,
      status: "active",
    })),
    drafts: [],
    evidenceRecords: data.records.filter((record) => record.reviewStatus === "확정" && record.tags.length > 0),
  };
}

export async function loadStudentRecordWorkspace(semester: 1 | 2): Promise<StudentRecordWorkspace> {
  const context = await getStudentRecordContext();
  if (!context.supabase) return createDemoStudentRecordWorkspace(semester);
  if (!context.classId) {
    return { semester, subjects: [], enrollments: [], drafts: [], evidenceRecords: [] };
  }

  const { data, error } = await context.supabase.rpc("load_student_record_workspace", {
    p_workspace_id: context.workspaceId,
    p_class_id: context.classId,
    p_semester: semester,
  });
  if (error) throw new Error("학생부 초안을 불러오지 못했습니다.");
  return {
    classId: context.classId,
    ...studentRecordWorkspacePayloadSchema.parse(data),
  };
}
