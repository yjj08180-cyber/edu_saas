"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { AlertTriangle, CheckCircle2, FileSpreadsheet, LogOut, ShieldCheck, Upload } from "lucide-react";
import { commitRoster, setPseudonymMode, signOut } from "@/app/actions";
import { useAppData } from "@/components/providers/app-data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { parseCsv, parseRosterMatrix } from "@/lib/domain/roster";
import type { RosterParseResult } from "@/lib/domain/types";

type SettingsTab = "명렬 업로드" | "학년도" | "계정";

export function RosterSettings() {
  const app = useAppData();
  const [tab, setTab] = useState<SettingsTab>("명렬 업로드");
  return (
    <div className="app-page">
      <h1 className="page-title">설정</h1>
      <div className="mt-6 flex gap-1.5">{(["명렬 업로드", "학년도", "계정"] as SettingsTab[]).map((item) => <button key={item} onClick={() => setTab(item)} className={`rounded-full px-4 py-2 text-xs font-bold ${tab === item ? "bg-deep text-white" : "bg-soft text-steel"}`}>{item}</button>)}</div>
      {tab === "명렬 업로드" && <RosterImporter />}
      {tab === "학년도" && <section className="surface-card mt-8 max-w-xl p-6"><div className="flex items-center gap-3"><span className="text-base font-bold text-deep">{app.workspace.academicYear}학년도</span><Badge tone="success">현재</Badge><span className="ml-auto text-sm text-steel">{app.workspace.grade}학년 {app.workspace.className}반 · {app.students.length}명</span></div><p className="mt-4 border-t border-line pt-4 text-xs leading-6 text-steel">진급 매칭은 2차에서 제공합니다. 학생과 학적은 분리 저장되어 다음 학년도 확장이 가능합니다.</p></section>}
      {tab === "계정" && <AccountSettings />}
    </div>
  );
}

