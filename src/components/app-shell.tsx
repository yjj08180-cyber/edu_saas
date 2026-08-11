"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookOpenCheck, CheckSquare, LayoutDashboard, Menu, Plus, Settings, Smartphone, Users, X } from "lucide-react";
import { clsx } from "clsx";
import type { WorkspaceSummary } from "@/lib/domain/types";
import { Modal } from "@/components/ui/modal";
import { RecordComposer } from "@/components/records/record-composer";

const navigation = [
  { href: "/today", label: "오늘의 업무", icon: LayoutDashboard },
  { href: "/students", label: "학생", icon: Users },
  { href: "/tasks", label: "업무", icon: CheckSquare },
  { href: "/settings/roster", label: "설정", icon: Settings },
];

export function AppShell({ workspace, children }: { workspace: WorkspaceSummary; children: React.ReactNode }) {
  const pathname = usePathname();
  const [recordOpen, setRecordOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  if (pathname === "/m/record") return <>{children}</>;

  return (
    <div className="min-h-screen bg-white">
      <aside className={clsx(
        "no-print fixed inset-y-0 left-0 z-40 flex w-[236px] flex-col border-r border-line bg-white px-4 py-6 transition-transform md:translate-x-0",
        mobileNavOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full",
      )}>
        <div className="flex items-center gap-3 px-3 pb-6">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-deep text-sm font-black text-white">담</div>
          <div>
            <div className="font-bold tracking-tight text-deep">담임수첩</div>
            <div className="text-[11px] text-steel">학생업무 운영 도구</div>
          </div>
          <button className="ml-auto grid h-8 w-8 place-items-center rounded-full md:hidden" onClick={() => setMobileNavOpen(false)} aria-label="메뉴 닫기"><X size={18} /></button>
        </div>

        <nav className="space-y-1" aria-label="주요 메뉴">
          {navigation.map((item) => {
            const active = pathname === item.href || (item.href !== "/today" && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} onClick={() => setMobileNavOpen(false)} className={clsx(
                "flex items-center gap-3 rounded-full px-4 py-3 text-sm font-semibold transition",
                active ? "bg-deep text-white" : "text-ink hover:bg-soft",
              )}>
                <Icon size={17} strokeWidth={2.2} />{item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-5 border-t border-line px-3 pt-4 text-[10px] font-bold tracking-wider text-stone">빠른 접근</div>
        <Link href="/m/record" className="mt-1 flex items-center gap-3 rounded-full px-4 py-3 text-sm font-semibold text-ink hover:bg-soft"><Smartphone size={17} />모바일 기록</Link>
        <div className="mt-auto rounded-2xl bg-soft p-3.5">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-white text-sm font-bold text-deep">{workspace.teacherName[0] ?? "교"}</div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-deep">{workspace.teacherName}</div>
              <div className="truncate text-[11px] text-steel">{workspace.academicYear}학년도 · {workspace.grade}-{workspace.className} 담임</div>
            </div>
          </div>
          {workspace.demo && <div className="mt-3 rounded-lg bg-amber-50 px-2.5 py-2 text-[10px] font-semibold leading-4 text-attention">데모 모드 · 새로고침 시 초기화</div>}
        </div>
      </aside>

      <div className="min-h-screen md:pl-[236px]">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center border-b border-line bg-white/92 px-4 backdrop-blur md:hidden">
          <button className="grid h-9 w-9 place-items-center rounded-full hover:bg-soft" onClick={() => setMobileNavOpen(true)} aria-label="메뉴 열기"><Menu size={20} /></button>
          <div className="ml-2 flex items-center gap-2 text-sm font-bold text-deep"><BookOpenCheck size={18} />담임수첩</div>
        </header>
        <main>{children}</main>
      </div>

      <button onClick={() => setRecordOpen(true)} className="no-print fixed right-5 bottom-20 z-40 grid h-14 w-14 cursor-pointer place-items-center rounded-full bg-deep text-white shadow-xl transition hover:-translate-y-0.5 md:right-9 md:bottom-9" aria-label="빠른 기록 남기기">
        <Plus size={25} />
      </button>

      <nav className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-white px-2 pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="모바일 메뉴">
        {navigation.map((item) => {
          const active = pathname === item.href || (item.href !== "/today" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return <Link key={item.href} href={item.href} className={clsx("flex flex-col items-center gap-1 py-2 text-[10px] font-bold", active ? "text-primary" : "text-steel")}><Icon size={19} />{item.label}</Link>;
        })}
      </nav>

      <Modal open={recordOpen} onOpenChange={setRecordOpen} title="기록 남기기" description="빠른 기록은 AI가 분류를 제안하고, 상세 기록은 모든 항목을 직접 지정합니다.">
        <RecordComposer onSaved={() => setRecordOpen(false)} />
      </Modal>
    </div>
  );
}
