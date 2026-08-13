import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { recordPagePayloadSchema } from "@/lib/domain/payloads";
import { hasSupabaseConfig } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const querySchema = z.object({
  studentId: z.string().uuid(),
  beforeCreatedAt: z.string().datetime({ offset: true }).optional(),
  beforeId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
}).refine(
  (value) => Boolean(value.beforeCreatedAt) === Boolean(value.beforeId),
  { message: "페이지 커서는 생성 시각과 ID가 함께 필요합니다." },
);

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    studentId: url.searchParams.get("studentId") ?? undefined,
    beforeCreatedAt: url.searchParams.get("beforeCreatedAt") ?? undefined,
    beforeId: url.searchParams.get("beforeId") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined,
  });
  if (!parsed.success) {
    return Response.json({ error: "기록 조회 조건을 확인하세요." }, { status: 400 });
  }

  if (!hasSupabaseConfig()) {
    return Response.json({ records: [], hasMore: false, nextCursor: null });
  }

  try {
    const supabase = await createClient();
    const { data: membership, error: membershipError } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle();
    if (membershipError) throw membershipError;
    if (!membership) {
      return Response.json({ records: [], hasMore: false, nextCursor: null });
    }

    const { data: preferences, error: preferencesError } = await supabase
      .from("workspace_preferences")
      .select("active_class_id")
      .eq("workspace_id", membership.workspace_id)
      .maybeSingle();
    if (preferencesError) throw preferencesError;
    if (!preferences?.active_class_id) {
      return Response.json({ records: [], hasMore: false, nextCursor: null });
    }

    const { data, error } = await supabase.rpc("load_record_page", {
      p_workspace_id: membership.workspace_id,
      p_class_id: preferences.active_class_id,
      p_student_id: parsed.data.studentId,
      p_limit: parsed.data.limit,
      ...(parsed.data.beforeCreatedAt && parsed.data.beforeId ? {
        p_before_created_at: parsed.data.beforeCreatedAt,
        p_before_id: parsed.data.beforeId,
      } : {}),
    });
    if (error) throw error;

    return Response.json(recordPagePayloadSchema.parse(data), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return Response.json({ error: "과거 기록을 불러오지 못했습니다." }, { status: 500 });
  }
}
