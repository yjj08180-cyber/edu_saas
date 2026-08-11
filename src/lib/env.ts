export function hasSupabaseConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

export function isLiveAiEnabled(): boolean {
  return process.env.OPENAI_LIVE_DATA_ENABLED === "true" && Boolean(process.env.OPENAI_API_KEY);
}
