import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth";
import { hasSupabaseConfig } from "@/lib/env";

export const metadata: Metadata = { title: "로그인" };
export default async function LoginPage() {
  if (hasSupabaseConfig() && await getCurrentUser()) redirect("/today");
  return <LoginForm />;
}
