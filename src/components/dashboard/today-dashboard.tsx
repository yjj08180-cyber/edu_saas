"use client";

import Link from "next/link";
import { clsx } from "clsx";
import { useMemo, useState, useTransition } from "react";
import { ArrowRight, CalendarClock, Check, Clock3, Sparkles } from "lucide-react";
import { confirmSuggestion, postponeTask, transitionTask } from "@/app/actions";
import { useAppData } from "@/components/providers/app-data-provider";
import { SuggestionEditor } from "@/components/records/record-composer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ImportanceMark } from "@/components/ui/importance-mark";
import { Modal } from "@/components/ui/modal";
import { addCalendarDays, daysFromToday, formatKoreanDateTime, formatKoreanFullDate, nowSeoulIso, todaySeoul, waitingDays } from "@/lib/domain/date";
import type { AiSuggestion, RecordEntry, RecordReviewStatus, TaskItem } from "@/lib/domain/types";

/** AI 파이프라인이 끝맺지 못한 상태. '미분류'는 교사가 고른 정상 경로라 여기 없다. */
const STALLED_STATUSES: readonly RecordReviewStatus[] = ["AI 실패", "AI 분석 중"];

export function TodayDashboard() {
  const app = useAppData();
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState("");
  const [, startTransition] = useTransition();
  const today = todaySeoul();
  const dateLabel = formatKoreanFullDate(today);

  const openTasks = useMemo(() => app.tasks.filter((task) => task.status !== "완료"), [app.tasks]);
  const dueTasks = openTasks.filter((task) => task.dueDate && daysFromToday(task.dueDate) <= 0).sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));
  const waitingTasks = openTasks.filter((task) => task.status.includes("대기") && waitingDays(task.statusChangedAt) >= 3);
  const reviewRecords = app.reviewRecords;

  const complete = (task: TaskItem) => {
    startTransition(async () => {
      const result = await transitionTask(task.id, "완료");
      if (!result.ok) return setActionMessage(result.error ?? "업무 상태를 저장하지 못했습니다.");
      app.upsertTask(result.data ?? { ...task, status: "완료", statusChangedAt: nowSeoulIso() });
      setActionMessage("");
    });
  };

  const postpone = (task: TaskItem) => {
    startTransition(async () => {
      const result = await postponeTask(task.id);
      if (!result.ok) return setActionMessage(result.error ?? "업무를 연기하지 못했습니다.");
      app.upsertTask(result.data ?? {
        ...task,
        dueDate: task.dueDate ? addCalendarDays(task.dueDate, 1) : undefined,
      });
      setActionMessage("");
    });
  };

  return (
    <div className="app-page">
      <div className="eyebrow">{dateLabel}</div>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="page-title">오늘의 업무</h1><p className="mt-3 text-lg font-medium text-steel">아침 1분, 이 화면 하나로 챙깁니다.</p></div>
        <div className="flex flex-wrap gap-2"><Badge>오늘 마감 {dueTasks.filter((task) => task.dueDate === today).length}</Badge><Badge tone="critical">지연 {dueTasks.filter((task) => task.dueDate && daysFromToday(task.dueDate) < 0).length}</Badge><Badge tone="purple">확인 필요 {app.reviewCount}</Badge></div>
      </div>

      {/* 네 카드가 균등 격자로 놓여 있어 긴급도가 다른 항목이 시각적으로 동등했다.
          이 화면의 임무는 "무엇부터"에 답하는 것이므로, 오늘 처리해야 하는 것을
          전폭으로 올리고 나머지를 아래에 둔다. 마감·지연이 없으면 한 줄로 접혀
          아래 카드에 자리를 내준다 — 비어 있음 자체가 안심의 신호이기도 하므로
          숨기지는 않는다. */}
      <div className="mt-8 grid items-start gap-4 lg:grid-cols-2">
        <DashboardCard className="lg:col-span-2" title="오늘 마감 · 지연" count={`${dueTasks.length}건`} icon={<CalendarClock size={17} />}>
          {dueTasks.length ? dueTasks.map((task) => (
            <div key={task.id} className="flex items-center gap-3 border-t border-line py-4 first:border-t-0">
              <ImportanceMark importance={task.importance} />
              <div className="min-w-0 flex-1"><div className="truncate text-sm font-bold text-deep">{task.title}</div><div className="mt-1 text-xs text-steel">{taskNames(task, app.students, app.displayName)} · <span className={task.dueDate && daysFromToday(task.dueDate) < 0 ? "font-bold text-critical" : "font-semibold text-deep"}>{task.dueDate && daysFromToday(task.dueDate) < 0 ? `${Math.abs(daysFromToday(task.dueDate))}일 지연` : "오늘 마감"}</span></div></div>
              <div className="flex shrink-0 gap-1.5"><Button size="sm" onClick={() => complete(task)}><Check size={13} />완료</Button><Button size="sm" variant="secondary" onClick={() => postpone(task)}>+1일</Button></div>
            </div>
          )) : <EmptyLine text="오늘 마감·지연 업무를 모두 처리했습니다." />}
        </DashboardCard>

        <DashboardCard title="확인 필요한 AI 기록" count={`${app.reviewCount}건`} icon={<Sparkles size={17} className="text-purple" />}>
          {reviewRecords.length ? reviewRecords.map((record) => (
            <div key={record.id} className="border-t border-line py-4 first:border-t-0">
              {/* 'AI 분석 중'이 이 목록에 보인다면 분석이 끝나지 않고 끊긴 것이다
                  (`needsTeacherReview` 주석 참고). 보라색으로 두면 "기다리면 된다"로
                  읽히므로 실패와 같은 급으로 표시한다. */}
              <div className="flex items-center gap-2"><Badge tone={STALLED_STATUSES.includes(record.reviewStatus) ? "critical" : "purple"}>{record.reviewStatus}</Badge><span className="text-[11px] text-steel">{formatKoreanDateTime(record.createdAt)}</span></div>
              <div className="mt-2 text-sm leading-6 text-ink">{record.summary}</div>
              <div className="mt-3 flex flex-wrap items-center gap-2"><Badge>{record.category}</Badge><span className="text-xs font-semibold text-steel">{record.studentIds.map((id) => { const student = app.students.find((item) => item.id === id); return student ? app.displayName(student) : "학생 미지정"; }).join(", ") || "학생 미지정"}</span><Button size="sm" variant="secondary" onClick={() => setReviewingId(record.id)}>수정·확인</Button></div>
            </div>
          )) : <EmptyLine text="확인할 AI 기록이 없습니다." />}
        </DashboardCard>

        <DashboardCard title="대기 중 업무" count={`3일 이상 ${waitingTasks.length}건`} icon={<Clock3 size={17} />}>
          {waitingTasks.length ? waitingTasks.map((task) => (
            <div key={task.id} className="flex items-center gap-3 border-t border-line py-4 first:border-t-0"><div className="min-w-0 flex-1"><div className="truncate text-sm font-bold text-deep">{task.title}</div><div className="mt-1 text-xs text-steel">{taskNames(task, app.students, app.displayName)}</div></div><Badge tone="attention">{task.status}</Badge><span className="text-xs font-bold text-critical">{waitingDays(task.statusChangedAt)}일 경과</span><Button size="sm" variant="secondary" onClick={() => complete(task)}>완료</Button></div>
          )) : <EmptyLine text="방치된 대기 업무가 없습니다." />}
        </DashboardCard>

        <DashboardCard title="최근 기록 5건" count="" icon={<Clock3 size={17} />}>
          {app.records.slice(0, 5).map((record) => (
            <div key={record.id} className="flex items-center gap-3 border-t border-line py-3.5 first:border-t-0"><span className="w-20 shrink-0 text-[11px] text-steel">{formatKoreanDateTime(record.createdAt)}</span><Badge>{record.category}</Badge><span className="min-w-0 flex-1 truncate text-sm text-ink">{record.summary}</span></div>
          ))}
          <Link href="/students" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-primary-deep">학생별 기록 보기 <ArrowRight size={13} /></Link>
        </DashboardCard>
      </div>
      {actionMessage && <div role="alert" className="mt-4 text-xs font-semibold text-critical">{actionMessage}</div>}
      <Modal open={Boolean(reviewingId)} onOpenChange={(open) => !open && setReviewingId(null)} title="AI 제안 수정·확인" description="원문은 보존되며 아래 제안만 수정해 확정합니다.">
        {reviewingId && <AiReviewForm record={app.reviewRecords.find((record) => record.id === reviewingId) ?? app.records.find((record) => record.id === reviewingId)!} onSaved={() => setReviewingId(null)} />}
      </Modal>
    </div>
  );
}

