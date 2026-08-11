import { cache } from "react";
import { hasSupabaseConfig } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  demo: boolean;
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (!hasSupabaseConfig()) {
    return { id: "demo-user", email: "jihyun.kim@school.kr", name: "김지현", demo: true };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  const email = typeof data.claims.email === "string" ? data.claims.email : "";
  const metadata = data.claims.user_metadata;
  const name = metadata && typeof metadata === "object" && "full_name" in metadata
    ? String(metadata.full_name)
    : email.split("@")[0] || "교사";
  return { id: data.claims.sub, email, name, demo: false };
});
