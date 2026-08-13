import { z } from "zod";
import { loadStudentRecordWorkspace } from "@/lib/data/student-record-drafts";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(request: Request) {
  const semester = z.coerce.number().pipe(z.union([z.literal(1), z.literal(2)]))
    .safeParse(new URL(request.url).searchParams.get("semester"));
  if (!semester.success) {
    return Response.json({ error: "학기는 1 또는 2여야 합니다." }, { status: 400 });
  }

  try {
    const data = await loadStudentRecordWorkspace(semester.data);
    return Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "학생부 초안을 불러오지 못했습니다." }, { status: 500 });
  }
}
