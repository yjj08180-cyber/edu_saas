"use client";

import { useMemo, useState, useTransition } from "react";
import { AlertTriangle, Check, LoaderCircle, Sparkles } from "lucide-react";
import { clsx } from "clsx";
import {
  confirmSuggestion,
  saveDetailedRecord,
  saveUnclassifiedRecord,
  startQuickAnalysis,
} from "@/app/actions";
import { useAppData } from "@/components/providers/app-data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { todaySeoul } from "@/lib/domain/date";
import {
  RECORD_CATEGORIES,
  TASK_IMPORTANCE,
  type AiSuggestion,
  type RecordCategory,
  type RecordSource,
  type TaskImportance,
} from "@/lib/domain/types";
import { matchesStudentSearch } from "@/lib/domain/search";

type Phase = "input" | "analyzing" | "suggestion";

export function RecordComposer({
  onSaved,
  contextStudentId,
  mobile = false,
}: {
  onSaved?: () => void;
  contextStudentId?: string;
  mobile?: boolean;
}) {
  const app = useAppData();
  const [mode, setMode] = useState<"quick" | "detail">("quick");
  const [phase, setPhase] = useState<Phase>("input");
  const [text, setText] = useState("");
  const [suggestion, setSuggestion] = useState<AiSuggestion | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>(contextStudentId ? [contextStudentId] : []);
  const [category, setCategory] = useState<RecordCategory>("생활");
  const [occurredDate, setOccurredDate] = useState(todaySeoul());
  const [taskOn, setTaskOn] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [importance, setImportance] = useState<TaskImportance>("보통");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  const source: RecordSource = mobile ? "모바일" : mode === "quick" ? "빠른 기록" : "상세 기록";
  const visibleStudents = useMemo(() => app.students.filter((student) => matchesStudentSearch(student.name, student.number, search)), [app.students, search]);

  const reset = () => {
    setText("");
    setSuggestion(null);
    setPhase("input");
    setSelectedIds(contextStudentId ? [contextStudentId] : []);
    setTaskOn(false);
    setTaskTitle("");
    setTaskDue("");
    setMessage("");
  };

  const analyze = () => {
    if (!text.trim()) return setMessage("내용을 입력하세요.");
    setMessage("");
    setPhase("analyzing");
    startTransition(async () => {
      const result = await startQuickAnalysis({
        text,
        source,
        contextStudentId,
        students: app.students,
        idempotencyKey: crypto.randomUUID(),
      });
      if (!result.ok || !result.data) {
        app.addRecord({ rawText: text, summary: text, studentIds: contextStudentId ? [contextStudentId] : [], category: "미분류", source, tags: [], reviewStatus: "AI 실패" });
        setMessage(result.error ?? "AI 분석에 실패했습니다. 기록은 미분류로 저장되었습니다.");
        setPhase("input");
        return;
      }
      setSuggestion(result.data);
      setPhase("suggestion");
    });
  };

  const saveUnclassified = () => {
    if (!text.trim()) return setMessage("내용을 입력하세요.");
    startTransition(async () => {
      const result = await saveUnclassifiedRecord({ text, source, contextStudentId, idempotencyKey: crypto.randomUUID() });
      if (!result.ok) return setMessage(result.error ?? "저장에 실패했습니다.");
      app.addRecord({
        rawText: text, summary: text, studentIds: contextStudentId ? [contextStudentId] : [],
        category: "미분류", source, tags: [], reviewStatus: "미분류",
      });
      setMessage("미분류 기록으로 저장했습니다.");
      reset();
      onSaved?.();
    });
  };

  const confirm = () => {
    if (!suggestion) return;
    if (!suggestion.studentIds.length) return setMessage("학생을 1명 이상 선택하세요.");
    startTransition(async () => {
      const result = await confirmSuggestion({
        recordId: suggestion.recordId!,
        rawText: text,
        summary: suggestion.summary,
        studentIds: suggestion.studentIds,
        category: suggestion.category,
        tags: suggestion.tags,
        task: suggestion.task,
      });
      if (!result.ok) return setMessage(result.error ?? "확정 저장에 실패했습니다.");
      const record = app.addRecord({
        rawText: text,
        summary: suggestion.summary,
        studentIds: suggestion.studentIds,
        category: suggestion.category,
        source,
        tags: suggestion.tags,
        suggestion,
      });
      if (suggestion.task.needed) {
        app.addTask({
          title: suggestion.task.title,
          scope: "학생",
          studentIds: suggestion.studentIds,
          category: suggestion.category,
          dueDate: suggestion.task.dueDate,
          status: "할 일",
          importance: suggestion.task.importance,
          sourceRecordId: record.id,
        });
      }
      reset();
      onSaved?.();
    });
  };

  const saveDetail = () => {
    if (!selectedIds.length) return setMessage("학생을 1명 이상 선택하세요.");
    if (!text.trim()) return setMessage("내용을 입력하세요.");
    if (taskOn && !taskTitle.trim()) return setMessage("후속업무 제목을 입력하세요.");
    startTransition(async () => {
      const result = await saveDetailedRecord({
        studentIds: selectedIds,
        category,
        text,
        occurredAt: `${occurredDate}T12:00:00+09:00`,
        tags: [category],
        task: { needed: taskOn, title: taskTitle, dueDate: taskDue || undefined, importance },
        idempotencyKey: crypto.randomUUID(),
      });
      if (!result.ok) return setMessage(result.error ?? "저장에 실패했습니다.");
      const record = app.addRecord({ rawText: text, summary: text, studentIds: selectedIds, category, source, tags: [category], occurredAt: `${occurredDate}T12:00:00+09:00` });
      if (taskOn) app.addTask({ title: taskTitle, scope: "학생", studentIds: selectedIds, category, dueDate: taskDue || undefined, status: "할 일", importance, sourceRecordId: record.id });
      reset();
      onSaved?.();
    });
  };

  return (
    <div>
      {!mobile && (
        <div className="mb-5 flex gap-2" role="tablist" aria-label="기록 방식">
          <button className={clsx("rounded-full px-4 py-2 text-xs font-bold", mode === "quick" ? "bg-deep text-white" : "bg-soft text-steel")} onClick={() => { setMode("quick"); setPhase("input"); }} role="tab" aria-selected={mode === "quick"}>빠른 기록</button>
          <button className={clsx("rounded-full px-4 py-2 text-xs font-bold", mode === "detail" ? "bg-deep text-white" : "bg-soft text-steel")} onClick={() => { setMode("detail"); setPhase("input"); }} role="tab" aria-selected={mode === "detail"}>상세 기록</button>
        </div>
      )}

      {mode === "quick" && phase === "input" && (
        <div>
          {contextStudentId && <div className="mb-3"><Badge tone="blue">{app.displayName(app.students.find((student) => student.id === contextStudentId)!)} 자동 지정</Badge></div>}
          <label className="block text-xs font-bold text-steel" htmlFor="quick-note">관찰 기록</label>
          <textarea id="quick-note" value={text} onChange={(event) => setText(event.target.value.slice(0, 500))} rows={mobile ? 7 : 4} className="mt-2 w-full resize-none rounded-2xl border border-line px-4 py-3.5 text-[15px] leading-6 text-ink focus:border-primary" placeholder="예: 박서연 수행평가 자료 안 가져옴. 금요일까지 재제출" />
          <div className="mt-2 flex items-center gap-2 text-[11px] text-stone">
            <button className="rounded-full bg-soft px-3 py-1.5 font-semibold text-steel hover:bg-line" onClick={() => setText("박서연 수행평가 자료 안 가져옴. 금요일까지 재제출")}>수행평가 재제출</button>
            <button className="rounded-full bg-soft px-3 py-1.5 font-semibold text-steel hover:bg-line" onClick={() => setText("김민준 진로 상담. 다음 주 월요일에 학과 자료를 함께 보기로 함")}>진로 상담</button>
            <span className="ml-auto">{text.length} / 500</span>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Button size={mobile ? "lg" : "md"} className={mobile ? "w-full" : ""} onClick={analyze} disabled={isPending}><Sparkles size={16} />AI 분석</Button>
            <Button variant="secondary" className={mobile ? "w-full" : ""} onClick={saveUnclassified} disabled={isPending}>미분류로 저장</Button>
            <span className="text-[11px] text-stone">AI가 멈춰도 원문 기록은 유실되지 않습니다.</span>
          </div>
        </div>
      )}

      {mode === "quick" && phase === "analyzing" && (
        <div className="flex min-h-56 flex-col items-center justify-center gap-4 text-center">
          <LoaderCircle className="animate-spin text-primary" size={32} />
          <div><div className="text-sm font-bold text-deep">기록을 먼저 저장했습니다</div><div className="mt-1 text-xs text-steel">명렬 대조 → 실명 마스킹 → 분류 중</div></div>
        </div>
      )}

      {mode === "quick" && phase === "suggestion" && suggestion && (
        <SuggestionEditor
          suggestion={suggestion}
          students={app.students}
          displayName={app.displayName}
          onChange={setSuggestion}
          onConfirm={confirm}
          onRedo={() => { setSuggestion(null); setPhase("input"); }}
          pending={isPending}
        />
      )}

      {mode === "detail" && (
        <div className="space-y-5">
          <div>
            <div className="flex items-center gap-3"><label className="text-xs font-bold text-steel" htmlFor="student-search">학생 · 복수 선택 가능</label><span className="text-[11px] text-stone">{selectedIds.length ? `${selectedIds.length}명 선택` : "선택 없음"}</span></div>
            <input id="student-search" value={search} onChange={(event) => setSearch(event.target.value)} className="mt-2 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm" placeholder="이름·번호·초성 검색" />
            <div className="scrollbar-thin mt-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto p-1">
              {visibleStudents.map((student) => {
                const active = selectedIds.includes(student.id);
                return <button key={student.id} onClick={() => setSelectedIds((current) => current.includes(student.id) ? current.filter((id) => id !== student.id) : [...current, student.id])} className={clsx("rounded-full border px-3 py-1.5 text-xs font-semibold", active ? "border-primary bg-blue-50 text-primary-deep" : "border-transparent bg-soft text-steel")}>{student.number} {app.displayName(student)}</button>;
              })}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-bold text-steel">유형<select value={category} onChange={(event) => setCategory(event.target.value as RecordCategory)} className="mt-2 block w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-normal text-ink">{RECORD_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="text-xs font-bold text-steel">발생일<input type="date" value={occurredDate} max={todaySeoul()} onChange={(event) => setOccurredDate(event.target.value)} className="mt-2 block w-full rounded-xl border border-line px-3 py-2.5 text-sm font-normal text-ink" /></label>
          </div>
          <label className="block text-xs font-bold text-steel">관찰 내용<textarea value={text} onChange={(event) => setText(event.target.value.slice(0, 500))} rows={4} className="mt-2 w-full resize-none rounded-2xl border border-line px-4 py-3 text-sm font-normal leading-6 text-ink" placeholder="해석보다 관찰한 사실을 적으세요." /></label>
          <div className="rounded-2xl border border-line p-4">
            <label className="flex cursor-pointer items-center gap-3 text-sm font-bold text-deep"><input type="checkbox" checked={taskOn} onChange={(event) => setTaskOn(event.target.checked)} className="h-4 w-4 accent-primary" />후속업무 함께 만들기</label>
            {taskOn && <div className="mt-4 grid gap-3 sm:grid-cols-3"><input value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} className="rounded-xl border border-line px-3 py-2.5 text-sm sm:col-span-3" placeholder="업무 제목" /><label className="text-[11px] font-bold text-steel">기한<input type="date" value={taskDue} onChange={(event) => setTaskDue(event.target.value)} className="mt-1 block w-full rounded-xl border border-line px-3 py-2 text-sm font-normal text-ink" /></label><label className="text-[11px] font-bold text-steel">중요도<select value={importance} onChange={(event) => setImportance(event.target.value as TaskImportance)} className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2 text-sm font-normal text-ink">{TASK_IMPORTANCE.map((item) => <option key={item}>{item}</option>)}</select></label></div>}
          </div>
          <div className="flex items-center gap-3"><Button onClick={saveDetail} disabled={isPending}>{isPending && <LoaderCircle className="animate-spin" size={15} />}저장</Button><span className="text-xs text-stone">기록과 업무는 한 번에 저장됩니다.</span></div>
        </div>
      )}

      {message && <div role="status" className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-3 text-xs font-semibold leading-5 text-attention"><AlertTriangle className="mt-0.5 shrink-0" size={15} />{message}</div>}
    </div>
  );
}

export function SuggestionEditor({ suggestion, students, displayName, onChange, onConfirm, onRedo, pending }: {
  suggestion: AiSuggestion;
  students: ReturnType<typeof useAppData>["students"];
  displayName: ReturnType<typeof useAppData>["displayName"];
  onChange: (value: AiSuggestion) => void;
  onConfirm: () => void;
  onRedo: () => void;
  pending: boolean;
}) {
  const update = (patch: Partial<AiSuggestion>) => onChange({ ...suggestion, ...patch });
  return (
    <div>
      <div className="mb-4 flex items-center gap-2"><Sparkles size={16} className="text-purple" /><span className="text-xs font-bold text-purple">AI 제안 · 확인 후 저장</span><Badge tone={suggestion.provider === "openai" ? "purple" : "neutral"}>{suggestion.provider === "openai" ? "OpenAI" : "안전 규칙 모드"}</Badge></div>
      <div className="space-y-5 rounded-2xl border border-line p-5">
        <div><div className="mb-2 text-xs font-bold text-steel">학생</div><div className="flex flex-wrap gap-1.5">{students.map((student) => { const active = suggestion.studentIds.includes(student.id); return <button key={student.id} className={clsx("rounded-full border px-3 py-1.5 text-xs font-semibold", active ? "border-primary bg-blue-50 text-primary-deep" : "border-transparent bg-soft text-steel")} onClick={() => update({ studentIds: active ? suggestion.studentIds.filter((id) => id !== student.id) : [...suggestion.studentIds, student.id] })}>{student.number} {displayName(student)}</button>; })}</div></div>
        <div><div className="mb-2 text-xs font-bold text-steel">유형</div><div className="flex flex-wrap gap-1.5">{RECORD_CATEGORIES.map((item) => <button key={item} onClick={() => update({ category: item })} className={clsx("rounded-full px-3 py-1.5 text-xs font-semibold", suggestion.category === item ? "bg-deep text-white" : "bg-soft text-steel")}>{item}</button>)}</div></div>
        <label className="block text-xs font-bold text-steel">요약<input value={suggestion.summary} onChange={(event) => update({ summary: event.target.value.slice(0, 180) })} className="mt-2 block w-full rounded-xl border border-line px-3.5 py-2.5 text-sm font-normal text-ink" /></label>
        <label className="block text-xs font-bold text-steel">태그<input value={suggestion.tags.join(", ")} onChange={(event) => update({ tags: event.target.value.split(",").map((value) => value.trim()).filter(Boolean).slice(0, 6) })} className="mt-2 block w-full rounded-xl border border-line px-3.5 py-2.5 text-sm font-normal text-ink" placeholder="쉼표로 구분" /></label>
        <div>
          <label className="flex cursor-pointer items-center gap-3 text-sm font-bold text-deep"><input type="checkbox" checked={suggestion.task.needed} onChange={(event) => update({ task: { ...suggestion.task, needed: event.target.checked } })} className="h-4 w-4 accent-primary" />후속업무 만들기</label>
          {suggestion.task.needed && <div className="mt-3 grid gap-3 sm:grid-cols-3"><input value={suggestion.task.title} onChange={(event) => update({ task: { ...suggestion.task, title: event.target.value } })} className="rounded-xl border border-line px-3 py-2.5 text-sm sm:col-span-3" /><input type="date" value={suggestion.task.dueDate ?? ""} onChange={(event) => update({ task: { ...suggestion.task, dueDate: event.target.value || undefined } })} className="rounded-xl border border-line px-3 py-2.5 text-sm" /><select value={suggestion.task.importance} onChange={(event) => update({ task: { ...suggestion.task, importance: event.target.value as TaskImportance } })} className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm">{TASK_IMPORTANCE.map((item) => <option key={item}>{item}</option>)}</select></div>}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2"><Button onClick={onConfirm} disabled={pending}><Check size={16} />저장{suggestion.task.needed ? " — 기록 + 업무" : " — 기록"}</Button><Button variant="secondary" onClick={onRedo} disabled={pending}>다시 입력</Button><span className="text-[11px] text-stone">AI는 제안만 하며 자동 실행하지 않습니다.</span></div>
    </div>
  );
}
