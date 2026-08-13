"use server";

import { z } from "zod";
import { getStudentRecordContext } from "@/lib/data/student-record-drafts";
import {
  classSubjectPayloadSchema,
  studentRecordDraftPayloadSchema,
} from "@/lib/domain/payloads";
import {
  findNonObservationalSentences,
  findRealNames,
  koreanByteLength,
} from "@/lib/domain/record-draft";
import { createDemoStudents } from "@/lib/mock-data";
import type { ClassSubject, StudentRecordDraft } from "@/lib/domain/types";

export interface StudentRecordActionResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  demo?: boolean;
}

const semesterSchema = z.union([z.literal(1), z.literal(2)]);
const subjectInputSchema = z.object({
  semester: semesterSchema,
  name: z.string().trim().min(1).max(40),
});
const draftInputSchema = z.object({
  classSubjectId: z.string().min(1),
  enrollmentId: z.string().min(1),
  observation: z.string().max(2000),
  achievementStandard: z.string().max(1000),
  teacherRequest: z.string().max(1000),
  status: z.enum(["draft", "confirmed"]),
  expectedVersion: z.number().int().nonnegative(),
  blocks: z.array(z.object({
    id: z.string().min(1),
    text: z.string().trim().min(1).max(1500),
    origin: z.enum(["template", "manual"]),
    tagName: z.string().trim().min(1).max(24),
    evidenceRecordIds: z.array(z.string().min(1)).min(1),
  })).max(20),
});

function saveErrorMessage(error: { code?: string; message?: string } | null): string {
  if (error?.code === "40001") return "다른 화면에서 초안이 변경되었습니다. 새로고침 후 다시 저장하세요.";
  if (error?.code === "22001") return "초안은 1500바이트를 넘을 수 없습니다.";
  if (error?.message?.includes("roster name")) return "초안 본문에 학생 실명이 포함되어 있습니다.";
  if (error?.message?.includes("evidence")) return "모든 블록에 해당 학생의 근거 기록을 연결하세요.";
  return "초안을 저장하지 못했습니다. 잠시 후 다시 시도하세요.";
}

export async function createClassSubject(
  input: { semester: 1 | 2; name: string },
): Promise<StudentRecordActionResult<ClassSubject>> {
  const parsed = subjectInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "과목명을 40자 이내로 입력하세요." };

  try {
    const context = await getStudentRecordContext();
    if (!context.classId) return { ok: false, error: "먼저 설정에서 담임반 명렬을 등록하세요." };
    if (!context.supabase) {
      return {
        ok: true,
        demo: true,
        data: {
          id: `demo-subject-${crypto.randomUUID()}`,
          name: parsed.data.name,
          semester: parsed.data.semester,
          displayOrder: 100,
          active: true,
        },
      };
    }

    const { data, error } = await context.supabase.rpc("create_class_subject", {
      p_workspace_id: context.workspaceId,
      p_class_id: context.classId,
      p_semester: parsed.data.semester,
      p_name: parsed.data.name,
    });
    if (error) return { ok: false, error: "과목을 저장하지 못했습니다." };
    return { ok: true, data: classSubjectPayloadSchema.parse(data) };
  } catch {
    return { ok: false, error: "과목을 저장하지 못했습니다." };
  }
}

export async function saveStudentRecordDraft(
  input: z.input<typeof draftInputSchema>,
): Promise<StudentRecordActionResult<StudentRecordDraft>> {
  const parsed = draftInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "초안 입력과 근거 연결을 확인하세요." };

  const content = parsed.data.blocks.map((block) => block.text).join(" ");
  if (koreanByteLength(content) > 1500) {
    return { ok: false, error: "초안은 1500바이트를 넘을 수 없습니다." };
  }
  if (parsed.data.status === "confirmed") {
    if (!parsed.data.blocks.length) return { ok: false, error: "확정하려면 근거 블록이 1개 이상 필요합니다." };
    if (findNonObservationalSentences(content).length) {
      return { ok: false, error: "모든 문장을 관찰체 종결어미로 다듬은 뒤 확정하세요." };
    }
  }

  try {
    const context = await getStudentRecordContext();
    if (!context.classId) return { ok: false, error: "먼저 설정에서 담임반 명렬을 등록하세요." };

    const names = context.supabase
      ? await context.supabase
        .from("students")
        .select("name")
        .eq("workspace_id", context.workspaceId)
      : { data: createDemoStudents().map(({ name }) => ({ name })), error: null };
    if (names.error) return { ok: false, error: "명렬 검증에 실패했습니다." };
    const leakedNames = findRealNames(content, (names.data ?? []).map((student) => student.name));
    if (leakedNames.length) return { ok: false, error: `초안 본문에서 학생 실명을 제거하세요: ${leakedNames.join(", ")}` };

    if (!context.supabase) {
      const now = new Date().toISOString();
      return {
        ok: true,
        demo: true,
        data: {
          id: `demo-draft-${crypto.randomUUID()}`,
          classSubjectId: parsed.data.classSubjectId,
          enrollmentId: parsed.data.enrollmentId,
          observation: parsed.data.observation,
          achievementStandard: parsed.data.achievementStandard,
          teacherRequest: parsed.data.teacherRequest,
          status: parsed.data.status,
          version: parsed.data.expectedVersion + 1,
          confirmedAt: parsed.data.status === "confirmed" ? now : undefined,
          updatedAt: now,
          blocks: parsed.data.blocks,
        },
      };
    }

    const ids = z.object({
      classSubjectId: z.string().uuid(),
      enrollmentId: z.string().uuid(),
      blocks: z.array(z.object({
        id: z.string().uuid(),
        evidenceRecordIds: z.array(z.string().uuid()).min(1),
      })),
    }).safeParse(parsed.data);
    if (!ids.success) return { ok: false, error: "초안 식별자와 근거 기록을 확인하세요." };

    const { data, error } = await context.supabase.rpc("save_student_record_draft", {
      p_workspace_id: context.workspaceId,
      p_class_id: context.classId,
      p_class_subject_id: ids.data.classSubjectId,
      p_enrollment_id: ids.data.enrollmentId,
      p_observation: parsed.data.observation,
      p_achievement_standard: parsed.data.achievementStandard,
      p_teacher_request: parsed.data.teacherRequest,
      p_blocks: parsed.data.blocks,
      p_status: parsed.data.status,
      p_expected_version: parsed.data.expectedVersion,
    });
    if (error) return { ok: false, error: saveErrorMessage(error) };
    return { ok: true, data: studentRecordDraftPayloadSchema.parse(data) };
  } catch {
    return { ok: false, error: "초안을 저장하지 못했습니다. 잠시 후 다시 시도하세요." };
  }
}
