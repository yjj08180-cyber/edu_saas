import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV === "development";
const isLocalSupabaseE2E = process.env.E2E_SUPABASE === "true";
const allowsLocalHttp = isDevelopment || isLocalSupabaseE2E;
const configuredSupabaseOrigin = (() => {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
    return url.protocol === "https:" || (allowsLocalHttp && url.protocol === "http:")
      ? url.origin
      : undefined;
  } catch {
    return undefined;
  }
})();
const connectSources = [
  "'self'",
  "https://*.supabase.co",
  "wss://*.supabase.co",
  ...(configuredSupabaseOrigin ? [configuredSupabaseOrigin] : []),
  ...(allowsLocalHttp
    ? ["http://127.0.0.1:*", "http://localhost:*", "ws://127.0.0.1:*", "ws://localhost:*"]
    : []),
];
const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' blob: data:",
      "font-src 'self' data:",
      `connect-src ${connectSources.join(" ")}`,
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      ...(!allowsLocalHttp ? ["upgrade-insecure-requests"] : []),
    ].join("; "),
  },
  ...(!allowsLocalHttp
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
    : []),
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: ["127.0.0.1"],
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      {
        source: "/(today|students|tasks|student-records|settings|m|login|auth)(.*)",
        headers: [{ key: "Cache-Control", value: "private, no-store, max-age=0" }],
      },
      {
        // 폰트 자산은 경로에 버전이 박혀 있어(/fonts/pretendard-1.3.9/) 내용이
        // 바뀌면 경로도 바뀐다. 따라서 immutable이 안전하다. Next는 public/ 파일에
        // 장기 캐시를 걸지 않으므로 명시하지 않으면 매 방문마다 재검증한다.
        source: "/fonts/(.*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
