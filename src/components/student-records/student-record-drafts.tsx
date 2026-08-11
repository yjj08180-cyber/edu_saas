"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, GripVertical, X } from "lucide-react";
import { useAppData } from "@/components/providers/app-data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { findNonObservationalSentences, findRealNames, koreanByteLength } from "@/lib/domain/record-draft";

const SUBJECTS = ["진로와 직업", "사회문제 탐구"] as const;
type Subject = (typeof SUBJECTS)[number];
type DraftStatus = "확정" | "초안" | "미작성" | "전출";

const BLOCK_LIBRARY = {
  "스왓 분석": { text: "지역 보건 산업 사례를 대상으로 스왓 분석을 수행하여 강점과 위협 요인을 근거 자료와 함께 논리적으로 도출함.", evidence: 3 },
  "표준협약서 작성": { text: "표준근로협약서의 주요 조항을 비교·정리하고 초안을 작성하여 노동 권리에 대한 이해를 보임.", evidence: 2 },
  "모의 면접": { text: "모의 면접에서 자기소개를 구조화하여 전달하고 동료 피드백을 반영해 응답을 개선함.", evidence: 2 },
  "주도적": { text: "조별 활동에서 역할 분담과 일정 관리를 주도하며 과제를 기한 내 완수함.", evidence: 4 },
  "협업 우수": { text: "동료의 의견을 경청하고 조율하는 협업 태도가 돋보임.", evidence: 2 },
  "보완 후 향상": { text: "피드백 받은 부분을 스스로 보완하여 결과물의 완성도를 높임.", evidence: 1 },
  "간호학과": { text: "간호학과 진학을 희망하며 보건 분야 활동에 지속적인 관심과 실천을 보임.", evidence: 1 },
} as const;

type TagName = keyof typeof BLOCK_LIBRARY;
type DraftBlock = { tag: TagName; origin: "AI" | "수동" };
type DraftMeta = { observation: string; standard: string; request: string };

const TAG_GROUPS: { label: string; tags: { name: TagName | "프로젝트 발표"; count: number }[] }[] = [
  { label: "활동", tags: [{ name: "스왓 분석", count: 3 }, { name: "표준협약서 작성", count: 2 }, { name: "모의 면접", count: 2 }, { name: "프로젝트 발표", count: 0 }] },
  { label: "평어", tags: [{ name: "주도적", count: 4 }, { name: "협업 우수", count: 2 }, { name: "보완 후 향상", count: 1 }] },
  { label: "진로", tags: [{ name: "간호학과", count: 1 }] },
];

const EVIDENCE: Partial<Record<TagName, { when: string; text: string }[]>> = {
  "스왓 분석": [
    { when: "5월 12일", text: "지역 병원 사례 스왓 분석에서 조장 역할 수행" },
    { when: "5월 19일", text: "분석 결과 발표 — 질문에 근거를 들어 응답" },
    { when: "5월 26일", text: "보고서 지적 사항을 보완하여 재제출" },
  ],
  "표준협약서 작성": [
    { when: "4월 21일", text: "근로계약 주요 조항 비교 정리" },
    { when: "4월 28일", text: "표준협약서 초안 작성 완료" },
  ],
  "모의 면접": [
    { when: "6월 9일", text: "모의 면접 자기소개 구조화 우수" },
    { when: "6월 16일", text: "동료 피드백 반영해 재응답" },
  ],
  "주도적": [{ when: "5월 12일", text: "조별 활동 일정표를 먼저 작성해 공유" }],
  "협업 우수": [{ when: "6월 2일", text: "조원 간 의견 충돌을 조율함" }],
  "보완 후 향상": [{ when: "5월 26일", text: "1차 보고서 피드백 반영, 완성도 향상" }],
  "간호학과": [{ when: "7월 29일", text: "진로 상담 — 간호학과 목표, 봉사시간 관리 조언" }],
};

const initialMeta: DraftMeta = {
  observation: "보건 분야 진로 희망이 뚜렷함. 조별 활동에서 일정 관리를 주도하고 피드백 수용이 빠름. 간호학과 진학 목표.",
  standard: "[12진로03-01] 자신의 진로개발과 관련된 교육 기회를 탐색하고 활용한다.",
  request: "간호학과 연계 활동 중심으로 서술, 봉사활동 언급 포함",
};

