import "server-only";

import { getCurrentUser } from "@/lib/auth";
import { appDataPayloadSchema } from "@/lib/domain/payloads";
import { todaySeoul } from "@/lib/domain/date";
import { createDemoData } from "@/lib/mock-data";
import { hasSupabaseConfig } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { AppData } from "@/lib/domain/types";

export async function loadAppData(): Promise<AppData> {
  const user = await getCurrentUser();
  if (!user || !hasSupabaseConfig()) return createDemoData();

  const supabase = await createClient();
  const { data: membership, error: membershipError } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    throw new Error(`워크스페이스 조회에 실패했습니다: ${membershipError.message}`);
  }

  const fallbackYear = Number(todaySeoul().slice(0, 4));
  if (!membership) {
    return {
      workspace: {
        id: "",
        teacherName: user.name,
        email: user.email,
        academicYear: fallbackYear,
        grade: 0,
        className: "",
        demo: false,
      },
      students: [],
      records: [],
      tasks: [],
      pseudonymMode: false,
    };
  }

  const { data, error } = await supabase.rpc("load_app_data", {
    p_workspace_id: membership.workspace_id,
  });
  if (error) throw new Error(`앱 데이터 조회에 실패했습니다: ${error.message}`);

  const payload = appDataPayloadSchema.parse(data);
  return {
    workspace: {
      id: membership.workspace_id,
      activeClassId: payload.activeClassId ?? undefined,
      teacherName: user.name,
      email: user.email,
      academicYear: payload.academicYear ?? fallbackYear,
      grade: payload.grade ?? 0,
      className: payload.className ?? "",
      demo: false,
    },
    students: payload.students,
    records: payload.records,
    tasks: payload.tasks,
    pseudonymMode: payload.pseudonymMode,
  };
}
