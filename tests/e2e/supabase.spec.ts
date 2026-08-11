import { expect, test } from "@playwright/test";

test.describe("로컬 Supabase 연동", () => {
  test.skip(process.env.E2E_SUPABASE !== "true", "로컬 Supabase 연동 실행에서만 사용합니다.");

  test("로그인부터 명렬·업무·기록 영속화까지 연결된다", async ({ page, request }) => {
    const email = `teacher-${Date.now()}@example.com`;

    await page.goto("/login");
    await page.getByLabel("이메일").fill(email);
    await page.getByRole("button", { name: "로그인 링크 받기" }).click();
    await expect(page.getByRole("status")).toContainText("로그인 링크를 보냈습니다");

    let messageId = "";
    await expect.poll(async () => {
      const response = await request.get("http://127.0.0.1:54324/api/v1/messages");
      if (!response.ok()) return "";
      const payload = await response.json() as { messages?: Array<Record<string, unknown>> };
      const message = payload.messages?.find((item) => JSON.stringify(item).includes(email));
      messageId = typeof message?.ID === "string" ? message.ID : "";
      return messageId;
    }).not.toBe("");

    const messageResponse = await request.get(`http://127.0.0.1:54324/api/v1/message/${messageId}`);
    expect(messageResponse.ok()).toBeTruthy();
    const message = await messageResponse.json() as Record<string, unknown>;
    const body = JSON.stringify(message).replaceAll("&amp;", "&").replaceAll("\\u0026", "&");
    const magicLink = body.match(/https?:\/\/[^"' <>\\]+\/auth\/v1\/verify\?[^"' <>\\]+/)?.[0];
    expect(magicLink).toBeTruthy();

    await page.goto(magicLink!);
    await expect(page).toHaveURL(/\/today$/);
    await expect(page.getByRole("heading", { name: "오늘의 업무" })).toBeVisible();

    await page.goto("/settings/roster");
    await page.getByRole("button", { name: "샘플로 체험" }).click();
    await page.getByRole("button", { name: "다음 — 미리보기" }).click();
    await page.getByRole("button", { name: "3명 등록" }).click();
    await expect(page.getByRole("heading", { name: "명렬 등록 완료" })).toBeVisible();

    await page.goto("/students");
    await expect(page.getByRole("heading", { name: /3학년 2반 · 3명/ })).toBeVisible();
    await page.reload();
    await expect(page.getByText("새학생1", { exact: true }).first()).toBeVisible();

    await page.goto("/tasks");
    await page.getByRole("button", { name: "새 업무" }).first().click();
    await page.getByLabel("업무 제목").fill("로컬 연동 확인");
    await page.getByRole("button", { name: /1 새학생1/ }).click();
    await page.getByRole("button", { name: "업무 만들기" }).click();
    await expect(page.getByText("로컬 연동 확인", { exact: true })).toBeVisible();

    await page.goto("/m/record");
    await page.getByLabel("관찰 기록").fill("새학생1 수행평가 자료 안 가져옴. 금요일까지 재제출");
    await page.getByRole("button", { name: "AI 분석" }).click();
    await expect(page.getByText("AI 제안 · 확인 후 저장")).toBeVisible();
    await page.getByRole("button", { name: /저장 — 기록 \+ 업무/ }).click();

    await page.goto("/tasks");
    await page.reload();
    await expect(page.getByText("로컬 연동 확인", { exact: true })).toBeVisible();
    await expect(page.getByText("재제출 확인", { exact: true })).toBeVisible();
  });
});
