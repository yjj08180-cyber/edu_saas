"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { BookOpenCheck, CheckSquare, LayoutDashboard, Menu, NotebookPen, Plus, Settings, Smartphone, Users, X } from "lucide-react";
import { clsx } from "clsx";
import { Modal } from "@/components/ui/modal";
import { RecordComposer } from "@/components/records/record-composer";
import { useAppData } from "@/components/providers/app-data-provider";
import { daysFromToday } from "@/lib/domain/date";

const navigation = [
  { href: "/today", label: "오늘의 업무", shortLabel: "오늘", icon: LayoutDashboard },
  { href: "/students", label: "학생", shortLabel: "학생", icon: Users },
  { href: "/tasks", label: "업무", shortLabel: "업무", icon: CheckSquare },
  { href: "/student-records", label: "학생부 초안", shortLabel: "학생부", icon: NotebookPen },
  { href: "/settings/roster", label: "설정", shortLabel: "설정", icon: Settings },
];

/** 사이드바가 상시 노출로 바뀌는 지점. Tailwind `md:`와 같은 값이어야 한다. */
const DESKTOP_QUERY = "(min-width: 860px)";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [recordOpen, setRecordOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  /**
   * 서랍을 연 채로 데스크톱 폭이 되면 패널은 `md:hidden`으로 사라지지만 Dialog는
   * 열린 상태로 남아 보이지 않는 콘텐츠에 포커스가 갇힌다. 폭이 바뀌면 닫는다.
   */
  useEffect(() => {
    if (!mobileNavOpen) return;
    const query = window.matchMedia(DESKTOP_QUERY);
    const close = () => query.matches && setMobileNavOpen(false);
    close();
    query.addEventListener("change", close);
    return () => query.removeEventListener("change", close);
  }, [mobileNavOpen]);

  if (pathname === "/m/record") return <>{children}</>;

  return (
    <div className="min-h-screen bg-white">
      <a href="#main" className="skip-link no-print">본문으로 건너뛰기</a>

      {/* 데스크톱 사이드바. 모바일에서는 display:none이라 접근성 트리에서도 빠지므로
          아래 Dialog의 메뉴와 중복 랜드마크가 생기지 않는다. */}
      <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-sidebar flex-col border-r border-line bg-white px-4 py-6 md:flex">
        <SidebarContent pathname={pathname} />
      </aside>

      {/* 모바일 서랍. 직접 만든 오프캔버스 패널은 포커스 트랩·Escape·바깥 클릭·
          포커스 복귀가 없었고, 닫혀도 탭 순서에 남았다. Radix Dialog는 닫힌 콘텐츠를
          언마운트하므로 그 문제들이 구조적으로 사라진다. */}
      <Dialog.Root open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="no-print fixed inset-0 z-40 bg-deep/30 backdrop-blur-[2px] md:hidden" />
          <Dialog.Content
            aria-describedby={undefined}
            // 열기 버튼은 Dialog.Trigger가 아니라 제어 상태를 쓰는 평범한 버튼이라
            // Radix의 암묵적 포커스 복귀가 걸리지 않는다. 명시적으로 돌려준다 —
            // 서랍을 닫은 키보드 사용자가 문서 맨 위로 튕기지 않아야 한다.
            onCloseAutoFocus={(event) => { event.preventDefault(); menuButtonRef.current?.focus(); }}
            className="drawer-panel no-print fixed inset-y-0 left-0 z-50 flex w-sidebar flex-col overflow-y-auto border-r border-line bg-white px-4 py-6 shadow-2xl md:hidden"
          >
            <Dialog.Title className="sr-only">주요 메뉴</Dialog.Title>
            <SidebarContent
              pathname={pathname}
              onNavigate={() => setMobileNavOpen(false)}
              closeButton={
                <Dialog.Close className="ml-auto grid h-8 w-8 cursor-pointer place-items-center rounded-full hover:bg-soft" aria-label="메뉴 닫기">
                  <X size={18} />
                </Dialog.Close>
              }
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <div className="min-h-screen md:pl-sidebar">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center border-b border-line bg-white/92 px-4 backdrop-blur md:hidden">
          <button ref={menuButtonRef} className="grid h-9 w-9 cursor-pointer place-items-center rounded-full hover:bg-soft" onClick={() => setMobileNavOpen(true)} aria-label="메뉴 열기"><Menu size={20} /></button>
          <div className="ml-2 flex items-center gap-2 text-sm font-bold text-deep"><BookOpenCheck size={18} />담임수첩</div>
        </header>
        <main id="main">{children}</main>
      </div>

      <button onClick={() => setRecordOpen(true)} className="no-print fixed right-5 bottom-20 z-40 grid h-14 w-14 cursor-pointer place-items-center rounded-full bg-deep text-white shadow-xl transition hover:-translate-y-0.5 md:right-9 md:bottom-9" aria-label="빠른 기록 남기기">
        <Plus size={25} />
      </button>

      <nav className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white px-1 pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="모바일 메뉴">
        {navigation.map((item) => {
          const Icon = item.icon;
          return <Link key={item.href} href={item.href} className={clsx("flex flex-col items-center gap-1 py-2 text-[10px] font-bold", isActive(pathname, item.href) ? "text-primary" : "text-steel")}><Icon size={19} />{item.shortLabel}</Link>;
        })}
      </nav>

      <Modal open={recordOpen} onOpenChange={setRecordOpen} title="기록 남기기" description="빠른 기록은 AI가 분류를 제안하고, 상세 기록은 모든 항목을 직접 지정합니다.">
        <RecordComposer onSaved={() => setRecordOpen(false)} />
      </Modal>
    </div>
  );
}

