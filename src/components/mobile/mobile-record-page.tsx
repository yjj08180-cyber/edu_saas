"use client";

import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { RecordComposer } from "@/components/records/record-composer";

export function MobileRecordPage() {
  return <main className="min-h-screen bg-soft pb-[env(safe-area-inset-bottom)]"><header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-white/95 px-4 py-3 backdrop-blur"><Link href="/today" className="grid h-9 w-9 place-items-center rounded-full bg-soft text-deep" aria-label="오늘의 업무로 돌아가기"><ArrowLeft size={18} /></Link><div><h1 className="text-base font-bold text-deep">빠른 기록</h1><div className="text-[10px] text-steel">이동 중에도 10초면 충분합니다</div></div></header><div className="mx-auto w-full max-w-lg p-4"><section className="rounded-3xl border border-line bg-white p-5"><RecordComposer mobile /></section><div className="mt-4 flex items-start gap-2 px-2 text-[11px] leading-5 text-steel">{/* impeccable-waiver: text-success(3.28:1)는 아이콘 전용. 비텍스트 UI 기준 3:1을 충족하며, 의미는 옆 텍스트가 담당한다. */}<ShieldCheck className="mt-0.5 shrink-0 text-success" size={15} />오프라인에는 학생 데이터를 저장하지 않습니다. 네트워크가 끊기면 현재 입력을 유지하고 다시 시도하세요.</div></div></main>;
}