function RosterImporter() {
  const app = useAppData();
  const inputRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<RosterParseResult | null>(null);
  const [fileName, setFileName] = useState("");
  const [step, setStep] = useState(1);
  const [message, setMessage] = useState("");
  const [dragging, setDragging] = useState(false);
  const [pending, startTransition] = useTransition();

  /**
   * 창 전역 드롭 기본동작 차단.
   *
   * 드롭존에만 핸들러를 달면 사용자가 존을 빗맞혔을 때 브라우저가 해당 파일을
   * 그 탭에서 열어버려 작성 중이던 작업이 통째로 사라진다. 명렬 업로드는
   * 되돌리기 어려운 1회성 작업이라 이 사고의 비용이 크다.
   */
  useEffect(() => {
    const swallow = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
    };
    window.addEventListener("dragover", swallow);
    window.addEventListener("drop", swallow);
    return () => {
      window.removeEventListener("dragover", swallow);
      window.removeEventListener("drop", swallow);
    };
  }, []);

  const ACCEPTED = [".xlsx", ".csv"];

  const acceptDroppedFile = (file: File | undefined) => {
    setDragging(false);
    if (!file) return;
    if (!ACCEPTED.some((extension) => file.name.toLowerCase().endsWith(extension))) {
      return setMessage(`xlsx 또는 csv 파일만 열 수 있습니다. (받은 파일: ${file.name})`);
    }
    void readFile(file);
  };

  const markExistingConflicts = (parsed: RosterParseResult): RosterParseResult => ({
    ...parsed,
    rows: parsed.rows.map((row) => ({
      ...row,
      conflict: row.conflict ?? (app.students.some((student) => student.number === row.number)
        ? `현재 명렬의 ${row.number}번 학생과 충돌합니다`
        : undefined),
    })),
  });

  const readFile = async (file: File) => {
    setMessage(""); setFileName(file.name);
    try {
      let matrix: unknown[][];
      if (file.name.toLowerCase().endsWith(".csv")) matrix = parseCsv(await file.text());
      else {
        const { readSheet } = await import("read-excel-file/browser");
        matrix = await readSheet(file);
      }
      setResult(markExistingConflicts(parseRosterMatrix(matrix, app.workspace.academicYear)));
      setStep(2);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "파일을 읽지 못했습니다.");
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const loadSample = () => {
    const csv = `학교명,학년,반,번호,성명,성별,주민등록번호,보호자 연락처\n샘플고,3,2,1,새학생1,여,000000-0000000,010-0000-0000\n샘플고,3,2,2,새학생2,남,000000-0000000,010-0000-0000\n샘플고,3,2,3,새학생3,여,000000-0000000,010-0000-0000`;
    setFileName("명렬_샘플.csv");
    setResult(markExistingConflicts(parseRosterMatrix(parseCsv(csv), app.workspace.academicYear)));
    setStep(2);
  };

  const validateRows = (rows: RosterParseResult["rows"]): RosterParseResult["rows"] => {
    const keyCounts = new Map<string, number>();
    rows.filter((row) => !row.excluded).forEach((row) => {
      const key = `${row.academicYear}:${row.grade}:${row.className}:${row.number}`;
      keyCounts.set(key, (keyCounts.get(key) ?? 0) + 1);
    });
    return rows.map((row) => {
      if (row.excluded) return { ...row, conflict: undefined };
      const key = `${row.academicYear}:${row.grade}:${row.className}:${row.number}`;
      let conflict: string | undefined;
      if (!Number.isInteger(row.grade) || !Number.isInteger(row.number) || !row.className || !row.name) {
        conflict = "필수 값 형식을 확인하세요";
      } else if (app.students.some((student) => student.number === row.number)) {
        conflict = `현재 명렬의 ${row.number}번 학생과 충돌합니다`;
      } else if ((keyCounts.get(key) ?? 0) > 1) {
        conflict = "업로드 파일 안에서 번호가 중복됩니다";
      }
      return { ...row, conflict };
    });
  };

  const updateRow = (index: number, patch: Partial<RosterParseResult["rows"][number]>) => setResult((current) => {
    if (!current) return current;
    const rows = current.rows.map((row, rowIndex) => rowIndex === index ? { ...row, ...patch } : row);
    return { ...current, rows: validateRows(rows) };
  });

  const commit = () => {
    if (!result) return;
    const unresolved = result.rows.filter((row) => !row.excluded && row.conflict);
    if (unresolved.length) return setMessage(`${unresolved.length}건의 충돌을 제외하거나 수정하세요.`);
    const included = result.rows.filter((row) => !row.excluded);
    const first = included[0];
    if (!first) return setMessage("등록할 학생이 없습니다.");
    if (included.some((row) => row.academicYear !== first.academicYear || row.grade !== first.grade || row.className !== first.className)) {
      return setMessage("한 번의 명렬 등록에는 한 학년도·한 학급만 포함할 수 있습니다.");
    }
    startTransition(async () => {
      const actionResult = await commitRoster({ rows: result.rows, idempotencyKey: crypto.randomUUID() });
      if (!actionResult.ok || !actionResult.data) return setMessage(actionResult.error ?? "등록에 실패했습니다.");
      app.mergeRoster(actionResult.data);
      setStep(4);
    });
  };

  return (
    <div className="mt-8">
      <div className="mb-7 flex items-center gap-2 overflow-x-auto">{["파일", "컬럼 매핑", "미리보기", "완료"].map((label, index) => { const number = index + 1; return <div key={label} className="flex items-center gap-2 whitespace-nowrap"><span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${step === number ? "bg-deep text-white" : step > number ? "bg-tint-success text-on-success" : "bg-soft text-steel"}`}>{step > number ? "✓" : number}</span><span className={`text-xs font-bold ${step === number ? "text-deep" : "text-steel"}`}>{label}</span>{number < 4 && <span className="mx-2 h-px w-8 bg-line" />}</div>; })}</div>

      {step === 1 && <div><input ref={inputRef} type="file" accept=".xlsx,.csv" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void readFile(file); }} /><div
        onDragOver={(event) => { event.preventDefault(); if (event.dataTransfer.types.includes("Files")) setDragging(true); }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
        onDrop={(event) => { event.preventDefault(); acceptDroppedFile(event.dataTransfer.files[0]); }}
        className={`rounded-3xl border-2 border-dashed px-6 py-16 text-center transition ${dragging ? "border-primary bg-tint-blue" : "border-line"}`}
      >{/* impeccable-waiver: text-stone(3.07:1)은 장식 아이콘 전용.
             비텍스트 UI 기준 3:1을 충족하며, 텍스트 용도는 전부 steel로 승격됨. */}
        <Upload className="mx-auto text-stone" size={40} /><h2 className="mt-4 text-base font-bold text-deep">{dragging ? "여기에 놓으세요" : "나이스 명렬표 엑셀을 여기에 끌어다 놓으세요"}</h2><p className="mt-2 text-xs text-steel">xlsx · csv — 헤더 행 1~5행 자동 감지</p><div className="mt-5 flex justify-center gap-2"><Button onClick={() => inputRef.current?.click()}>파일 선택</Button><Button variant="secondary" onClick={loadSample}>샘플로 체험</Button></div></div><div className="mt-4 flex items-start gap-2 text-xs leading-5 text-steel">{/* impeccable-waiver: text-success(3.28:1)는 아이콘 전용. 비텍스트 UI 기준
             3:1을 충족하며, 의미는 옆 텍스트가 담당한다. 텍스트에는 on-success를 쓴다. */}<ShieldCheck className="mt-0.5 shrink-0 text-success" size={16} />주민등록번호·연락처·주소·성별·생년월일 컬럼은 브라우저에서 제외되며 원본 파일은 서버에 업로드되지 않습니다.</div></div>}

      {step === 2 && result && <div><div className="mb-4 flex flex-wrap items-center gap-2"><Badge>{fileName}</Badge><span className="text-xs text-steel">헤더 자동 감지: {result.headerRow}행</span><Badge tone="success">필수 컬럼 매핑 완료</Badge></div><div className="surface-card overflow-hidden">{Object.entries(result.mapping).map(([source, destination]) => <div key={source} className="flex items-center gap-4 border-t border-line px-5 py-3 first:border-t-0"><span className="w-40 text-sm font-semibold text-ink">{source}</span><span aria-hidden className="text-steel">→</span><span className="text-sm font-bold text-deep">{destination}</span><Badge className="ml-auto">필수</Badge></div>)}{result.droppedColumns.map((column) => <div key={column} className="flex items-center gap-4 border-t border-line bg-tint-critical px-5 py-3"><span className="w-40 text-sm font-semibold text-ink">{column}</span><span aria-hidden className="text-steel">→</span><span className="text-sm font-bold text-critical">자동 제외</span><Badge tone="critical" className="ml-auto">저장 안 됨</Badge></div>)}</div><div className="mt-5 flex gap-2"><Button onClick={() => setStep(3)}>다음 — 미리보기</Button><Button variant="secondary" onClick={() => setStep(1)}>뒤로</Button></div></div>}

      {step === 3 && result && <div><div className="mb-4 flex flex-wrap items-center gap-2"><span className="text-sm font-bold text-deep">{result.rows.length}행 파싱됨</span>{result.rows.some((row) => row.conflict && !row.excluded) ? <Badge tone="critical">충돌 {result.rows.filter((row) => row.conflict && !row.excluded).length}건</Badge> : <Badge tone="success">등록 준비 완료</Badge>}</div><div className="surface-card overflow-x-auto"><table className="w-full min-w-[680px] border-collapse text-left text-sm"><thead className="bg-soft text-xs text-steel"><tr><th scope="col" className="px-4 py-3">제외</th><th scope="col" className="px-4 py-3">학년</th><th scope="col" className="px-4 py-3">반</th><th scope="col" className="px-4 py-3">번호</th><th scope="col" className="px-4 py-3">성명</th><th scope="col" className="px-4 py-3">확인</th></tr></thead><tbody>{result.rows.map((row, index) => <tr key={row.rowNumber} className={`border-t border-line ${row.conflict && !row.excluded ? "bg-tint-critical" : row.excluded ? "opacity-45" : ""}`}><td className="px-4 py-3"><input type="checkbox" aria-label={`${row.rowNumber}행 ${row.name || "이름 없음"} 등록 제외`} checked={Boolean(row.excluded)} onChange={(event) => updateRow(index, { excluded: event.target.checked })} className="h-4 w-4 accent-primary" /></td><td className="px-4 py-3">{row.grade}</td><td className="px-4 py-3">{row.className}</td><td className="px-4 py-3"><input type="number" aria-label={`${row.rowNumber}행 번호`} value={row.number} onChange={(event) => updateRow(index, { number: Number(event.target.value) })} className="w-20 rounded-lg border border-line px-2 py-1.5" /></td><td className="px-4 py-3"><input aria-label={`${row.rowNumber}행 성명`} value={row.name} onChange={(event) => updateRow(index, { name: event.target.value.slice(0, 30) })} className="w-32 rounded-lg border border-line px-2 py-1.5 font-semibold" /></td><td className="px-4 py-3 text-xs font-semibold text-critical">{row.excluded ? "등록 제외" : row.conflict}</td></tr>)}</tbody></table></div><div className="mt-5 flex flex-wrap items-center gap-2"><Button onClick={commit} disabled={pending}>{pending ? "등록 중…" : `${result.rows.filter((row) => !row.excluded).length}명 등록`}</Button><Button variant="secondary" onClick={() => setStep(2)}>뒤로</Button><span className="text-xs text-steel">학생과 학적이 한 트랜잭션으로 생성됩니다.</span></div></div>}

      {step === 4 && <div className="surface-card py-16 text-center">{/* impeccable-waiver: text-success(3.28:1)는 아이콘 전용. 비텍스트 UI 기준 3:1을 충족하며, 의미는 옆 텍스트가 담당한다. */}<CheckCircle2 className="mx-auto text-success" size={48} /><h2 className="mt-4 text-2xl font-bold text-deep">명렬 등록 완료</h2><p className="mt-2 text-sm text-steel">{app.workspace.grade}학년 {app.workspace.className}반 · {app.students.length}명</p><Button className="mt-6" onClick={() => { setStep(1); setResult(null); }}>다른 파일 등록</Button></div>}
      {message && <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-tint-attention p-3 text-xs font-semibold text-on-attention"><AlertTriangle size={15} />{message}</div>}
    </div>
  );
}

function AccountSettings() {
  const app = useAppData();
  const [pending, startTransition] = useTransition();
  const [signOutPending, startSignOutTransition] = useTransition();
  const [signOutError, setSignOutError] = useState("");
  const toggle = () => {
    const next = !app.pseudonymMode;
    startTransition(async () => {
      const result = await setPseudonymMode(next);
      if (result.ok) app.setPseudonymMode(next);
    });
  };

  /**
   * 소프트 내비게이션이 아니라 전체 페이지 이동으로 끝낸다. `AppDataProvider`가
   * 학생 실명과 기록 전체를 메모리에 들고 있어, 라우터 이동만으로는 로그아웃한
   * 화면 뒤에 그 데이터가 그대로 남는다. 공용 PC에서 뒤로가기 한 번이면 다시
   * 보이는 상태가 된다.
   */
  const leave = () => {
    setSignOutError("");
    startSignOutTransition(async () => {
      const result = await signOut();
      if (!result.ok) return setSignOutError(result.error ?? "로그아웃에 실패했습니다.");
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- 소프트 내비게이션 대신 전체 문서 재적재를 의도한다. 라우터 이동은 JS 힙과 라우터 캐시에 남은 학생 데이터를 그대로 두지만, 문서 재적재는 전부 버린다. 로그아웃에서는 이동 속도보다 이쪽이 중요하다.
      window.location.assign("/login");
    });
  };

  return <div className="mt-8 max-w-xl space-y-4"><section className="surface-card p-6"><div className="flex flex-wrap items-center gap-4"><div className="min-w-0 flex-1"><div className="text-sm font-bold text-deep">로그인</div><div className="mt-1 truncate text-sm text-steel">{app.workspace.email} · 이메일 매직링크</div></div><Button variant="secondary" onClick={leave} disabled={signOutPending}><LogOut size={15} />{signOutPending ? "로그아웃 중…" : "로그아웃"}</Button></div><p className="mt-3 border-t border-line pt-3 text-xs leading-5 text-steel">공용 PC에서는 자리를 뜨기 전에 로그아웃하세요. 화면에 남은 학생 정보도 함께 지워집니다.</p>{signOutError && <div role="alert" className="mt-3 text-xs font-semibold text-critical">{signOutError}</div>}</section><section className="surface-card flex items-center gap-4 p-6"><div className="flex-1"><div className="text-sm font-bold text-deep">가명 운영 모드</div><p className="mt-1 text-xs leading-5 text-steel">모든 화면에서 학생 실명 대신 학생01 같은 표시명을 사용합니다.</p></div><button role="switch" aria-label="가명 운영 모드" aria-checked={app.pseudonymMode} disabled={pending} onClick={toggle} className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full p-1 transition disabled:cursor-not-allowed disabled:opacity-45 ${app.pseudonymMode ? "bg-primary" : "bg-track-off"}`}><span className={`block h-5 w-5 rounded-full bg-white transition ${app.pseudonymMode ? "translate-x-5" : ""}`} /></button></section><section className="rounded-2xl bg-soft p-6"><div className="flex items-center gap-2 text-sm font-bold text-deep"><FileSpreadsheet size={16} />수집하지 않는 정보</div><p className="mt-2 text-xs leading-6 text-steel">주민등록번호 · 상세주소 · 학생/보호자 연락처 · 성별 · 생년월일 · 건강·가정환경 정보<br />업로드 파싱 단계에서 자동 제외되며 저장 구조에도 해당 항목이 없습니다.</p></section></div>;
}