function isActive(pathname: string, href: string) {
  return pathname === href || (href !== "/today" && pathname.startsWith(href));
}

/**
 * 데스크톱 사이드바와 모바일 서랍이 공유하는 내용.
 * 둘 중 하나만 접근성 트리에 존재한다 — 데스크톱 사이드바는 모바일에서 display:none,
 * 서랍은 닫혀 있을 때 언마운트된다.
 */
function SidebarContent({ pathname, onNavigate, closeButton }: {
  pathname: string;
  onNavigate?: () => void;
  closeButton?: React.ReactNode;
}) {
  const app = useAppData();
  const workspace = app.workspace;
  const openTasks = app.tasks.filter((task) => task.status !== "완료");
  const todayCount = openTasks.filter((task) => task.dueDate && daysFromToday(task.dueDate) <= 0).length
    + app.reviewCount;

  return (
    <>
      <div className="flex items-center gap-3 px-3 pb-6">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-deep text-sm font-black text-white">담</div>
        <div>
          <div className="font-bold tracking-tight text-deep">담임수첩</div>
          <div className="text-[11px] text-steel">학생업무 운영 도구</div>
        </div>
        {closeButton}
      </div>

      <nav className="space-y-1" aria-label="주요 메뉴">
        {navigation.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} onClick={onNavigate} className={clsx(
              "flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-semibold transition",
              active ? "bg-deep text-white" : "text-ink hover:bg-soft",
            )}>
              <Icon size={17} strokeWidth={2.2} /><span className="flex-1">{item.label}</span>
              {item.href === "/today" && todayCount > 0 && <NavCount active={active}>{todayCount}</NavCount>}
              {item.href === "/tasks" && openTasks.length > 0 && <NavCount active={active}>{openTasks.length}</NavCount>}
            </Link>
          );
        })}
      </nav>

      <div className="mt-4 border-t border-line px-3 pt-4 text-[10px] font-bold tracking-wider text-steel">프로토타입</div>
      <Link href="/m/record" onClick={onNavigate} className="mt-1 flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-semibold text-ink hover:bg-soft"><Smartphone size={17} />모바일 기록</Link>
      <div className="mt-auto border-t border-line px-3 pt-3">
        <div className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-soft text-sm font-bold text-deep">{workspace.teacherName[0] ?? "교"}</div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-deep">{workspace.teacherName}</div>
            <div className="truncate text-[11px] text-steel">{workspace.academicYear}학년도 · {workspace.grade}-{workspace.className} 담임</div>
          </div>
        </div>
        {workspace.demo && <div className="mt-2 pl-10 text-[10px] font-semibold text-attention">데모 모드 · 새로고침 시 초기화</div>}
      </div>
    </>
  );
}

function NavCount({ active, children }: { active: boolean; children: React.ReactNode }) {
  return <span className={clsx("rounded-full px-2 py-0.5 text-[11px] font-bold", active ? "bg-white/15 text-white" : "bg-soft text-steel")}>{children}</span>;
}