function AiReviewForm({ record, onSaved }: { record: RecordEntry; onSaved: () => void }) {
  const app = useAppData();
  const [suggestion, setSuggestion] = useState<AiSuggestion>(record.suggestion ?? {
    recordId: record.id,
    studentIds: record.studentIds,
    category: record.category,
    summary: record.summary,
    tags: record.tags,
    task: { needed: false, title: "", importance: "보통" },
    confidence: 0,
    provider: "rules",
  });
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  const save = () => {
    if (!suggestion.studentIds.length) return setMessage("학생을 1명 이상 선택하세요.");
    startTransition(async () => {
      const result = await confirmSuggestion({
        recordId: record.id,
        rawText: record.rawText,
        summary: suggestion.summary,
        studentIds: suggestion.studentIds,
        category: suggestion.category,
        tags: suggestion.tags,
        task: suggestion.task,
      });
      if (!result.ok || !result.data) return setMessage(result.error ?? "확정 저장에 실패했습니다.");
      app.applyRecordMutation(result.data);
      onSaved();
    });
  };

  return <div><div className="mb-4 rounded-xl bg-soft px-4 py-3 text-xs leading-5 text-steel"><span className="font-bold text-deep">원문</span><br />{record.rawText}</div><SuggestionEditor suggestion={suggestion} students={app.students} displayName={app.displayName} onChange={setSuggestion} onConfirm={save} onRedo={onSaved} pending={pending} />{message && <div role="alert" className="mt-3 text-xs font-semibold text-critical">{message}</div>}</div>;
}

function DashboardCard({ title, count, icon, className, children }: { title: string; count: string; icon: React.ReactNode; className?: string; children: React.ReactNode }) {
  return <section className={clsx("surface-card p-5 sm:p-7", className)}><div className="mb-2 flex items-center gap-2 text-deep">{icon}<h2 className="text-base font-bold">{title}</h2><span className="ml-auto text-xs text-steel">{count}</span></div>{children}</section>;
}

// 빈 상태는 전폭 카드에서 세로 여백을 크게 차지할 이유가 없다. 처리할 것이
// 없다는 사실만 조용히 알리고 아래 카드에 자리를 내준다.
function EmptyLine({ text }: { text: string }) { return <div className="border-t border-line py-4 text-sm text-steel">{text}</div>; }

function taskNames(task: TaskItem, students: ReturnType<typeof useAppData>["students"], displayName: ReturnType<typeof useAppData>["displayName"]) {
  if (task.scope === "학급 전체") return "학급 전체";
  if (task.scope === "부서") return "부서 공통";
  return task.studentIds.map((id) => { const student = students.find((item) => item.id === id); return student ? displayName(student) : ""; }).filter(Boolean).join(", ");
}
