"use client";

import Link from "next/link";
import { type FormEvent, useMemo, useRef, useState, useTransition } from "react";
import { CheckCircle2, Plus, Search, Trash2, UserPlus, Users } from "lucide-react";
import { commitRoster } from "@/app/actions";
import { useAppData } from "@/components/providers/app-data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  hasManualStudentDraftIssues,
  nextAvailableStudentNumber,
  parseManualStudentNumber,
  type ManualStudentDraft,
  validateManualStudentDrafts,
} from "@/lib/domain/manual-roster";
import { matchesStudentSearch } from "@/lib/domain/search";

const fieldClassName = "mt-2 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-normal text-ink outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 aria-invalid:border-critical aria-invalid:ring-critical/10";

function classLabel(grade: number, className: string) {
  const normalizedClassName = className.trim();
  return `${grade}학년 ${normalizedClassName}${normalizedClassName.endsWith("반") ? "" : "반"}`;
}

export function StudentsView() {
  const app = useAppData();
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("전체");
  const [addOpen, setAddOpen] = useState(false);
  const [targetGrade, setTargetGrade] = useState(app.workspace.grade > 0 ? app.workspace.grade : 1);
  const [targetClassName, setTargetClassName] = useState(app.workspace.className);
  const [draftName, setDraftName] = useState("");
  const [draftNumber, setDraftNumber] = useState(() => String(nextAvailableStudentNumber(
    app.students.map((student) => student.number),
    [],
  )));
  const [queuedStudents, setQueuedStudents] = useState<ManualStudentDraft[]>([]);
  const [entryMessage, setEntryMessage] = useState("");
  const [message, setMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const nameInputRef = useRef<HTMLInputElement>(null);

  const existingNumbers = useMemo(
    () => app.students.map((student) => student.number),
    [app.students],
  );
  const queueIssues = useMemo(
    () => validateManualStudentDrafts(queuedStudents, existingNumbers),
    [existingNumbers, queuedStudents],
  );
  const queueHasIssues = hasManualStudentDraftIssues(queueIssues);
  const hasActiveClass = Boolean(
    app.workspace.activeClassId
    && app.workspace.grade > 0
    && app.workspace.className.trim(),
  );
  const tags = ["전체", ...Array.from(new Set(app.students.flatMap((student) => student.tags)))];

  const filtered = useMemo(() => app.students.filter((student) =>
    matchesStudentSearch(student.name, student.number, query) && (tag === "전체" || student.tags.includes(tag)),
  ), [app.students, query, tag]);

  const openAddModal = () => {
    setMessage("");
    setEntryMessage("");
    setSuccessMessage("");
    if (!queuedStudents.length) {
      setTargetGrade(app.workspace.grade > 0 ? app.workspace.grade : 1);
      setTargetClassName(app.workspace.className);
      setDraftNumber(String(nextAvailableStudentNumber(existingNumbers, [])));
    }
    setAddOpen(true);
  };

  const queueStudent = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    const candidate: ManualStudentDraft = {
      id: crypto.randomUUID(),
      number: draftNumber,
      name: draftName,
    };
    const nextQueue = [...queuedStudents, candidate];
    const candidateIssue = validateManualStudentDrafts(nextQueue, existingNumbers).get(candidate.id);
    const issueMessage = candidateIssue?.number ?? candidateIssue?.name;
    if (issueMessage) return setEntryMessage(issueMessage);

    setQueuedStudents(nextQueue);
    setDraftName("");
    setDraftNumber(String(nextAvailableStudentNumber(existingNumbers, nextQueue)));
    setEntryMessage("");
    queueMicrotask(() => nameInputRef.current?.focus());
  };

  const updateQueuedStudent = (id: string, patch: Partial<ManualStudentDraft>) => {
    setQueuedStudents((current) => current.map((student) => (
      student.id === id ? { ...student, ...patch } : student
    )));
    setMessage("");
  };

  const removeQueuedStudent = (id: string) => {
    const nextQueue = queuedStudents.filter((student) => student.id !== id);
    setQueuedStudents(nextQueue);
    setDraftNumber(String(nextAvailableStudentNumber(existingNumbers, nextQueue)));
    setMessage("");
  };

  const clearQueue = () => {
    setQueuedStudents([]);
    setDraftName("");
    setDraftNumber(String(nextAvailableStudentNumber(existingNumbers, [])));
    setEntryMessage("");
    setMessage("");
  };

  const registerQueuedStudents = () => {
    setMessage("");
    if (!queuedStudents.length) return setMessage("등록 대기 목록에 학생을 먼저 추가하세요.");
    if (queueHasIssues) return setMessage("표시된 번호 또는 성명 오류를 수정하세요.");

    const grade = hasActiveClass ? app.workspace.grade : targetGrade;
    const targetClass = hasActiveClass ? app.workspace.className : targetClassName.trim();
    if (!Number.isInteger(grade) || grade < 1 || grade > 6 || !targetClass) {
      return setMessage("등록할 학년과 반을 확인하세요.");
    }

    startTransition(async () => {
      const result = await commitRoster({
        rows: queuedStudents.map((student, index) => ({
          rowNumber: index + 1,
          academicYear: app.workspace.academicYear,
          grade,
          className: targetClass,
          number: parseManualStudentNumber(student.number)!,
          name: student.name.trim(),
        })),
        idempotencyKey: crypto.randomUUID(),
      });
      if (!result.ok || !result.data) {
        return setMessage(result.error ?? "학생 등록에 실패했습니다.");
      }

      app.mergeRoster(result.data);
      const imported = result.data.imported;
      const nextExistingNumbers = [
        ...existingNumbers,
        ...result.data.students.map((student) => student.number),
      ];
      setQueuedStudents([]);
      setDraftName("");
      setDraftNumber(String(nextAvailableStudentNumber(nextExistingNumbers, [])));
      setEntryMessage("");
      setMessage("");
      setAddOpen(false);
      setSuccessMessage(`${imported}명의 학생을 등록했습니다.`);
    });
  };

  const heading = hasActiveClass
    ? classLabel(app.workspace.grade, app.workspace.className)
    : "담임 학급을 등록해 주세요";

  return (
    <div className="app-page">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">{app.workspace.academicYear}학년도 · 담임반</div>
          <h1 className="page-title">{heading} <span className="font-normal text-steel">· {app.students.length}명</span></h1>
        </div>
        <Button variant="secondary" onClick={openAddModal}><UserPlus size={16} />학생 추가</Button>
      </div>

      {successMessage && (
        <div role="status" className="mt-5 flex items-center gap-2 rounded-xl bg-tint-success px-4 py-3 text-sm font-semibold text-on-success">
          <CheckCircle2 size={17} />{successMessage}
        </div>
      )}

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <label className="relative w-full sm:w-80">{/* impeccable-waiver: text-stone(3.07:1)은 장식 아이콘 전용. 텍스트 용도는 전부 steel로 승격됨. */}<Search className="absolute top-1/2 left-3.5 -translate-y-1/2 text-stone" size={16} /><input aria-label="학생 검색" value={query} onChange={(event) => setQuery(event.target.value)} className="w-full rounded-full border border-line py-2.5 pr-4 pl-10 text-sm" placeholder="이름·번호·초성 검색" /></label>
        <div className="flex flex-wrap gap-1.5">{tags.map((item) => <button key={item} onClick={() => setTag(item)} className={`rounded-full px-3.5 py-2 text-xs font-bold ${tag === item ? "bg-deep text-white" : "bg-soft text-steel"}`}>{item}</button>)}</div>
      </div>

      {filtered.length ? <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((student) => {
        const openTasks = app.tasks.filter((task) => task.status !== "완료" && task.studentIds.includes(student.id)).length;
        const lastRecord = app.records.find((record) => record.studentIds.includes(student.id));
        return <Link key={student.id} href={`/students/${student.id}`} className="surface-card group p-5 transition hover:border-steel hover:bg-soft"><div className="flex items-center justify-between"><span className="text-xs font-bold text-steel">{student.number}번</span>{openTasks > 0 && <Badge tone="critical">업무 {openTasks}</Badge>}</div><div className="mt-2 text-lg font-bold tracking-tight text-deep">{app.displayName(student)}</div><div className="mt-3 flex min-h-6 flex-wrap gap-1">{student.tags.map((item) => <Badge key={item}>{item}</Badge>)}</div><div className="mt-3 truncate text-xs text-steel">{lastRecord?.summary ?? "아직 기록 없음"}</div></Link>;
      })}</div> : <div className="surface-card mt-8 py-20 text-center"><div className="text-lg font-bold text-deep">조건에 맞는 학생이 없습니다</div><p className="mt-2 text-sm text-steel">검색어 또는 태그 필터를 바꿔보세요.</p></div>}

      <Modal
        open={addOpen}
        onOpenChange={(open) => {
          if (open) openAddModal();
          else if (!pending) setAddOpen(false);
        }}
        title="학생 추가"
        description="학생을 대기 목록에 연속으로 추가한 뒤 한 번에 등록합니다."
        width="max-w-2xl"
      >
        <div className="space-y-5">
          {hasActiveClass ? (
            <section className="flex items-center gap-3 rounded-2xl bg-soft px-4 py-3.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-deep"><Users size={17} /></span>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-steel">등록 학급</div>
                <div className="mt-0.5 text-sm font-bold text-deep">{app.workspace.academicYear}학년도 · {classLabel(app.workspace.grade, app.workspace.className)}</div>
              </div>
              <Badge>{app.students.length}명 재학</Badge>
            </section>
          ) : (
            <section className="rounded-2xl border border-line bg-soft p-4">
              <div className="text-sm font-bold text-deep">등록할 학급</div>
              <p className="mt-1 text-xs leading-5 text-steel">첫 학생 등록과 함께 담임 학급이 생성됩니다.</p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <label className="block text-xs font-bold text-steel">학년
                  <select aria-label="학년" value={targetGrade} onChange={(event) => { setTargetGrade(Number(event.target.value)); setMessage(""); }} className={fieldClassName}>
                    {[1, 2, 3, 4, 5, 6].map((grade) => <option key={grade} value={grade}>{grade}학년</option>)}
                  </select>
                </label>
                <label className="block text-xs font-bold text-steel">반
                  <input aria-label="반" autoFocus value={targetClassName} maxLength={20} onChange={(event) => { setTargetClassName(event.target.value); setMessage(""); }} className={fieldClassName} placeholder="예: 2" />
                </label>
              </div>
            </section>
          )}

          <form onSubmit={queueStudent} className="rounded-2xl border border-line p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-deep">학생 한 명씩 추가</h2>
                <p className="mt-1 text-xs leading-5 text-steel">성명 입력 후 Enter를 누르면 다음 빈 번호가 자동으로 준비됩니다.</p>
              </div>
              <span className="text-[11px] font-semibold text-steel">아직 서버에 저장되지 않습니다</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-[112px_minmax(0,1fr)_auto] sm:items-end">
              <label className="block text-xs font-bold text-steel">번호
                <input aria-label="추가할 학생 번호" type="number" min={1} value={draftNumber} onChange={(event) => { setDraftNumber(event.target.value); setEntryMessage(""); }} className={fieldClassName} />
              </label>
              <label className="block text-xs font-bold text-steel">성명
                <input ref={nameInputRef} aria-label="추가할 학생 성명" autoFocus={hasActiveClass} value={draftName} maxLength={30} onChange={(event) => { setDraftName(event.target.value); setEntryMessage(""); }} className={fieldClassName} placeholder="학생 이름" />
              </label>
              <Button type="submit" disabled={pending} className="w-full sm:w-auto"><Plus size={15} />목록에 추가</Button>
            </div>
            {entryMessage && <div role="alert" className="mt-3 text-xs font-semibold text-critical">{entryMessage}</div>}
          </form>

          <section aria-labelledby="queued-students-title">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 id="queued-students-title" className="text-sm font-bold text-deep">등록 대기</h2>
                <Badge tone={queueHasIssues ? "critical" : queuedStudents.length ? "success" : undefined}>{queuedStudents.length}명</Badge>
              </div>
              {queuedStudents.length > 0 && <button type="button" disabled={pending} onClick={clearQueue} className="text-xs font-semibold text-steel hover:text-deep disabled:opacity-45">목록 비우기</button>}
            </div>

            {queuedStudents.length ? (
              <div role="list" className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line">
                {queuedStudents.map((student, index) => {
                  const issue = queueIssues.get(student.id);
                  const issueMessage = issue?.number ?? issue?.name;
                  const issueId = `queued-student-${student.id}-issue`;
                  return (
                    <div role="listitem" key={student.id} className={`grid grid-cols-[88px_minmax(0,1fr)_40px] gap-2 px-3 py-3 sm:grid-cols-[28px_100px_minmax(0,1fr)_40px] sm:items-start ${issueMessage ? "bg-tint-critical" : "bg-white"}`}>
                      <span className="hidden h-8 w-7 place-items-center self-center rounded-full bg-soft text-[11px] font-bold text-steel sm:grid">{index + 1}</span>
                      <label className="block">
                        <span className="sr-only">{index + 1}번째 학생 번호</span>
                        <input aria-label={`${index + 1}번째 학생 번호`} aria-invalid={Boolean(issue?.number)} aria-describedby={issueMessage ? issueId : undefined} type="number" min={1} value={student.number} onChange={(event) => updateQueuedStudent(student.id, { number: event.target.value })} className="w-full rounded-lg border border-line bg-white px-2.5 py-2 text-sm text-ink outline-none focus:border-primary aria-invalid:border-critical" />
                      </label>
                      <label className="block">
                        <span className="sr-only">{index + 1}번째 학생 성명</span>
                        <input aria-label={`${index + 1}번째 학생 성명`} aria-invalid={Boolean(issue?.name)} aria-describedby={issueMessage ? issueId : undefined} value={student.name} maxLength={30} onChange={(event) => updateQueuedStudent(student.id, { name: event.target.value })} className="w-full rounded-lg border border-line bg-white px-2.5 py-2 text-sm font-semibold text-ink outline-none focus:border-primary aria-invalid:border-critical" />
                      </label>
                      <button type="button" disabled={pending} onClick={() => removeQueuedStudent(student.id)} aria-label={`${student.name.trim() || `${index + 1}번째 학생`} 대기 목록에서 삭제`} className="grid h-9 w-9 place-items-center rounded-full text-steel hover:bg-soft hover:text-critical disabled:opacity-45"><Trash2 size={16} /></button>
                      {issueMessage && <div id={issueId} role="alert" className="col-span-3 text-[11px] font-semibold text-critical sm:col-start-2 sm:col-span-3">{issueMessage}</div>}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-3 rounded-2xl border border-dashed border-line px-5 py-8 text-center">
                <Users className="mx-auto text-stone" size={24} />
                <p className="mt-2 text-sm font-semibold text-deep">아직 추가된 학생이 없습니다</p>
                <p className="mt-1 text-xs text-steel">위 입력란에서 번호와 성명을 추가해 주세요.</p>
              </div>
            )}
          </section>

          {message && <div role="alert" className="rounded-xl bg-tint-critical px-4 py-3 text-xs font-semibold text-critical">{message}</div>}

          <div className="flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Button variant="secondary" onClick={() => setAddOpen(false)} disabled={pending}>닫기</Button>
            <Button onClick={registerQueuedStudents} disabled={pending || !queuedStudents.length}>{pending ? "등록 중…" : `${queuedStudents.length}명 최종 등록`}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
