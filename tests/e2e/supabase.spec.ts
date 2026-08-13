import { expect, test } from "@playwright/test";

const inbucketUrl = process.env.SUPABASE_INBUCKET_URL ?? "http://127.0.0.1:54324";

test.describe("로컬 Supabase 연동", () => {
  test.skip(process.env.E2E_SUPABASE !== "true", "로컬 Supabase 연동 실행에서만 사용합니다.");

  test("로그인부터 명렬·업무·기록 영속화까지 연결된다", async ({ page, request }) => {
    const email = `teacher-${Date.now()}@example.com`;

    // `?next=`를 달고 들어간다. 프록시가 보호 경로에서 튕겨낼 때 붙이는 값이며,
    // 폼 → 매직링크 → /auth/confirm 을 거쳐 최종 착지 지점이 되어야 한다.
    // 이전에는 폼이 이 값을 읽지 않아 항상 /today로 떨어졌다.
    await page.goto("/login?next=%2Ftasks");
    await page.getByLabel("이메일").fill(email);
    await page.getByRole("button", { name: "로그인 링크 받기" }).click();
    await expect(page.getByRole("status")).toContainText("로그인 링크를 보냈습니다");

    let messageId = "";
    await expect.poll(async () => {
      const response = await request.get(`${inbucketUrl}/api/v1/messages`);
      if (!response.ok()) return "";
      const payload = await response.json() as { messages?: Array<Record<string, unknown>> };
      const message = payload.messages?.find((item) => JSON.stringify(item).includes(email));
      messageId = typeof message?.ID === "string" ? message.ID : "";
      return messageId;
    }).not.toBe("");

    const messageResponse = await request.get(`${inbucketUrl}/api/v1/message/${messageId}`);
    expect(messageResponse.ok()).toBeTruthy();
    const message = await messageResponse.json() as Record<string, unknown>;
    const body = JSON.stringify(message).replaceAll("&amp;", "&").replaceAll("\\u0026", "&");
    const magicLink = body.match(/https?:\/\/[^"' <>\\]+\/auth\/v1\/verify\?[^"' <>\\]+/)?.[0];
    expect(magicLink).toBeTruthy();

    await page.goto(magicLink!);
    await expect(page).toHaveURL(/\/tasks$/);
    await expect(page.getByRole("heading", { name: "업무" })).toBeVisible();

    await page.goto("/today");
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

    await page.goto("/student-records");
    await page.getByRole("button", { name: "진로와 직업 · 미작성" }).first().click();
    await page.getByRole("button", { name: "과제·평가 ×1" }).click();
    await page.getByRole("button", { name: "선택 근거로 블록 추가" }).click();
    await page.getByLabel("과제·평가 블록 내용").fill("수행평가 자료를 준비하지 않은 사실을 관찰함.");
    await page.locator("section").filter({ hasText: "블록 에디터" })
      .getByRole("button", { name: "확정", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("검증 XLSX로 내보낼 수 있습니다");

    await page.getByRole("button", { name: "학생 목록" }).click();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("link", { name: "진로와 직업 검증 XLSX" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^진로와 직업_\d{4}-\d{2}-\d{2}_검증\.xlsx$/);
    expect(await download.path()).toBeTruthy();
  });
});
