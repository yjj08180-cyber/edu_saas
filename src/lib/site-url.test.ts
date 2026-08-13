import { describe, expect, it } from "vitest";
import { getAuthRedirectOrigin, safeNextPath } from "@/lib/site-url";

describe("getAuthRedirectOrigin", () => {
  it("keeps the staged deployment origin", () => {
    expect(getAuthRedirectOrigin("https://edu-saas-staged.vercel.app/"))
      .toBe("https://edu-saas-staged.vercel.app");
  });

  it("keeps the local development origin", () => {
    expect(getAuthRedirectOrigin("http://localhost:3000/"))
      .toBe("http://localhost:3000");
  });
});

describe("safeNextPath", () => {
  it("keeps an internal path", () => {
    expect(safeNextPath("/students/abc")).toBe("/students/abc");
    expect(safeNextPath("/students/abc?tab=records#latest")).toBe("/students/abc?tab=records#latest");
  });

  it("falls back when the path is missing", () => {
    expect(safeNextPath(null)).toBe("/today");
    expect(safeNextPath("")).toBe("/today");
  });

  it("rejects paths that can leave the origin", () => {
    expect(safeNextPath("//evil.example")).toBe("/today");
    expect(safeNextPath("/\\evil.example")).toBe("/today");
    expect(safeNextPath("https://evil.example")).toBe("/today");
    expect(safeNextPath("javascript:alert(1)")).toBe("/today");
    expect(safeNextPath("/\tevil.example")).toBe("/today");
    expect(safeNextPath("/%09/evil.example")).toBe("/today");
    expect(safeNextPath("/%0a/evil.example")).toBe("/today");
    expect(safeNextPath("/%5cevil.example")).toBe("/today");
    expect(safeNextPath("/%255cevil.example")).toBe("/today");
    expect(safeNextPath("/%2f%2fevil.example")).toBe("/today");
    expect(safeNextPath("/%252f%252fevil.example")).toBe("/today");
    expect(safeNextPath("/%E0%A4%A")).toBe("/today");
  });
});
