export function hasSupabaseConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

/** Demo data is a local-development convenience, never a deployment fallback. */
export function isDemoModeAllowed(): boolean {
  return !hasSupabaseConfig()
    && process.env.NODE_ENV === "development"
    && !["preview", "production"].includes(process.env.APP_ENV ?? process.env.VERCEL_ENV ?? "");
}

export function isLiveAiEnabled(): boolean {
  return process.env.OPENAI_LIVE_DATA_ENABLED === "true" && Boolean(process.env.OPENAI_API_KEY);
}
