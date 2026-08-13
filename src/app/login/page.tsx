import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth";
import { hasSupabaseConfig, isDemoModeAllowed } from "@/lib/env";
import { safeNextPath } from "@/lib/site-url";

export const metadata: Metadata = { title: "로그인" };

/**
 * `next`와 `error`는 서버에서 읽어 props로 내린다. 클라이언트에서 `useSearchParams`를
 * 쓰면 Suspense 경계가 필요한데, 이 페이지에 그럴 이유가 없다.
 *
 * - `next`: 프록시가 보호 경로에서 튕겨낼 때 붙인다(`lib/supabase/proxy.ts`).
 * - `error`: `/auth/confirm`이 인증 실패 시 붙인다. 이걸 표시하지 않으면 링크가
 *   만료된 교사는 아무 설명 없이 로그인 화면만 다시 보게 된다.
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  if (hasSupabaseConfig() && await getCurrentUser()) redirect("/today");
  const { next, error } = await searchParams;
  return <LoginForm next={safeNextPath(next)} error={error} demoAllowed={isDemoModeAllowed()} />;
}
