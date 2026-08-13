import { clsx } from "clsx";
import type { TaskImportance } from "@/lib/domain/types";

/**
 * 중요도 표식.
 *
 * 이전 구현은 색만 다른 점 하나였다(높음=빨강 / 보통=주황 / 낮음=회색).
 * 색 단독 인코딩은 WCAG 1.4.1 위반이고, 적록색약 사용자에게 높음과 보통이
 * 구분되지 않는다. 색을 유지하되 형태(채움 / 테두리 / 작은 빈 점)를 함께
 * 달리해 색 없이도 세 단계가 구별되게 한다. 스크린리더용 텍스트도 붙인다.
 */
export function ImportanceMark({ importance, className }: { importance: TaskImportance; className?: string }) {
  return (
    <>
      <span
        aria-hidden
        className={clsx(
          "shrink-0 rounded-full",
          importance === "높음" && "h-2.5 w-2.5 bg-critical",
          importance === "보통" && "h-2.5 w-2.5 border-2 border-importance-mid",
          importance === "낮음" && "h-1.5 w-1.5 border border-steel",
          className,
        )}
      />
      <span className="sr-only">중요도 {importance}</span>
    </>
  );
}
