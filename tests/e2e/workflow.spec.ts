import { expect, test } from "@playwright/test";

/**
 * 학기 말 대량 처리 동선(제품 원칙 3번)과 정보 위계에 관한 회귀 방지.
 * 전부 "화면이 무엇을 먼저 말하는가"에 관한 것이라 토큰 검출기가 잡지 못한다.
 */

test.describe("세특 편집기 진척 표시", () => {
  test("편집기 안에서 확정 진행률과 현재 위치를 보여준다", async ({ page }) => {
    await page.goto("/student-records");
    await page.getByRole("button", { name: /진로와 직업 ·/ }).first().click();

    const progress = page.getByRole("progressbar", { name: "진로와 직업 확정 진행률" });
    await expect(progress).toBeVisible();

    const max = await progress.getAttribute("aria-valuemax");
    const now = await progress.getAttribute("aria-valuenow");
    expect(Number(max)).toBeGreaterThan(0);
    expect(Number(now)).toBeGreaterThanOrEqual(0);

    await expect(page.getByText(/\d+명 중 \d+번째/)).toBeVisible();
    await expect(page.getByText(new RegExp(`${now}/${max} 확정`))).toBeVisible();
  });

  test("다음 미확정 버튼이 확정된 학생을 건너뛴다", async ({ page }) => {
    await page.goto("/student-records");
    await page.getByRole("button", { name: /진로와 직업 ·/ }).first().click();

    const positionOf = async () => {
      const text = await page.getByText(/\d+명 중 \d+번째/).textContent();
      return Number(text?.match(/중 (\d+)번째/)?.[1]);
    };

    const before = await positionOf();
    await page.getByRole("button", { name: /다음 미확정/ }).click();
    const after = await positionOf();

    expect(after).not.toBe(before);
    // 도착한 학생은 확정 상태가 아니어야 한다. 편집기 헤더의 상태 표시로 확인한다.
    await expect(page.getByText("확정됨 — 나이스 업로드 양식으로 내보낼 수 있습니다.")).toHaveCount(0);
  });

  test("확정하면 진행률이 오른다", async ({ page }) => {
    await page.goto("/student-records");
    await page.getByRole("button", { name: /진로와 직업 ·/ }).first().click();

    const progress = page.getByRole("progressbar", { name: "진로와 직업 확정 진행률" });
    const before = Number(await progress.getAttribute("aria-valuenow"));

    // 상태 배지에도 "확정" 텍스트가 있으므로 블록 에디터 섹션으로 좁힌다.
    const editor = page.locator("section").filter({ hasText: "블록 에디터" });
    const confirm = editor.getByRole("button", { name: "확정", exact: true });
    if (await confirm.isEnabled()) {
      await confirm.click();
      await expect(progress).toHaveAttribute("aria-valuenow", String(before + 1));
    }
  });
});

test.describe("업무 필터 접기", () => {
  test("기본은 접혀 있고 펼치면 전체 선택지가 나온다", async ({ page }) => {
    await page.goto("/tasks");
    const toggle = page.getByRole("button", { name: /필터/ });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("button", { name: "담임업무", exact: true })).toHaveCount(0);

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("button", { name: "담임업무", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "진행 중", exact: true })).toBeVisible();
  });

  test("접힌 상태에서도 적용된 필터와 표시 건수가 보인다", async ({ page }) => {
    await page.goto("/tasks");
    await expect(page.getByText(/\d+건 표시/)).toBeVisible();

    await page.getByRole("button", { name: /필터/ }).click();
    await page.getByRole("button", { name: "부서업무", exact: true }).click();
    await page.getByRole("button", { name: /필터 1/ }).click();

    // 접혔어도 무엇이 걸려 있는지와 되돌릴 방법이 남아 있어야 한다.
    // 업무 행 배지에도 같은 문자열이 있으므로 적용된 필터 그룹으로 좁힌다.
    const applied = page.getByRole("group", { name: "적용된 필터" });
    await expect(applied.getByText("부서업무", { exact: true })).toBeVisible();
    const reset = applied.getByRole("button", { name: "초기화", exact: true });
    await expect(reset).toBeVisible();

    await reset.click();
    await expect(page.getByRole("button", { name: /^필터$/ })).toBeVisible();
  });

  test("접힘 상태의 컨트롤이 최소 타깃 크기를 지킨다", async ({ page }) => {
    await page.goto("/tasks");
    await page.getByRole("button", { name: /필터/ }).click();
    await page.getByRole("button", { name: "부서업무", exact: true }).click();
    await page.getByRole("button", { name: /필터 1/ }).click();

    // WCAG 2.2 AA 2.5.8 최소 24×24. 텍스트만 있는 버튼은 패딩 없이 두면 쉽게 미달한다.
    for (const name of [/필터 1/, /^초기화$/]) {
      const box = await page.getByRole("button", { name }).boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(24);
      expect(box!.height).toBeGreaterThanOrEqual(24);
    }
  });
});

test("오늘 대시보드는 마감·지연을 전폭으로 먼저 놓는다", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/today");

  // 렌더 전에 boundingBox를 읽으면 null이 돌아온다. 카드가 붙을 때까지 기다린다.
  await expect(page.getByRole("heading", { name: "오늘의 업무" })).toBeVisible();
  const cards = page.locator("section.surface-card");
  const due = cards.filter({ hasText: "오늘 마감 · 지연" }).first();
  const others = cards.filter({ hasText: "확인 필요한 AI 기록" }).first();
  await expect(due).toBeVisible();
  await expect(others).toBeVisible();

  const dueBox = await due.boundingBox();
  const otherBox = await others.boundingBox();
  expect(dueBox && otherBox).toBeTruthy();
  // 전폭이므로 나머지 카드보다 넓고, 위에 있어야 한다.
  expect(dueBox!.width).toBeGreaterThan(otherBox!.width);
  expect(dueBox!.y).toBeLessThan(otherBox!.y);
});

