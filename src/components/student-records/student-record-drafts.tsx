"use client";

import { useMemo, useState, useTransition } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  LoaderCircle,
  Plus,
  X,
} from "lucide-react";
import { createClassSubject, saveStudentRecordDraft } from "@/app/(app)/student-records/actions";
import { useAppData } from "@/components/providers/app-data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { findNonObservationalSentences, findRealNames, koreanByteLength } from "@/lib/domain/record-draft";
import { formatKoreanDate } from "@/lib/domain/date";
import type {
  ClassSubject,
  DraftEnrollment,
  StudentRecordDraft,
  StudentRecordDraftBlock,
  StudentRecordWorkspace,
} from "@/lib/domain/types";

type DraftDisplayStatus = "확정" | "초안" | "미작성" | "전출" | "비활성";

function draftKey(enrollmentId: string, classSubjectId: string) {
  return `${enrollmentId}:${classSubjectId}`;
}

function emptyDraft(enrollmentId: string, classSubjectId: string): StudentRecordDraft {
  return {
    classSubjectId,
    enrollmentId,
    observation: "",
    achievementStandard: "",
    teacherRequest: "",
    status: "draft",
    version: 0,
    blocks: [],
  };
}

function statusLabel(enrollment: DraftEnrollment, draft?: StudentRecordDraft): DraftDisplayStatus {
  if (enrollment.status === "transferred") return "전출";
  if (enrollment.status === "inactive") return "비활성";
  if (!draft) return "미작성";
  return draft.status === "confirmed" ? "확정" : "초안";
}

