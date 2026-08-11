import { describe, expect, it } from "vitest";
import { getAuthRedirectOrigin } from "@/lib/site-url";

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
