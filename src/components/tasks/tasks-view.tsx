"use client";

import { useMemo, useState, useTransition } from "react";
import { ChevronDown, ChevronUp, Plus, SlidersHorizontal } from "lucide-react";
import { createTask, setTaskCheckItem, transitionTask } from "@/app/actions";
import { useAppData } from "@/components/providers/app-data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ImportanceMark } from "@/components/ui/importance-mark";
import { Modal } from "@/components/ui/modal";
import { daysFromToday, formatKoreanDate, nowSeoulIso, todaySeoul } from "@/lib/domain/date";
import { matchesStudentSearch } from "@/lib/domain/search";
import { TASK_IMPORTANCE, TASK_SCOPES, TASK_STATUSES, type TaskImportance, type TaskScope, type TaskStatus } from "@/lib/domain/types";

export function TasksView() {
  const app = useAppData();
  const [categoryFilter, setCategoryFilter] = useState("전체");
  const [statusFilter, setStatusFilter] = useState("전체");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [, startTransition] = useTransition();

  const rows = useMemo(() => app.tasks
    .filter((task) => categoryFilter === "전체" || (categoryFilter === "담임업무" ? task.scope !== "부서" : task.scope === "부서"))
    .filter((task) => statusFilter === "전체" || (statusFilter === "대기 중" ? task.status.includes("대기") : task.status === statusFilter))
    .sort((a, b) => {
      if (a.status === "완료" && b.status !== "완료") return 1;
      if (a.status !== "완료" && b.status === "완료") return -1;
      return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");
    }), [app.tasks, categoryFilter, statusFilter]);

  const filterCount = Number(categoryFilter !== "전체") + Number(statusFilter !== "전체");
  const resetFilters = () => { setCategoryFilter("전체"); setStatusFilter("전체"); };

  const changeStatus = (taskId: string, status: TaskStatus) => {
    startTransition(async () => {
      const result = await transitionTask(taskId, status);
      if (!result.ok) return setActionMessage(result.error ?? "상태를 저장하지 못했습니다.");
      const current = app.tasks.find((task) => task.id === taskId);
      if (result.data) app.upsertTask(result.data);
      else if (current) app.upsertTask({ ...current, status, statusChangedAt: nowSeoulIso() });
      setActionMessage("");
    });
  };

  const toggleCheckItem = (taskId: string, studentId: string, done: boolean) => {
    startTransition(async () => {
      const result = await setTaskCheckItem(taskId, studentId, !done);
      if (!result.ok) return setActionMessage(result.error ?? "체크 항목을 저장하지 못했습니다.");
      const current = app.tasks.find((task) => task.id === taskId);
      if (result.data) app.upsertTask(result.data);
      else if (current) app.upsertTask({
        ...current,
        checklist: current.checklist?.map((item) => item.studentId === studentId
          ? { ...item, done: !done, completedAt: !done ? nowSeoulIso() : undefined }
          : item),
      });
      setActionMessage("");
    });
  };

  return (
    <div className="app-page">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="eyebrow">마감일순 · 완료 포함 {app.tasks.length}건</div><h1 className="page-title">업무</h1></div><Button onClick={() => setNewOpen(true)}><Plus size={16} />새 업무</Button></div>
      {/* 필터 8개가 2단으로 항상 펼쳐져 있어, 화면을 열 때마다 "거르는 일"이
          "하는 일"보다 먼저 눈에 들어왔다. 기본은 접어 둔다. 다만 필터가 걸린 채
          접히면 목록이 왜 짧은지 알 수 없으므로, 접힌 상태에서는 적용된 필터를
          칩으로 노출하고 초기화 경로를 함께 둔다. 표시 건수도 항상 보인다. */}
      <div className="mt-7">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-soft px-3.5 py-2 text-xs font-bold text-steel hover:text-deep"
          >
            <SlidersHorizontal size={13} />필터{filterCount > 0 && ` ${filterCount}`}
            {filtersOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
          {!filtersOpen && filterCount > 0 && (
            <div role="group" aria-label="적용된 필터" className="flex flex-wrap items-center gap-2">
              {categoryFilter !== "전체" && <Badge tone="blue">{categoryFilter}</Badge>}
              {statusFilter !== "전체" && <Badge tone="blue">{statusFilter}</Badge>}
              <button onClick={resetFilters} className="cursor-pointer rounded-full px-2.5 py-1.5 text-xs font-semibold text-primary-deep hover:bg-tint-blue">초기화</button>
            </div>
          )}
          <span className="ml-auto text-xs text-steel">{rows.length}건 표시</span>
        </div>

        {filtersOpen && (
          <div className="mt-3 space-y-3 rounded-2xl bg-soft p-4">
            <FilterRow label="범위" options={["전체", "담임업무", "부서업무"]} value={categoryFilter} onChange={setCategoryFilter} />
            <FilterRow label="상태" options={["전체", "할 일", "진행 중", "대기 중", "완료"]} value={statusFilter} onChange={setStatusFilter} />
          </div>
        )}
      </div>
      {!rows.length && <div className="surface-card mt-5 py-16 text-center">
        <div className="text-lg font-bold text-deep">{app.tasks.length ? "조건에 맞는 업무가 없습니다" : "아직 업무가 없습니다"}</div>
        <p className="mt-2 text-sm text-steel">{app.tasks.length ? "범위 또는 상태 필터를 바꿔보세요." : "기록을 남길 때 후속업무를 함께 만들거나, 여기서 직접 추가할 수 있습니다."}</p>
        {app.tasks.length
          ? <Button className="mt-5" variant="secondary" onClick={resetFilters}>필터 초기화</Button>
          : <Button className="mt-5" onClick={() => setNewOpen(true)}><Plus size={16} />새 업무</Button>}
      </div>}
      <div className={rows.length ? "mt-5 border-t border-line" : undefined}>{rows.map((task) => {
        const isExpanded = expanded === task.id;
        const done = task.status === "완료";
        const studentNames = task.studentIds.map((id) => { const student = app.students.find((item) => item.id === id); return student ? app.displayName(student) : ""; }).filter(Boolean).join(", ");
        const checklistDone = task.checklist?.filter((item) => item.done).length ?? 0;
        return <div key={task.id} className="border-b border-line"><div className="flex flex-wrap items-center gap-3 px-1 py-4"><button onClick={() => changeStatus(task.id, done ? "할 일" : "완료")} className={`grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-full border-2 ${done ? "border-on-success bg-on-success text-white" : "border-steel bg-white"}`} aria-pressed={done} aria-label={done ? "완료 취소" : "완료 처리"}>{done && "✓"}</button><ImportanceMark importance={task.importance} /><div className="min-w-52 flex-1"><div className="flex flex-wrap items-center gap-2"><span className={`text-sm font-bold ${done ? "text-steel line-through" : "text-deep"}`}>{task.title}</span><Badge tone={task.scope === "부서" ? "purple" : "neutral"}>{task.scope === "부서" ? "부서업무" : "담임업무"}</Badge><Badge>{task.category}</Badge></div><button disabled={!task.checklist} onClick={() => task.checklist && setExpanded(isExpanded ? null : task.id)} className="mt-1 flex items-center gap-1 text-xs font-semibold text-primary-deep disabled:cursor-default disabled:text-steel">{task.scope === "학급 전체" ? `학급 전체 · 제출 ${checklistDone}/${task.checklist?.length ?? 0}` : task.scope === "부서" ? "학생 무관" : studentNames}{task.checklist && (isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />)}</button></div><div className={`w-32 text-right text-xs font-bold ${!done && task.dueDate && daysFromToday(task.dueDate) < 0 ? "text-critical" : "text-steel"}`}>{formatKoreanDate(task.dueDate)}{!done && task.dueDate && daysFromToday(task.dueDate) < 0 ? " · 지연" : ""}</div><select aria-label={`${task.title} 상태`} value={task.status} onChange={(event) => changeStatus(task.id, event.target.value as TaskStatus)} className="rounded-full border-0 bg-soft px-3 py-2 text-xs font-bold text-ink">{TASK_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></div>{isExpanded && task.checklist && <div className="pb-5 pl-12"><div className="mb-2 text-[11px] font-bold text-steel">학생별 제출 체크리스트</div><div className="flex flex-wrap gap-1.5">{task.checklist.map((item) => { const student = app.students.find((entry) => entry.id === item.studentId); if (!student) return null; return <button key={item.studentId} onClick={() => toggleCheckItem(task.id, item.studentId, item.done)} className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${item.done ? "bg-tint-success text-on-success" : "bg-soft text-steel"}`} aria-pressed={item.done}>{student.number} {app.displayName(student)} {item.done ? "✓" : ""}</button>; })}</div></div>}</div>;
      })}</div>
      {actionMessage && <div role="alert" className="mt-4 text-xs font-semibold text-critical">{actionMessage}</div>}
      <Modal open={newOpen} onOpenChange={setNewOpen} title="새 업무" description="학생·학급 전체·부서 범위의 업무를 직접 만듭니다."><NewTaskForm onSaved={() => setNewOpen(false)} /></Modal>
    </div>
  );
}

function FilterRow({ label, options, value, onChange }: {
  label: string;
  options: string[];
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 w-8 shrink-0 text-[11px] font-bold text-steel">{label}</span>
      {options.map((item) => (
        <button
          key={item}
          onClick={() => onChange(item)}
          aria-pressed={value === item}
          className={`cursor-pointer rounded-full px-3.5 py-2 text-xs font-bold ${value === item ? "bg-deep text-white" : "bg-white text-steel hover:text-deep"}`}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

function NewTaskForm({ onSaved }: { onSaved: () => void }) {
  const app = useAppData();
  const [title, setTitle] = useState("");
  const [scope, setScope] = useState<TaskScope>("학생");
  const [category, setCategory] = useState("담임");
  const [dueDate, setDueDate] = useState(todaySeoul());
  const [importance, setImportance] = useState<TaskImportance>("보통");
  const [studentIds, setStudentIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const filtered = app.students.filter((student) => matchesStudentSearch(student.name, student.number, query));

  const submit = () => {
    if (!title.trim()) return setMessage("업무 제목을 입력하세요.");
    if (scope === "학생" && !studentIds.length) return setMessage("학생을 1명 이상 선택하세요.");
    startTransition(async () => {
      const result = await createTask({
        title,
        scope,
        studentIds,
        classStudentIds: scope === "학급 전체" ? app.students.map((student) => student.id) : undefined,
        category,
        dueDate: dueDate || undefined,
        status: "할 일",
        importance,
        idempotencyKey: crypto.randomUUID(),
      });
      if (!result.ok || !result.data) return setMessage(result.error ?? "업무 생성에 실패했습니다.");
      app.upsertTask(result.data);
      onSaved();
    });
  };
  return <div className="space-y-4"><label className="block text-xs font-bold text-steel">업무 제목<input value={title} onChange={(event) => setTitle(event.target.value.slice(0, 80))} className="mt-2 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm font-normal text-ink" placeholder="예: 수행평가 재제출 확인" /></label><div className="grid gap-3 sm:grid-cols-3"><label className="text-xs font-bold text-steel">범위<select value={scope} onChange={(event) => { setScope(event.target.value as TaskScope); setStudentIds([]); }} className="mt-2 block w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-normal text-ink">{TASK_SCOPES.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-xs font-bold text-steel">유형<input value={category} onChange={(event) => setCategory(event.target.value)} className="mt-2 block w-full rounded-xl border border-line px-3 py-2.5 text-sm font-normal text-ink" /></label><label className="text-xs font-bold text-steel">기한<input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="mt-2 block w-full rounded-xl border border-line px-3 py-2.5 text-sm font-normal text-ink" /></label></div>{scope === "학생" && <div><input value={query} onChange={(event) => setQuery(event.target.value)} className="w-full rounded-xl border border-line px-3 py-2 text-sm" placeholder="학생 검색" /><div className="mt-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">{filtered.map((student) => { const active = studentIds.includes(student.id); return <button key={student.id} onClick={() => setStudentIds((current) => current.includes(student.id) ? current.filter((id) => id !== student.id) : [...current, student.id])} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${active ? "bg-blue-50 text-primary-deep ring-1 ring-primary" : "bg-soft text-steel"}`}>{student.number} {app.displayName(student)}</button>; })}</div></div>}<div><div className="mb-2 text-xs font-bold text-steel">중요도</div><div className="flex gap-2">{TASK_IMPORTANCE.map((item) => <button key={item} onClick={() => setImportance(item)} className={`rounded-full px-3.5 py-2 text-xs font-bold ${importance === item ? "bg-deep text-white" : "bg-soft text-steel"}`}>{item}</button>)}</div></div>{message && <div className="text-xs font-semibold text-critical">{message}</div>}<Button onClick={submit} disabled={pending}>{pending ? "저장 중…" : "업무 만들기"}</Button></div>;
}