export function StudentRecordDrafts({ initialData }: { initialData: StudentRecordWorkspace }) {
  const app = useAppData();
  const [workspace, setWorkspace] = useState(initialData);
  const [view, setView] = useState<"list" | "editor">("list");
  const [subjectId, setSubjectId] = useState(initialData.subjects[0]?.id ?? "");
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState(
    initialData.enrollments.find((enrollment) => enrollment.status === "active")?.enrollmentId ?? "",
  );
  const [edits, setEdits] = useState<Record<string, StudentRecordDraft>>({});
  const [selectedTags, setSelectedTags] = useState<Record<string, string[]>>({});
  const [subjectName, setSubjectName] = useState("");
  const [message, setMessage] = useState("");
  const [loadPending, startLoadTransition] = useTransition();
  const [savePending, startSaveTransition] = useTransition();

  const enrollments = useMemo(
    () => workspace.enrollments.toSorted((a, b) => a.number - b.number || a.enrollmentId.localeCompare(b.enrollmentId)),
    [workspace.enrollments],
  );
  const activeEnrollments = enrollments.filter((enrollment) => enrollment.status === "active");
  const selectedEnrollment = enrollments.find((item) => item.enrollmentId === selectedEnrollmentId)
    ?? activeEnrollments[0]
    ?? enrollments[0];
  const selectedSubject = workspace.subjects.find((item) => item.id === subjectId) ?? workspace.subjects[0];
  const currentKey = selectedEnrollment && selectedSubject
    ? draftKey(selectedEnrollment.enrollmentId, selectedSubject.id)
    : "";

  const persistedDraft = selectedEnrollment && selectedSubject
    ? workspace.drafts.find((draft) => (
      draft.enrollmentId === selectedEnrollment.enrollmentId
      && draft.classSubjectId === selectedSubject.id
    ))
    : undefined;
  const currentDraft = currentKey
    ? edits[currentKey] ?? persistedDraft ?? emptyDraft(selectedEnrollment!.enrollmentId, selectedSubject!.id)
    : undefined;
  const studentEvidence = selectedEnrollment
    ? workspace.evidenceRecords.filter((record) => record.studentIds.includes(selectedEnrollment.id))
    : [];
  const tagCounts = new Map<string, number>();
  studentEvidence.forEach((record) => record.tags.forEach((tag) => tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)));
  const availableTags = Array.from(tagCounts.entries()).toSorted(([a], [b]) => a.localeCompare(b, "ko"));
  const activeTags = currentKey ? selectedTags[currentKey] ?? [] : [];
  const selectedEvidence = studentEvidence.filter((record) => record.tags.some((tag) => activeTags.includes(tag)));
  const draftText = currentDraft?.blocks.map((block) => block.text).join(" ") ?? "";
  const byteCount = koreanByteLength(draftText);
  const leakedNames = findRealNames(draftText, workspace.enrollments.map((enrollment) => enrollment.name));
  const looseSentences = findNonObservationalSentences(draftText);
  const allBlocksHaveEvidence = Boolean(currentDraft?.blocks.length)
    && currentDraft!.blocks.every((block) => block.tagName && block.evidenceRecordIds.length > 0);

  const draftFor = (enrollmentId: string, targetSubjectId: string) => {
    const key = draftKey(enrollmentId, targetSubjectId);
    return edits[key] ?? workspace.drafts.find((draft) => (
      draft.enrollmentId === enrollmentId && draft.classSubjectId === targetSubjectId
    ));
  };
  const confirmedCount = selectedSubject
    ? activeEnrollments.filter((enrollment) => draftFor(enrollment.enrollmentId, selectedSubject.id)?.status === "confirmed").length
    : 0;
  const selectedPosition = selectedEnrollment
    ? activeEnrollments.findIndex((enrollment) => enrollment.enrollmentId === selectedEnrollment.enrollmentId)
    : -1;
  const nextUnconfirmed = selectedSubject && activeEnrollments.length
    ? Array.from({ length: activeEnrollments.length }, (_, offset) => (
      activeEnrollments[(Math.max(0, selectedPosition) + offset + 1) % activeEnrollments.length]
    )).find((enrollment) => draftFor(enrollment.enrollmentId, selectedSubject.id)?.status !== "confirmed")
    : undefined;

  const displayName = (enrollment: DraftEnrollment) => app.pseudonymMode
    ? `학생${String(enrollment.number).padStart(2, "0")}`
    : enrollment.name;

  const updateDraft = (update: (draft: StudentRecordDraft) => StudentRecordDraft) => {
    if (!currentDraft || !currentKey) return;
    setEdits((current) => ({ ...current, [currentKey]: update(current[currentKey] ?? currentDraft) }));
  };

  const selectDraft = (enrollmentId: string, nextSubject: ClassSubject) => {
    setSelectedEnrollmentId(enrollmentId);
    setSubjectId(nextSubject.id);
    setView("editor");
    setMessage("");
  };

  const switchSemester = (semester: 1 | 2) => {
    if (semester === workspace.semester || loadPending) return;
    setMessage("");
    startLoadTransition(async () => {
      try {
        const [response, { studentRecordWorkspacePayloadSchema }] = await Promise.all([
          fetch(`/api/student-record-drafts?semester=${semester}`, { cache: "no-store" }),
          import("@/lib/domain/payloads"),
        ]);
        const body: unknown = await response.json();
        if (!response.ok) throw new Error("학생부 초안을 불러오지 못했습니다.");
        const payload = studentRecordWorkspacePayloadSchema.parse(body);
        const nextWorkspace = { classId: workspace.classId, ...payload };
        setWorkspace(nextWorkspace);
        setSubjectId(nextWorkspace.subjects[0]?.id ?? "");
        setSelectedEnrollmentId(nextWorkspace.enrollments.find((item) => item.status === "active")?.enrollmentId ?? "");
        setEdits({});
        setSelectedTags({});
        setView("list");
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "학생부 초안을 불러오지 못했습니다.");
      }
    });
  };

  const addSubject = () => {
    if (!subjectName.trim()) return setMessage("과목명을 입력하세요.");
    startSaveTransition(async () => {
      const result = await createClassSubject({ semester: workspace.semester, name: subjectName });
      if (!result.ok || !result.data) return setMessage(result.error ?? "과목을 저장하지 못했습니다.");
      setWorkspace((current) => ({
        ...current,
        subjects: [...current.subjects.filter((item) => item.id !== result.data!.id), result.data!]
          .toSorted((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name, "ko")),
      }));
      setSubjectId(result.data.id);
      setSubjectName("");
      setMessage("과목을 추가했습니다.");
    });
  };

  const generateBlocks = () => {
    if (!currentDraft) return;
    const additions: StudentRecordDraftBlock[] = activeTags.flatMap((tag) => {
      if (currentDraft.blocks.some((block) => block.tagName === tag)) return [];
      const evidence = studentEvidence.filter((record) => record.tags.includes(tag)).slice(0, 5);
      if (!evidence.length) return [];
      return [{
        id: crypto.randomUUID(),
        text: evidence[0].summary,
        origin: "template" as const,
        tagName: tag,
        evidenceRecordIds: evidence.map((record) => record.id),
      }];
    });
    if (!additions.length) return setMessage("선택한 태그의 블록이 이미 있거나 근거가 없습니다.");
    updateDraft((draft) => ({ ...draft, status: "draft", blocks: [...draft.blocks, ...additions] }));
    setMessage(`근거가 연결된 블록 ${additions.length}개를 추가했습니다.`);
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    updateDraft((draft) => {
      const target = index + direction;
      if (target < 0 || target >= draft.blocks.length) return draft;
      const blocks = [...draft.blocks];
      [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
      return { ...draft, status: "draft", blocks };
    });
  };

  const persistDraft = (status: "draft" | "confirmed") => {
    if (!currentDraft || selectedEnrollment?.status !== "active") return;
    setMessage("");
    startSaveTransition(async () => {
      const result = await saveStudentRecordDraft({
        classSubjectId: currentDraft.classSubjectId,
        enrollmentId: currentDraft.enrollmentId,
        observation: currentDraft.observation,
        achievementStandard: currentDraft.achievementStandard,
        teacherRequest: currentDraft.teacherRequest,
        blocks: currentDraft.blocks,
        status,
        expectedVersion: currentDraft.version,
      });
      if (!result.ok || !result.data) return setMessage(result.error ?? "초안을 저장하지 못했습니다.");
      setWorkspace((current) => ({
        ...current,
        drafts: [
          ...current.drafts.filter((draft) => !(
            draft.enrollmentId === result.data!.enrollmentId
            && draft.classSubjectId === result.data!.classSubjectId
          )),
          result.data!,
        ],
      }));
      setEdits((current) => ({ ...current, [currentKey]: result.data! }));
      setMessage(status === "confirmed"
        ? "확정됨 — 검증 XLSX로 내보낼 수 있습니다."
        : "초안을 저장했습니다.");
    });
  };

  if (!enrollments.length) {
    return <div className="app-page"><div className="surface-card py-20 text-center"><h1 className="text-lg font-bold text-deep">먼저 학생을 등록하세요</h1><p className="mt-2 text-sm text-steel">학생부 초안은 설정의 명렬 업로드가 끝나면 사용할 수 있습니다.</p></div></div>;
  }

  if (view === "list") {
    return (
      <div className="app-page">
        <div className="eyebrow">{app.workspace.academicYear}학년도 · 학생 중심</div>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
          <div><h1 className="page-title">학생부 초안</h1><p className="mt-2 max-w-3xl text-lg leading-7 text-steel">확정 기록을 근거로 과목별 초안을 작성하고 검증한 뒤 내보냅니다.</p></div>
          <div className="flex gap-1.5">{([1, 2] as const).map((semester) => <button key={semester} onClick={() => switchSemester(semester)} aria-pressed={workspace.semester === semester} className={`rounded-full px-4 py-2 text-xs font-bold ${workspace.semester === semester ? "bg-deep text-white" : "bg-soft text-steel"}`}>{loadPending && workspace.semester !== semester ? <LoaderCircle className="mr-1 inline animate-spin" size={13} /> : null}{semester}학기</button>)}</div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {workspace.subjects.map((subject) => {
            const confirmed = activeEnrollments.filter((enrollment) => draftFor(enrollment.enrollmentId, subject.id)?.status === "confirmed").length;
            return <Badge key={subject.id}>{subject.name} {confirmed}/{activeEnrollments.length} 확정</Badge>;
          })}
          <label className="ml-auto flex items-center gap-2 text-xs font-bold text-steel">과목 추가<input value={subjectName} onChange={(event) => setSubjectName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addSubject()} maxLength={40} className="w-40 rounded-full border border-line px-3 py-2 text-sm font-normal text-ink" /><Button size="sm" variant="secondary" onClick={addSubject} disabled={savePending}><Plus size={14} />추가</Button></label>
        </div>

        {!workspace.subjects.length ? <div className="surface-card mt-6 py-16 text-center text-sm text-steel">이 학기에 사용할 과목을 먼저 추가하세요.</div> : <div className="mt-6 overflow-x-auto border-t border-line">
          {enrollments.map((enrollment) => {
            const inactive = enrollment.status !== "active";
            const tagCount = new Set(workspace.evidenceRecords.filter((record) => record.studentIds.includes(enrollment.id)).flatMap((record) => record.tags)).size;
            return (
              <div key={enrollment.enrollmentId} className={`flex min-w-max items-center gap-2.5 border-b border-line px-1 py-3 ${inactive ? "opacity-55" : ""}`}>
                <span className="w-9 shrink-0 text-xs font-bold text-steel">{String(enrollment.number).padStart(2, "0")}</span>
                <span className="w-24 shrink-0 truncate text-sm font-bold tracking-tight text-deep" title={displayName(enrollment)}>{displayName(enrollment)}</span>
                <span className="w-36 shrink-0 text-xs text-steel">{inactive ? "학적변동 — 편집·내보내기 제외" : `근거 태그 ${tagCount}종`}</span>
                {workspace.subjects.map((subject) => {
                  const status = statusLabel(enrollment, draftFor(enrollment.enrollmentId, subject.id));
                  return <StatusButton key={subject.id} status={status} disabled={inactive} onClick={() => selectDraft(enrollment.enrollmentId, subject)}>{subject.name} · {status}</StatusButton>;
                })}
              </div>
            );
          })}
        </div>}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <p className="text-xs text-steel">확정된 활성 학생 초안만 포함되며 자동 업로드는 하지 않습니다.</p>
          {workspace.subjects.map((subject) => {
            const count = activeEnrollments.filter((enrollment) => draftFor(enrollment.enrollmentId, subject.id)?.status === "confirmed").length;
            return count > 0 ? <a key={subject.id} href={`/api/student-record-drafts/export?classSubjectId=${encodeURIComponent(subject.id)}`} className="ml-auto inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs font-bold text-deep hover:bg-soft"><FileSpreadsheet size={15} />{subject.name} 검증 XLSX</a> : null;
          })}
        </div>
        {message && <div role="status" className="mt-4 rounded-xl bg-soft px-3.5 py-3 text-xs font-semibold text-steel">{message}</div>}
      </div>
    );
  }

  if (!selectedEnrollment || !selectedSubject || !currentDraft) return null;
  const editable = selectedEnrollment.status === "active";
  const canConfirm = editable && allBlocksHaveEvidence && !leakedNames.length && !looseSentences.length && byteCount <= 1500;

  const moveStudent = (direction: -1 | 1) => {
    if (!activeEnrollments.length) return;
    const currentIndex = Math.max(0, selectedPosition);
    const nextIndex = (currentIndex + direction + activeEnrollments.length) % activeEnrollments.length;
    setSelectedEnrollmentId(activeEnrollments[nextIndex].enrollmentId);
    setMessage("");
  };

  return (
    <div className="app-page">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button onClick={() => { setView("list"); setMessage(""); }} className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-steel hover:text-deep"><ArrowLeft size={15} />학생 목록</button>
        <div className="flex flex-wrap items-center gap-2"><StatusButton status={statusLabel(selectedEnrollment, currentDraft)}>{statusLabel(selectedEnrollment, currentDraft)}</StatusButton><Button size="sm" variant="secondary" onClick={() => moveStudent(-1)}><ChevronLeft size={14} />이전 학생</Button><Button size="sm" variant="secondary" onClick={() => moveStudent(1)}>다음 학생<ChevronRight size={14} /></Button></div>
      </div>

      <div className="flex flex-wrap items-baseline gap-3"><h1 className="text-2xl font-medium tracking-tight text-deep">{displayName(selectedEnrollment)}</h1><span className="text-sm text-steel">{selectedEnrollment.grade}-{selectedEnrollment.className}-{selectedEnrollment.number} · {workspace.semester}학기</span></div>
      <div className="mt-4 flex flex-wrap gap-1.5">{workspace.subjects.map((subject) => <button key={subject.id} onClick={() => { setSubjectId(subject.id); setMessage(""); }} aria-pressed={selectedSubject.id === subject.id} className={`rounded-full px-4 py-2 text-xs font-bold ${selectedSubject.id === subject.id ? "bg-deep text-white" : "bg-soft text-steel hover:text-deep"}`}>{subject.name}</button>)}</div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex min-w-52 flex-1 items-center gap-3"><div role="progressbar" aria-valuenow={confirmedCount} aria-valuemin={0} aria-valuemax={activeEnrollments.length} aria-label={`${selectedSubject.name} 확정 진행률`} className="h-1.5 flex-1 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-deep transition-[width]" style={{ width: `${activeEnrollments.length ? (confirmedCount / activeEnrollments.length) * 100 : 0}%` }} /></div><span className="shrink-0 text-xs font-bold text-deep">{confirmedCount}/{activeEnrollments.length} 확정</span></div>
        <span className="text-xs text-steel">{editable ? `${activeEnrollments.length}명 중 ${selectedPosition + 1}번째` : "학적변동 학생"}</span>
        <Button size="sm" variant="secondary" onClick={() => { if (nextUnconfirmed) setSelectedEnrollmentId(nextUnconfirmed.enrollmentId); setMessage(""); }} disabled={!nextUnconfirmed}>다음 미확정<ChevronRight size={14} /></Button>
      </div>

      {!editable && <div role="alert" className="mt-5 rounded-xl bg-tint-attention px-4 py-3 text-sm font-semibold text-on-attention">전출·비활성 학생은 목록과 기존 초안만 확인할 수 있고 편집·확정·내보내기에서는 제외됩니다.</div>}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[330px_minmax(0,1fr)]">
        <aside className="space-y-3.5">
          <section className="surface-card p-5"><h2 className="text-sm font-bold text-deep">학생·과목별 입력</h2><DraftTextarea label="관찰 내용 & 진로희망" value={currentDraft.observation} rows={3} maxLength={2000} disabled={!editable} placeholder="학기 중 관찰한 내용과 진로희망을 입력하세요" onChange={(value) => updateDraft((draft) => ({ ...draft, status: "draft", observation: value }))} /><DraftTextarea label="과목 성취기준" value={currentDraft.achievementStandard} rows={2} maxLength={1000} disabled={!editable} placeholder="예: [12진로03-01] …" onChange={(value) => updateDraft((draft) => ({ ...draft, status: "draft", achievementStandard: value }))} /><DraftTextarea label="요구사항" value={currentDraft.teacherRequest} rows={2} maxLength={1000} disabled={!editable} placeholder="초안 작성 시 반영할 요구사항" onChange={(value) => updateDraft((draft) => ({ ...draft, status: "draft", teacherRequest: value }))} /></section>

          <section className="surface-card p-5"><h2 className="text-sm font-bold text-deep">근거 태그 선택</h2><p className="mt-1 text-[11px] text-steel">이 학생의 확정 기록에 연결된 태그만 선택할 수 있습니다.</p>{availableTags.length ? <div className="mt-3 flex flex-wrap gap-1.5">{availableTags.map(([tag, count]) => { const active = activeTags.includes(tag); return <button key={tag} disabled={!editable} aria-pressed={active} onClick={() => setSelectedTags((current) => ({ ...current, [currentKey]: active ? activeTags.filter((item) => item !== tag) : [...activeTags, tag] }))} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${active ? "bg-white text-primary-deep ring-2 ring-primary-deep" : "bg-soft text-steel"}`}>{tag} ×{count}</button>; })}</div> : <p className="mt-3 text-xs text-steel">사용 가능한 근거 태그가 없습니다.</p>}</section>

          <section className="surface-card p-5"><h2 className="text-sm font-bold text-deep">근거 기록 <span className="font-normal text-steel">선택 태그 기준</span></h2>{selectedEvidence.length ? <div className="mt-2">{selectedEvidence.map((record) => <div key={record.id} className="border-t border-line py-2.5"><div className="text-[11px] text-steel">{formatKoreanDate(record.occurredAt)} · {record.tags.filter((tag) => activeTags.includes(tag)).join(", ")}</div><p className="mt-1 text-xs leading-5 text-ink">{record.summary}</p></div>)}</div> : <p className="mt-3 text-xs text-steel">태그를 선택하면 실제 근거 기록이 표시됩니다.</p>}</section>
        </aside>

        <section className="surface-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-sm font-bold text-deep">블록 에디터</h2><Button size="sm" onClick={generateBlocks} disabled={!editable || !activeTags.length}>선택 근거로 블록 추가</Button></div>
          <div className="mt-4 border-t border-line">{currentDraft.blocks.length ? currentDraft.blocks.map((block, index) => <div key={block.id} className="flex gap-3 border-b border-line py-4"><div className="flex shrink-0 flex-col gap-1"><button disabled={!editable || index === 0} aria-label={`${index + 1}번 블록 위로 이동`} onClick={() => moveBlock(index, -1)} className="grid h-7 w-7 place-items-center rounded-full text-steel hover:bg-soft disabled:opacity-30"><ArrowUp size={14} /></button><button disabled={!editable || index === currentDraft.blocks.length - 1} aria-label={`${index + 1}번 블록 아래로 이동`} onClick={() => moveBlock(index, 1)} className="grid h-7 w-7 place-items-center rounded-full text-steel hover:bg-soft disabled:opacity-30"><ArrowDown size={14} /></button></div><div className="min-w-0 flex-1"><textarea aria-label={`${block.tagName} 블록 내용`} disabled={!editable} value={block.text} maxLength={1500} rows={3} onChange={(event) => updateDraft((draft) => ({ ...draft, status: "draft", blocks: draft.blocks.map((item) => item.id === block.id ? { ...item, text: event.target.value, origin: "manual" } : item) }))} className="block w-full resize-y rounded-lg border border-line px-3 py-2.5 text-sm leading-6 text-ink" /><div className="mt-2 flex flex-wrap items-center gap-2"><span className="text-[11px] font-bold text-purple">{block.origin === "template" ? "근거 스냅샷" : "교사 편집"}</span><Badge>{block.tagName}</Badge><span className="text-[11px] text-steel">근거 {block.evidenceRecordIds.length}건 연결</span></div></div><button disabled={!editable} aria-label={`${block.tagName} 블록 삭제`} onClick={() => updateDraft((draft) => ({ ...draft, status: "draft", blocks: draft.blocks.filter((item) => item.id !== block.id) }))} className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-steel hover:bg-soft hover:text-deep disabled:opacity-30"><X size={16} /></button></div>) : <div className="py-10 text-center text-sm text-steel">좌측에서 근거 태그를 선택해 블록을 추가하세요.</div>}</div>

          <div className="mt-5"><div className="flex items-center gap-3"><div role="progressbar" aria-valuenow={byteCount} aria-valuemin={0} aria-valuemax={1500} aria-label="학생부 초안 바이트 사용량" className="h-1.5 flex-1 overflow-hidden rounded-full bg-soft"><div className={`h-full rounded-full ${byteCount <= 1500 ? "bg-deep" : "bg-critical"}`} style={{ width: `${Math.min(100, byteCount / 15)}%` }} /></div><span className={`text-xs font-bold ${byteCount <= 1500 ? "text-ink" : "text-critical"}`}>{byteCount} / 1500 Byte</span></div><div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold"><CheckItem ok={!leakedNames.length}>{leakedNames.length ? `실명 포함 — ${leakedNames.join(", ")}` : "학생 실명 미포함"}</CheckItem><CheckItem ok={!looseSentences.length}>{looseSentences.length ? `관찰체 아님 ${looseSentences.length}문장` : "관찰체 종결어미"}</CheckItem><CheckItem ok={byteCount <= 1500}>1500 Byte 이내</CheckItem><CheckItem ok={allBlocksHaveEvidence}>모든 블록 근거 연결</CheckItem></div><div className="mt-6 flex flex-wrap items-center gap-2.5"><Button variant="buy" onClick={() => persistDraft("confirmed")} disabled={!canConfirm || savePending}>{savePending && <LoaderCircle className="animate-spin" size={15} />}확정</Button><Button variant="secondary" onClick={() => persistDraft("draft")} disabled={!editable || savePending}>초안 저장</Button><span className="text-[11px] text-steel">확정된 활성 학생 초안만 검증 XLSX에 포함됩니다.</span></div>{message && <div role="status" className="mt-4 rounded-xl bg-soft px-3.5 py-3 text-xs font-semibold text-steel">{message}</div>}</div>
        </section>
      </div>
    </div>
  );
}

function StatusButton({ status, disabled = false, onClick, children }: { status: DraftDisplayStatus; disabled?: boolean; onClick?: () => void; children: React.ReactNode }) {
  const tone = status === "확정" ? "bg-tint-success text-on-success" : status === "초안" ? "bg-soft text-ink" : "border border-line bg-white text-steel";
  return <button type="button" disabled={disabled || !onClick} onClick={onClick} className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold ${tone} ${onClick && !disabled ? "cursor-pointer hover:brightness-95" : "cursor-default"}`}>{children}</button>;
}

function DraftTextarea({ label, value, rows, maxLength, disabled, placeholder, onChange }: { label: string; value: string; rows: number; maxLength: number; disabled: boolean; placeholder: string; onChange: (value: string) => void }) {
  return <label className="mt-4 block text-[11px] font-bold text-steel">{label}<textarea value={value} onChange={(event) => onChange(event.target.value)} rows={rows} maxLength={maxLength} disabled={disabled} placeholder={placeholder} className="mt-1.5 block w-full resize-none rounded-lg border border-line px-3 py-2.5 text-xs font-normal leading-5 text-ink disabled:bg-soft" /></label>;
}

function CheckItem({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return <span className={ok ? "text-on-success" : "text-critical"}>{ok ? <Check className="mr-1 inline" size={14} /> : <X className="mr-1 inline" size={14} />}{children}</span>;
}