function draftKey(studentId: string, subject: Subject) {
  return `${studentId}:${subject}`;
}

function initialStatus(number: number, subject: Subject): DraftStatus {
  if (number === 16) return "전출";
  if (number === 11) return "초안";
  if (subject === "진로와 직업") return number <= 10 || number === 12 || number === 13 ? "확정" : "미작성";
  return number <= 4 ? "확정" : "미작성";
}

export function StudentRecordDrafts() {
  const app = useAppData();
  const students = useMemo(() => [...app.students].sort((a, b) => a.number - b.number), [app.students]);
  const initialStudent = students.find((student) => student.number === 11) ?? students[0];
  const [view, setView] = useState<"list" | "editor">("list");
  const [subject, setSubject] = useState<Subject>("진로와 직업");
  const [selectedStudentId, setSelectedStudentId] = useState(initialStudent?.id ?? "");
  const [message, setMessage] = useState("");
  const [selectedTags, setSelectedTags] = useState<TagName[]>(["스왓 분석", "모의 면접"]);
  const [statuses, setStatuses] = useState<Record<string, DraftStatus>>(() => Object.fromEntries(
    students.flatMap((student) => SUBJECTS.map((item) => [draftKey(student.id, item), initialStatus(student.number, item)])),
  ));
  const [metaByStudent, setMetaByStudent] = useState<Record<string, DraftMeta>>(() => initialStudent ? { [initialStudent.id]: initialMeta } : {});
  const [blocksByDraft, setBlocksByDraft] = useState<Record<string, DraftBlock[]>>(() => initialStudent ? {
    [draftKey(initialStudent.id, "진로와 직업")]: [{ tag: "스왓 분석", origin: "AI" }, { tag: "모의 면접", origin: "AI" }],
  } : {});

  if (!students.length || !initialStudent) {
    return <div className="app-page"><div className="surface-card py-20 text-center"><h1 className="text-lg font-bold text-deep">먼저 학생을 등록하세요</h1><p className="mt-2 text-sm text-steel">세특 초안은 설정의 명렬 업로드가 끝나면 사용할 수 있습니다.</p></div></div>;
  }

  const selectedStudent = students.find((student) => student.id === selectedStudentId) ?? initialStudent;
  const currentKey = draftKey(selectedStudent.id, subject);
  const currentStatus = statuses[currentKey] ?? initialStatus(selectedStudent.number, subject);
  const currentMeta = metaByStudent[selectedStudent.id] ?? { observation: "", standard: "", request: "" };
  const currentBlocks = blocksByDraft[currentKey] ?? [];
  const evidence = selectedTags.flatMap((tag) => (EVIDENCE[tag] ?? []).map((item) => ({ ...item, tag })));
  const draftText = currentBlocks.map((block) => BLOCK_LIBRARY[block.tag].text).join(" ");
  const byteCount = koreanByteLength(draftText);
  const leakedNames = findRealNames(draftText, students.map((student) => student.name));
  const looseSentences = findNonObservationalSentences(draftText);

  const setMetaField = (field: keyof DraftMeta, value: string) => setMetaByStudent((current) => ({
    ...current,
    [selectedStudent.id]: { ...currentMeta, [field]: value },
  }));

  const selectDraft = (studentId: string, nextSubject: Subject) => {
    setSelectedStudentId(studentId);
    setSubject(nextSubject);
    setView("editor");
    setMessage("");
  };

  const moveStudent = (direction: -1 | 1) => {
    const eligible = students.filter((student) => (statuses[draftKey(student.id, subject)] ?? initialStatus(student.number, subject)) !== "전출");
    const index = eligible.findIndex((student) => student.id === selectedStudent.id);
    const nextIndex = (index + direction + eligible.length) % eligible.length;
    setSelectedStudentId(eligible[nextIndex]?.id ?? selectedStudent.id);
    setMessage("");
  };

  const generateBlocks = () => {
    const nextTags = selectedTags.filter((tag) => !currentBlocks.some((block) => block.tag === tag));
    if (!nextTags.length) return setMessage("선택한 태그의 블록이 이미 있습니다.");
    setBlocksByDraft((current) => ({
      ...current,
      [currentKey]: [...currentBlocks, ...nextTags.map((tag) => ({ tag, origin: "AI" as const }))],
    }));
    setMessage(`블록 ${nextTags.length}개 생성 — 근거 기록에서만 조립됩니다.`);
  };

  const setDraftStatus = (status: DraftStatus) => {
    setStatuses((current) => ({ ...current, [currentKey]: status }));
    setMessage(status === "확정" ? "확정됨 — 나이스 업로드 양식으로 내보낼 수 있습니다." : "초안이 저장되었습니다.");
  };

  if (view === "list") {
    const confirmed = (target: Subject) => students.filter((student) => statuses[draftKey(student.id, target)] === "확정").length;
    return (
      <div className="app-page">
        <div className="flex flex-wrap items-center gap-2"><span className="eyebrow">{app.workspace.academicYear}학년도 · 1학기 · 학생 중심</span><Badge tone="promo">2차 모듈 미리보기</Badge></div>
        <h1 className="page-title">세특 초안</h1>
        <p className="mt-2 max-w-3xl text-lg font-normal leading-7 text-steel">학생별로 과목 초안과 입력 항목을 한곳에서 관리합니다. 근거 없는 생성은 없습니다.</p>
        <div className="mt-5 flex flex-wrap gap-2"><Badge>{SUBJECTS[0]} {confirmed(SUBJECTS[0])}/{students.length} 확정</Badge><Badge>{SUBJECTS[1]} {confirmed(SUBJECTS[1])}/{students.length} 확정</Badge></div>

        <div className="mt-6 border-t border-line">
          {students.map((student) => {
            const careerStatus = statuses[draftKey(student.id, SUBJECTS[0])] ?? initialStatus(student.number, SUBJECTS[0]);
            const societyStatus = statuses[draftKey(student.id, SUBJECTS[1])] ?? initialStatus(student.number, SUBJECTS[1]);
            const transferred = careerStatus === "전출";
            const tagSummary = student.number === 11
              ? "스왓 분석 ×3 · 모의 면접 ×2 · 진로: 간호학과"
              : transferred ? "학적변동 — 입력란 비활성 (목록에는 표시)" : `활동 태그 ${student.number % 3 + 1}종 · 근거 ${student.number % 5 + 2}건`;
            return (
              <div key={student.id} className={`flex flex-wrap items-center gap-2.5 border-b border-line px-1 py-3 ${transferred ? "opacity-50" : ""}`}>
                <span className="w-9 shrink-0 text-xs font-bold text-steel">{String(student.number).padStart(2, "0")}</span>
                <span className="w-24 shrink-0 truncate text-sm font-bold tracking-tight text-deep" title={app.displayName(student)}>{app.displayName(student)}</span>
                <span className="min-w-52 flex-1 truncate text-xs text-steel">{tagSummary}</span>
                <StatusButton status={careerStatus} disabled={transferred} onClick={() => selectDraft(student.id, SUBJECTS[0])}>{SUBJECTS[0]} · {careerStatus}</StatusButton>
                <StatusButton status={societyStatus} disabled={transferred} onClick={() => selectDraft(student.id, SUBJECTS[1])}>{SUBJECTS[1]} · {societyStatus}</StatusButton>
              </div>
            );
          })}
        </div>
        <p className="mt-5 text-xs text-steel">초안은 교사가 확정하기 전까지 내보낼 수 없습니다 · 자동 업로드 없음</p>
      </div>
    );
  }

  return (
    <div className="app-page">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button onClick={() => { setView("list"); setMessage(""); }} className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-steel hover:text-deep"><ArrowLeft size={15} />학생 목록</button>
        <div className="flex flex-wrap items-center gap-2">
          <StatusButton status={currentStatus}>{currentStatus}</StatusButton>
          <Button size="sm" variant="secondary" onClick={() => moveStudent(-1)}><ChevronLeft size={14} />이전 학생</Button>
          <Button size="sm" variant="secondary" onClick={() => moveStudent(1)}>다음 학생<ChevronRight size={14} /></Button>
        </div>
      </div>

      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-medium tracking-tight text-deep">{app.displayName(selectedStudent)}</h1>
        <span className="text-sm text-steel">{selectedStudent.grade}-{selectedStudent.className}-{selectedStudent.number} · 1학기 · 일반</span>
      </div>
      <div className="mt-4 flex gap-1.5">
        {SUBJECTS.map((item) => <button key={item} onClick={() => { setSubject(item); setMessage(""); }} className={`rounded-full px-4 py-2 text-xs font-bold ${subject === item ? "bg-deep text-white" : "bg-soft text-steel hover:text-deep"}`}>{item}</button>)}
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[330px_minmax(0,1fr)]">
        <aside className="space-y-3.5">
          <section className="surface-card p-5">
            <h2 className="text-sm font-bold text-deep">학생별 입력</h2>
            <DraftTextarea label="관찰 내용 & 진로희망" value={currentMeta.observation} rows={3} placeholder="학기 중 관찰한 내용과 진로희망을 입력하세요" onChange={(value) => setMetaField("observation", value)} />
            <DraftTextarea label="과목 성취기준" value={currentMeta.standard} rows={2} placeholder="예: [12진로03-01] …" onChange={(value) => setMetaField("standard", value)} />
            <DraftTextarea label="요구사항" value={currentMeta.request} rows={2} placeholder="초안 생성 시 반영할 요구사항" onChange={(value) => setMetaField("request", value)} />
            <p className="mt-2 text-[11px] text-steel">블록 생성 시 태그 근거와 함께 반영됩니다.</p>
          </section>

          <section className="surface-card p-5">
            <h2 className="text-sm font-bold text-deep">태그 선택</h2>
            <p className="mt-1 text-[11px] text-steel">근거 0건 태그는 선택할 수 없습니다.</p>
            {TAG_GROUPS.map((group) => <div key={group.label} className="mt-4"><div className="mb-2 text-[11px] font-bold text-steel">{group.label}</div><div className="flex flex-wrap gap-1.5">{group.tags.map((tag) => {
              // impeccable-waiver: 비활성 컨트롤은 WCAG 1.4.3 대비 기준의 예외다.
              // 다만 '×0'이라는 정보를 담고 있어 완전히 흐리면 안 되므로
              // steel/85(3.65:1)로 두어 읽히는 수준은 유지한다.
              const disabled = tag.count === 0 || !(tag.name in BLOCK_LIBRARY);
              const active = !disabled && selectedTags.includes(tag.name as TagName);
              return <button key={tag.name} disabled={disabled} aria-pressed={active} onClick={() => setSelectedTags((current) => active ? current.filter((item) => item !== tag.name) : [...current, tag.name as TagName])} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${disabled ? "cursor-not-allowed bg-soft text-steel/85" : active ? "bg-white text-primary-deep ring-2 ring-primary-deep" : "bg-soft text-steel hover:text-deep"}`}>{tag.name} ×{tag.count}</button>;
            })}</div></div>)}
          </section>

          <section className="surface-card p-5">
            <h2 className="text-sm font-bold text-deep">근거 기록 <span className="font-normal text-steel">선택 태그 기준</span></h2>
            {evidence.length ? <div className="mt-2">{evidence.map((item, index) => <div key={`${item.tag}-${index}`} className="border-t border-line py-2.5"><div className="text-[11px] text-steel">{item.when} · {item.tag}</div><p className="mt-1 text-xs leading-5 text-ink">{item.text}</p></div>)}</div> : <p className="mt-3 text-xs text-steel">태그를 선택하면 근거 기록이 표시됩니다.</p>}
          </section>
        </aside>

        <section className="surface-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-sm font-bold text-deep">블록 에디터</h2><Button size="sm" onClick={generateBlocks}>선택 태그로 블록 생성</Button></div>
          <div className="mt-4 border-t border-line">
            {currentBlocks.length ? currentBlocks.map((block, index) => <div key={`${block.tag}-${index}`} className="flex gap-3 border-b border-line py-4">
              <GripVertical className="mt-1 shrink-0 text-steel" size={16} aria-hidden />
              <div className="min-w-0 flex-1"><p className="text-sm leading-6 text-ink">{BLOCK_LIBRARY[block.tag].text}</p><div className="mt-2 flex flex-wrap items-center gap-2"><span className="text-[11px] font-bold text-purple">{block.origin === "AI" ? "AI 생성" : "수동"}</span><Badge>{block.tag}</Badge><span className="text-[11px] text-steel">근거 {BLOCK_LIBRARY[block.tag].evidence}건 — 원 기록 역추적 가능</span></div></div>
              <button aria-label={`${block.tag} 블록 삭제`} onClick={() => setBlocksByDraft((current) => ({ ...current, [currentKey]: currentBlocks.filter((_, itemIndex) => itemIndex !== index) }))} className="mt-0.5 grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full text-steel hover:bg-soft hover:text-deep"><X size={16} /></button>
            </div>) : <div className="py-10 text-center text-sm text-steel">좌측에서 태그를 선택하고 블록을 생성하세요.</div>}
          </div>

          <div className="mt-5">
            <div className="flex items-center gap-3"><div role="progressbar" aria-valuenow={byteCount} aria-valuemin={0} aria-valuemax={1500} aria-label="세특 초안 바이트 사용량" className="h-1.5 flex-1 overflow-hidden rounded-full bg-soft"><div className={`h-full rounded-full ${byteCount <= 1500 ? "bg-deep" : "bg-critical"}`} style={{ width: `${Math.min(100, byteCount / 15)}%` }} /></div><span className={`text-xs font-bold ${byteCount <= 1500 ? "text-ink" : "text-critical"}`}>{byteCount} / 1500 Byte</span></div>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold">
              <CheckItem ok={!leakedNames.length}>{leakedNames.length ? `실명 ${leakedNames.length}건 포함 — ${leakedNames.join(", ")}` : "학생 실명 미포함"}</CheckItem>
              <CheckItem ok={!looseSentences.length}>{looseSentences.length ? `관찰체 아님 ${looseSentences.length}문장` : "종결어미 '~함' 관찰체"}</CheckItem>
              <CheckItem ok={byteCount <= 1500}>1500 Byte 이내</CheckItem>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-2.5"><Button variant="buy" onClick={() => setDraftStatus("확정")} disabled={!currentBlocks.length || Boolean(leakedNames.length) || byteCount > 1500}>확정</Button><Button variant="secondary" onClick={() => setDraftStatus("초안")}>초안 저장</Button><span className="text-[11px] text-steel">확정된 초안만 나이스 업로드 양식으로 내보낼 수 있습니다.</span></div>
            {message && <div role="status" className="mt-4 rounded-xl bg-soft px-3.5 py-3 text-xs font-semibold text-steel">{message}</div>}
          </div>
        </section>
      </div>
    </div>
  );
}

function StatusButton({ status, disabled = false, onClick, children }: { status: DraftStatus; disabled?: boolean; onClick?: () => void; children: React.ReactNode }) {
  const tone = status === "확정" ? "bg-tint-success text-on-success" : status === "초안" ? "bg-soft text-ink" : "border border-line bg-white text-steel";
  return <button type="button" disabled={disabled || !onClick} onClick={onClick} className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold ${tone} ${onClick && !disabled ? "cursor-pointer hover:brightness-95" : "cursor-default"}`}>{children}</button>;
}

function DraftTextarea({ label, value, rows, placeholder, onChange }: { label: string; value: string; rows: number; placeholder: string; onChange: (value: string) => void }) {
  return <label className="mt-4 block text-[11px] font-bold text-steel">{label}<textarea value={value} onChange={(event) => onChange(event.target.value)} rows={rows} placeholder={placeholder} className="mt-1.5 block w-full resize-none rounded-lg border border-line px-3 py-2.5 text-xs font-normal leading-5 text-ink" /></label>;
}

function CheckItem({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  // success(#31a24c)는 흰 배경 대비 3.28:1로 본문 기준에 미달한다. 흰 배경 위
  // 텍스트에는 on-success를 쓴다 — 이름과 달리 tint 전용 토큰이 아니라
  // '녹색을 텍스트로 쓸 때의 값'이다.
  return <span className={ok ? "text-on-success" : "text-critical"}>{ok ? <Check className="mr-1 inline" size={14} /> : <X className="mr-1 inline" size={14} />}{children}</span>;
}
