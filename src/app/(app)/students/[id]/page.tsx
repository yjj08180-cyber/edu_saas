import { StudentDetail } from "@/components/students/student-detail";

/**
 * 빠른 기록의 AI 분석은 서버 액션 안에서 인라인으로 일어나고, 서버 액션의 실행
 * 상한은 액션을 호출한 페이지에서 정해진다. 상한이 없으면 플랫폼 기본값이
 * OpenAI 호출을 끊어 `fail_record_analysis`가 실행되지 못하고, 레코드가
 * 'AI 분석 중'에 갇힌다. 기록 버튼은 AppShell에 있어 모든 페이지에서 눌린다.
 */
export const maxDuration = 30;

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StudentDetail key={id} studentId={id} />;
}
