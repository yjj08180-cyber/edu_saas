"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import { useAppData } from "@/components/providers/app-data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { RecordComposer } from "@/components/records/record-composer";
import { formatKoreanDate, formatKoreanDateTime } from "@/lib/domain/date";

export function StudentDetail({ studentId }: { studentId: string }) {
  const app = useAppData();
  const [recordOpen, setRecordOpen] = useState(false);
  const [filter, setFilter] = useState("전체");
  const student = app.students.find((item) => item.id === studentId);
  if (!student) return <div className="app-page"><div className="surface-card p-10 text-center text-steel">학생을 찾을 수 없습니다.</div></div>;
  const records = app.records.filter((record) => record.studentIds.includes(studentId) && (filter === "전체" || record.category === filter));
  const tasks = app.tasks.filter((task) => task.status !== "완료" && task.studentIds.includes(studentId));
  const categories = ["전체", ...Array.from(new Set(app.records.filter((record) => record.studentIds.includes(studentId)).map((record) => record.category)))];
  return (
    <div className="app-page">
      <Link href="/students" className="inline-flex items-center gap-1.5 text-sm font-semibold text-steel hover:text-deep"><ArrowLeft size={15} />학생 목록</Link>
      <section className="surface-card mt-5 flex flex-wrap items-center gap-5 p-6 sm:p-8"><div className="grid h-16 w-16 place-items-center rounded-full bg-soft text-2xl font-bold text-deep">{app.displayName(student)[0]}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-baseline gap-3"><h1 className="text-3xl font-bold tracking-tight text-deep">{app.displayName(student)}</h1><span className="text-sm text-steel">{student.grade}학년 {student.className}반 {student.number}번</span></div><div className="mt-2 flex flex-wrap gap-1.5">{student.tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}</div></div>{tasks.length > 0 && <Badge tone="critical">미완료 업무 {tasks.length}</Badge>}<Button onClick={() => setRecordOpen(true)}><Plus size={16} />기록 남기기</Button></section>
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1fr_310px]">
        <section><div className="mb-4 flex flex-wrap gap-1.5">{categories.map((item) => <button key={item} onClick={() => setFilter(item)} className={`rounded-full px-3.5 py-2 text-xs font-bold ${filter === item ? "bg-deep text-white" : "bg-soft text-steel"}`}>{item} {item === "전체" ? app.records.filter((record) => record.studentIds.includes(studentId)).length : app.records.filter((record) => record.studentIds.includes(studentId) && record.category === item).length}</button>)}</div>{records.length ? <div>{records.map((record) => { const task = app.tasks.find((item) => item.id === record.taskId || item.sourceRecordId === record.id); return <article key={record.id} className="grid grid-cols-[82px_1fr] gap-4 border-t border-line py-5"><time className="pt-1 text-[11px] text-stone">{formatKoreanDateTime(record.occurredAt)}</time><div><div className="flex gap-2"><Badge>{record.category}</Badge>{record.reviewStatus !== "확정" && <Badge tone="purple">{record.reviewStatus}</Badge>}</div><p className="mt-2 text-sm leading-6 text-ink">{record.summary}</p>{record.rawText !== record.summary && <details className="mt-2 text-xs text-steel"><summary className="cursor-pointer font-semibold">원문 보기</summary><p className="mt-1 leading-5">{record.rawText}</p></details>}{task && <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-soft px-3.5 py-2.5"><span className="text-xs font-bold text-deep">{task.title}</span><span className="ml-auto text-[11px] text-steel">{formatKoreanDate(task.dueDate)}</span><Badge tone={task.status === "완료" ? "success" : "attention"}>{task.status}</Badge></div>}</div></article>; })}</div> : <div className="surface-card py-16 text-center text-sm text-steel">아직 기록이 없습니다.</div>}</section>
        <aside className="space-y-4"><div className="surface-card p-5"><h2 className="text-sm font-bold text-deep">미완료 업무</h2>{tasks.length ? tasks.map((task) => <div key={task.id} className="border-t border-line py-3 first:mt-2"><div className="text-sm font-semibold text-deep">{task.title}</div><div className="mt-1 text-xs text-steel">{formatKoreanDate(task.dueDate)} · {task.status}</div></div>) : <div className="mt-3 text-xs text-steel">미완료 업무가 없습니다.</div>}</div><div className="surface-card p-5"><h2 className="text-sm font-bold text-deep">학적</h2><div className="mt-3 text-xs leading-7 text-steel">학년도 <b className="text-ink">{app.workspace.academicYear}</b><br />학년·반·번호 <b className="text-ink">{student.grade}-{student.className}-{student.number}</b><br />기록 수 <b className="text-ink">{records.length}건</b></div></div></aside>
      </div>
      <Modal open={recordOpen} onOpenChange={setRecordOpen} title={`${app.displayName(student)} 기록 남기기`}><RecordComposer contextStudentId={student.id} onSaved={() => setRecordOpen(false)} /></Modal>
    </div>
  );
}
