"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Search, UserPlus } from "lucide-react";
import { useAppData } from "@/components/providers/app-data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { matchesStudentSearch } from "@/lib/domain/search";
import { commitRoster } from "@/app/actions";

export function StudentsView() {
  const app = useAppData();
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("전체");
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [number, setNumber] = useState(app.students.length + 1);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const tags = ["전체", ...Array.from(new Set(app.students.flatMap((student) => student.tags)))];

  const filtered = useMemo(() => app.students.filter((student) =>
    matchesStudentSearch(student.name, student.number, query) && (tag === "전체" || student.tags.includes(tag)),
  ), [app.students, query, tag]);

  const addStudent = () => {
    if (!name.trim() || number < 1) return;
    if (app.students.some((student) => student.number === number)) return setMessage("이미 사용 중인 번호입니다.");
    startTransition(async () => {
      const result = await commitRoster({
        rows: [{ rowNumber: 1, academicYear: app.workspace.academicYear, grade: app.workspace.grade, className: app.workspace.className, number, name: name.trim() }],
        idempotencyKey: crypto.randomUUID(),
      });
      if (!result.ok || !result.data) return setMessage(result.error ?? "학생 추가에 실패했습니다.");
      app.mergeRoster(result.data);
      setName(""); setNumber(number + 1); setMessage(""); setAddOpen(false);
    });
  };

  return (
    <div className="app-page">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="eyebrow">{app.workspace.academicYear}학년도 · 담임반</div><h1 className="page-title">{app.workspace.grade}학년 {app.workspace.className}반 <span className="font-normal text-steel">· {app.students.length}명</span></h1></div><Button variant="secondary" onClick={() => setAddOpen(true)}><UserPlus size={16} />학생 추가</Button></div>
      <div className="mt-7 flex flex-wrap items-center gap-3"><label className="relative w-full sm:w-80">{/* impeccable-waiver: text-stone(3.07:1)은 장식 아이콘 전용. 텍스트 용도는 전부 steel로 승격됨. */}<Search className="absolute top-1/2 left-3.5 -translate-y-1/2 text-stone" size={16} /><input aria-label="학생 검색" value={query} onChange={(event) => setQuery(event.target.value)} className="w-full rounded-full border border-line py-2.5 pr-4 pl-10 text-sm" placeholder="이름·번호·초성 검색" /></label><div className="flex flex-wrap gap-1.5">{tags.map((item) => <button key={item} onClick={() => setTag(item)} className={`rounded-full px-3.5 py-2 text-xs font-bold ${tag === item ? "bg-deep text-white" : "bg-soft text-steel"}`}>{item}</button>)}</div></div>
      {filtered.length ? <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((student) => {
        const openTasks = app.tasks.filter((task) => task.status !== "완료" && task.studentIds.includes(student.id)).length;
        const lastRecord = app.records.find((record) => record.studentIds.includes(student.id));
        return <Link key={student.id} href={`/students/${student.id}`} className="surface-card group p-5 transition hover:border-steel hover:bg-soft"><div className="flex items-center justify-between"><span className="text-xs font-bold text-steel">{student.number}번</span>{openTasks > 0 && <Badge tone="critical">업무 {openTasks}</Badge>}</div><div className="mt-2 text-lg font-bold tracking-tight text-deep">{app.displayName(student)}</div><div className="mt-3 flex min-h-6 flex-wrap gap-1">{student.tags.map((item) => <Badge key={item}>{item}</Badge>)}</div><div className="mt-3 truncate text-xs text-steel">{lastRecord?.summary ?? "아직 기록 없음"}</div></Link>;
      })}</div> : <div className="surface-card mt-8 py-20 text-center"><div className="text-lg font-bold text-deep">조건에 맞는 학생이 없습니다</div><p className="mt-2 text-sm text-steel">검색어 또는 태그 필터를 바꿔보세요.</p></div>}

      <Modal open={addOpen} onOpenChange={setAddOpen} title="학생 추가" description="명렬 업로드 후 누락된 학생을 직접 추가할 수 있습니다." width="max-w-md"><div className="space-y-4"><label className="block text-xs font-bold text-steel">번호<input type="number" min={1} value={number} onChange={(event) => setNumber(Number(event.target.value))} className="mt-2 w-full rounded-xl border border-line px-3 py-2.5 text-sm font-normal text-ink" /></label><label className="block text-xs font-bold text-steel">성명<input value={name} onChange={(event) => setName(event.target.value.slice(0, 30))} className="mt-2 w-full rounded-xl border border-line px-3 py-2.5 text-sm font-normal text-ink" /></label>{message && <div role="alert" className="text-xs font-semibold text-critical">{message}</div>}<Button onClick={addStudent} disabled={pending}>{pending ? "추가 중…" : "추가"}</Button></div></Modal>
    </div>
  );
}
