import { afterEach, describe, expect, it, vi } from "vitest";
import { getSiteOrigin } from "@/lib/site-url";

describe("getSiteOrigin", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses the configured production origin first", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://teacher-note.example.com/");
    vi.stubEnv("NEXT_PUBLIC_VERCEL_URL", "preview.vercel.app");

    expect(getSiteOrigin("http://localhost:3000")).toBe("https://teacher-note.example.com");
  });

  it("uses the Vercel deployment URL for previews", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_VERCEL_URL", "edu-saas-feature.vercel.app");

    expect(getSiteOrigin("http://localhost:3000")).toBe("https://edu-saas-feature.vercel.app");
  });

  it("falls back to the browser origin locally", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_VERCEL_URL", "");

    expect(getSiteOrigin("http://localhost:3000/")).toBe("http://localhost:3000");
  });
});
