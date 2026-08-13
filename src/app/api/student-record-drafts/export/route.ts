import { z } from "zod";
import { getStudentRecordContext } from "@/lib/data/student-record-drafts";
import { studentRecordExportRowsPayloadSchema } from "@/lib/domain/payloads";
import { findNonObservationalSentences, findRealNames, koreanByteLength } from "@/lib/domain/record-draft";
import { buildStudentRecordWorkbook, safeWorkbookFileSegment } from "@/lib/student-records/xlsx";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(request: Request) {
  const parsed = z.string().uuid().safeParse(new URL(request.url).searchParams.get("classSubjectId"));
  if (!parsed.success) return Response.json({ error: "과목을 확인하세요." }, { status: 400 });

  try {
    const context = await getStudentRecordContext();
    if (!context.supabase) return Response.json({ error: "데모에서는 XLSX를 내보낼 수 없습니다." }, { status: 400 });

    const [{ data, error }, { data: roster, error: rosterError }] = await Promise.all([
      context.supabase.rpc("load_student_record_export", {
        p_workspace_id: context.workspaceId,
        p_class_subject_id: parsed.data,
      }),
      context.supabase.from("students").select("name").eq("workspace_id", context.workspaceId),
    ]);
    if (error || rosterError) throw new Error("export query failed");
    const rows = studentRecordExportRowsPayloadSchema.parse(data);
    if (!rows.length) return Response.json({ error: "내보낼 확정 초안이 없습니다." }, { status: 400 });

    const rosterNames = (roster ?? []).map((student) => student.name);
    const invalid = rows.some((row) => (
      koreanByteLength(row.content) !== row.byteCount
      || row.byteCount > 1500
      || findRealNames(row.content, rosterNames).length > 0
      || findNonObservationalSentences(row.content).length > 0
    ));
    if (invalid) return Response.json({ error: "확정 초안 검증에 실패했습니다. 내용을 다시 확인하세요." }, { status: 409 });

    const workbook = await buildStudentRecordWorkbook(rows);
    const filename = `${safeWorkbookFileSegment(rows[0].subject)}_${new Date().toISOString().slice(0, 10)}_검증.xlsx`;
    return new Response(new Uint8Array(workbook), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return Response.json({ error: "XLSX를 만들지 못했습니다." }, { status: 500 });
  }
}
