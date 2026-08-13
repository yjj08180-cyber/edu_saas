"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowRight, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAuthRedirectOrigin } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/client";

type Notice = { text: string; tone: "info" | "error" };

export function LoginForm({ next = "/today", error: initialError, demoAllowed = false }: { next?: string; error?: string; demoAllowed?: boolean }) {
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState<Notice | null>(
    initialError ? { text: initialError, tone: "error" } : null,
  );
  const [pending, startTransition] = useTransition();
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  const submit = () => {
    if (!configured) return;
    if (!/^\S+@\S+\.\S+$/.test(email)) return setNotice({ text: "이메일 주소를 확인하세요.", tone: "error" });
    startTransition(async () => {
      const supabase = createClient();
      const origin = getAuthRedirectOrigin(window.location.origin);
      // 프록시가 보호 경로에서 튕겨내며 넘겨준 목적지를 매직링크에 실어 보낸다.
      // 이게 없으면 교사는 열려던 학생 상세를 눈앞에 두고 늘 /today로 떨어진다.
      // `next`는 서버에서 이미 내부 경로로 좁혀졌고, /auth/confirm이 한 번 더 검증한다.
      const confirmUrl = `${origin}/auth/confirm?next=${encodeURIComponent(next)}`;
      const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: confirmUrl } });
      setNotice(error
        ? { text: error.message, tone: "error" }
        : { text: "로그인 링크를 보냈습니다. 이메일을 확인하세요.", tone: "info" });
    });
  };
  return <div className="grid min-h-screen bg-soft lg:grid-cols-2"><section className="hidden bg-deep p-14 text-white lg:flex lg:flex-col"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-white text-sm font-black text-deep">담</div><span className="text-lg font-bold">담임수첩</span></div><div className="my-auto max-w-lg"><p className="text-5xl leading-tight font-bold tracking-[-0.05em]">기록은 10초,<br />후속업무는 빠짐없이.</p><p className="mt-6 text-lg leading-8 text-white/65">학생 기록, 상담, 제출 확인을 한 흐름으로 연결합니다. AI는 제안하고 결정은 교사가 합니다.</p></div><div className="flex items-center gap-2 text-xs text-white/50"><ShieldCheck size={15} />명렬 원본 미저장 · 실명 마스킹 · 교사 확인 필수</div></section><main className="flex items-center justify-center p-6"><div className="w-full max-w-md rounded-3xl border border-line bg-white p-8 sm:p-10"><div className="mb-8 lg:hidden"><div className="grid h-10 w-10 place-items-center rounded-xl bg-deep text-sm font-black text-white">담</div></div><h1 className="text-3xl font-bold tracking-tight text-deep">담임수첩 시작하기</h1><p className="mt-2 text-sm leading-6 text-steel">비밀번호 없이 이메일로 안전하게 로그인합니다.</p>{configured ? <div className="mt-8"><label className="text-xs font-bold text-steel" htmlFor="email">이메일</label><div className="relative mt-2">{/* impeccable-waiver: text-stone(3.07:1)은 장식 아이콘 전용. 텍스트 용도는 전부 steel로 승격됨. */}<Mail className="absolute top-1/2 left-3.5 -translate-y-1/2 text-stone" size={17} /><input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} onKeyDown={(event) => event.key === "Enter" && submit()} className="w-full rounded-xl border border-line py-3 pr-3 pl-10 text-sm" placeholder="teacher@school.kr" /></div><Button className="mt-4 w-full" size="lg" onClick={submit} disabled={pending}>{pending ? "전송 중…" : "로그인 링크 받기"}<ArrowRight size={16} /></Button></div> : demoAllowed ? <div className="mt-8 rounded-2xl bg-tint-attention p-5"><div className="text-sm font-bold text-on-attention">데모 모드</div><p className="mt-1 text-xs leading-5 text-on-attention">Supabase 환경변수가 없어 샘플 데이터로 실행됩니다. 입력 내용은 새로고침하면 초기화됩니다.</p><Link href="/today" className="mt-4 inline-flex items-center gap-2 rounded-full bg-deep px-5 py-3 text-sm font-bold text-white">데모 둘러보기 <ArrowRight size={15} /></Link></div> : <div role="alert" className="mt-8 rounded-2xl bg-tint-critical p-5 text-sm font-semibold text-on-critical">서버 로그인 설정이 완료되지 않았습니다. 관리자에게 문의하세요.</div>}{notice && <div role={notice.tone === "error" ? "alert" : "status"} className={`mt-4 text-xs font-semibold leading-5 ${notice.tone === "error" ? "text-critical" : "text-primary-deep"}`}>{notice.text}</div>}<p className="mt-8 text-[11px] leading-5 text-steel">계속하면 서비스 이용약관과 개인정보 처리방침에 동의하게 됩니다.</p></div></main></div>;
}
