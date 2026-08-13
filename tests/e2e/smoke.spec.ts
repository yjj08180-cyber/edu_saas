import { expect, test } from "@playwright/test";

test("데모 대시보드와 주요 경로가 열린다", async ({ page, isMobile }) => {
  await page.goto("/today");
  await expect(page.getByRole("heading", { name: "오늘의 업무" })).toBeVisible();
  await expect(page.getByText("오늘 마감 · 지연")).toBeVisible();
  const navigation = page.getByRole("navigation", { name: isMobile ? "모바일 메뉴" : "주요 메뉴" });
  await navigation.getByRole("link", { name: "학생", exact: true }).click();
  await expect(page.getByRole("heading", { name: /3학년 2반/ })).toBeVisible();
});

test("모바일 빠른 기록에서 AI 제안을 만든다", async ({ page }) => {
  await page.goto("/m/record");
  await expect(page.getByRole("heading", { name: "빠른 기록" })).toBeVisible();
  await page.getByLabel("관찰 기록").fill("박서연 수행평가 자료 안 가져옴. 금요일까지 재제출");
  await page.getByRole("button", { name: "AI 분석" }).click();
  await expect(page.getByText("AI 제안 · 확인 후 저장")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("button", { name: /저장 — 기록 \+ 업무/ })).toBeVisible();
});

test("오늘 화면에서 AI 제안을 수정할 수 있다", async ({ page }) => {
  await page.goto("/today");
  await page.getByRole("button", { name: "수정·확인" }).click();
  await expect(page.getByRole("dialog")).toContainText("AI 제안 수정·확인");
  await expect(page.getByLabel("요약")).toHaveValue("지각 3회로 다음 주 상담 필요");
  await expect(page.getByLabel("후속업무 만들기")).toBeChecked();
});

test("명렬 파일의 민감 컬럼과 기존 번호 충돌을 표시한다", async ({ page }) => {
  await page.goto("/settings/roster");
  await page.getByRole("button", { name: "샘플로 체험" }).click();
  await expect(page.getByText("주민등록번호", { exact: true })).toBeVisible();
  await expect(page.getByText("자동 제외").first()).toBeVisible();
  await page.getByRole("button", { name: "다음 — 미리보기" }).click();
  await expect(page.getByText("충돌 3건")).toBeVisible();
});
