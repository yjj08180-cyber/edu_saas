import type { RecordEntry, RecordReviewStatus } from "@/lib/domain/types";

/**
 * 교사의 확인이 아직 남아 있는 기록 상태.
 *
 * 'AI 분석 중'이 포함되는 이유: 이 상태는 `begin_quick_record`가 원문을 먼저
 * 저장한 직후에만 붙고, 분석이 끝나면 같은 서버 액션 안에서 '확인 필요' 또는
 * 'AI 실패'로 바뀐다. 클라이언트는 액션이 반환된 뒤에야 레코드를 목록에 넣으므로,
 * 진행 중인 분석이 이 목록에 나타나는 일은 없다.
 *
 * 즉 화면에서 만나는 'AI 분석 중'은 전부 죽은 요청이 남긴 것이다 — 함수가 상한을
 * 넘겨 끊겼거나 배포로 중단된 경우다. 이걸 빼 두면 원문은 DB에 남아 있는데 교사가
 * 어느 화면에서도 볼 수 없다. "AI가 멈춰도 원문 기록은 유실되지 않습니다"라는
 * 약속을 지키려면 여기 있어야 한다.
 */
const REVIEW_PENDING_STATUSES: readonly RecordReviewStatus[] = [
  "확인 필요",
  "AI 실패",
  "미분류",
  "AI 분석 중",
];

export function needsTeacherReview(record: RecordEntry): boolean {
  return REVIEW_PENDING_STATUSES.includes(record.reviewStatus);
}