test("학생 상세의 기록·미완료 업무·학적 카드는 같은 상단선에서 시작한다", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/students/student-8");

  const recordCard = page.locator('section[aria-label="학생 기록"] > .surface-card');
  const openTasksCard = page.locator('section[aria-labelledby="student-open-tasks-title"]');
  const enrollmentCard = page.locator('section[aria-labelledby="student-enrollment-title"]');
  await expect(recordCard).toBeVisible();
  await expect(openTasksCard).toBeVisible();
  await expect(enrollmentCard).toBeVisible();

  const [recordBox, openTasksBox, enrollmentBox] = await Promise.all([
    recordCard.boundingBox(),
    openTasksCard.boundingBox(),
    enrollmentCard.boundingBox(),
  ]);
  expect(recordBox && openTasksBox && enrollmentBox).toBeTruthy();

  // 세 카드가 한 행에 놓이고, 상단 경계가 서브픽셀 오차 없이 맞아야 한다.
  expect(recordBox!.x).toBeLessThan(openTasksBox!.x);
  expect(openTasksBox!.x).toBeLessThan(enrollmentBox!.x);
  expect(Math.abs(recordBox!.y - openTasksBox!.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(recordBox!.y - enrollmentBox!.y)).toBeLessThanOrEqual(1);
});

test("학생을 대기 목록에 연속 추가한 뒤 한 번에 등록한다", async ({ page }) => {
  await page.goto("/students");
  await page.getByRole("button", { name: "학생 추가" }).click();

  await expect(page.getByText("등록 학급")).toBeVisible();
  await expect(page.getByLabel("추가할 학생 번호")).toHaveValue("31");

  await page.getByLabel("추가할 학생 성명").fill("연속등록가");
  await page.getByLabel("추가할 학생 성명").press("Enter");
  await expect(page.getByRole("button", { name: "1명 최종 등록" })).toBeVisible();
  await expect(page.getByLabel("추가할 학생 번호")).toHaveValue("32");

  await page.getByLabel("추가할 학생 성명").fill("연속등록나");
  await page.getByRole("button", { name: "목록에 추가" }).click();
  await page.getByRole("button", { name: "2명 최종 등록" }).click();

  await expect(page.getByRole("status")).toContainText("2명의 학생을 등록했습니다.");
  await expect(page.getByRole("heading", { name: /3학년 2반.*32명/ })).toBeVisible();
  await expect(page.getByText("연속등록가")).toBeVisible();
  await expect(page.getByText("연속등록나")).toBeVisible();
});

test("사이드바 전환 지점이 860px 하나로 통일되어 있다", async ({ page }) => {
  const sidebar = page.locator("aside");

  // 859px — 아직 모바일. 사이드바는 숨고 모바일 헤더가 보인다.
  await page.setViewportSize({ width: 859, height: 900 });
  await page.goto("/today");
  await expect(sidebar).toBeHidden();
  await expect(page.getByRole("button", { name: "메뉴 열기" })).toBeVisible();

  // 861px — 데스크톱. 사이드바가 나오고 모바일 헤더는 사라진다.
  await page.setViewportSize({ width: 861, height: 900 });
  await expect(sidebar).toBeVisible();
  await expect(page.getByRole("button", { name: "메뉴 열기" })).toBeHidden();

  // 페이지 패딩도 같은 지점에서 바뀌어야 한다. 이전에는 CSS가 860px,
  // 앱 셸이 768px을 써서 그 사이 구간이 어긋났다.
  await expect(page.getByRole("heading", { name: "오늘의 업무" })).toBeVisible();
  const content = page.locator(".app-page").filter({ has: page.getByRole("heading", { name: "오늘의 업무" }) });
  const padding = await content.evaluate((el) => getComputedStyle(el).paddingLeft);
  expect(padding).toBe("44px");
});

/**
 * 공용 PC를 전제한 제품이라 세션을 끊을 수단이 항상 있어야 한다.
 * 데모 모드에는 끊을 세션이 없지만, 버튼이 존재하고 로그인 화면으로 빠져나가는
 * 경로가 살아 있는지는 여기서 지킨다.
 */
test("설정 > 계정에서 로그아웃하면 로그인 화면으로 나간다", async ({ page }) => {
  await page.goto("/settings/roster");
  await page.getByRole("button", { name: "계정" }).click();

  const signOut = page.getByRole("button", { name: "로그아웃" });
  await expect(signOut).toBeVisible();
  await signOut.click();

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "담임수첩 시작하기" })).toBeVisible();
});

/**
 * /auth/confirm이 실패 사유를 붙여 보내면 로그인 화면이 그것을 읽어 준다.
 * 이전에는 `?error=`를 아무도 읽지 않아, 링크가 만료된 교사는 설명 없이
 * 로그인 화면만 다시 봤다.
 *
 * (`?next=`가 매직링크까지 실려 가는지는 데모 모드에 이메일 폼이 없어 여기서
 * 확인할 수 없다. supabase.spec.ts가 실제 링크로 검증한다.)
 */
test("매직링크 실패 사유가 로그인 화면에 표시된다", async ({ page }) => {
  await page.goto("/login?error=%EB%A7%81%ED%81%AC%EA%B0%80%20%EB%A7%8C%EB%A3%8C%EB%90%98%EC%97%88%EC%8A%B5%EB%8B%88%EB%8B%A4.");
  // Next의 라우트 어나운서도 role="alert"라 폼 안으로 범위를 좁힌다.
  await expect(page.getByRole("main").getByRole("alert")).toContainText("링크가 만료되었습니다.");
});
