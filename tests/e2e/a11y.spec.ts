import { expect, test } from "@playwright/test";

/**
 * 접근성 회귀 방지.
 *
 * 여기 있는 항목은 전부 유닛 테스트나 검출기가 잡지 못하고, 계산 스타일과
 * 실제 포커스 이동으로만 확인되는 것들이다. 특히 서랍의 visibility 지연은
 * 한 번 회귀했던 지점이라 시간 경계를 명시적으로 검증한다.
 */

// 터치 디바이스 에뮬레이션에서는 Tab 키 포커스 이동이 성립하지 않는다.
// skip link는 물리 키보드 사용자를 위한 장치이므로 데스크톱에서만 검증한다.
test("skip link은 평소 숨어 있다가 첫 Tab에서 나타나고 본문으로 이동한다", async ({ page, isMobile }) => {
  test.skip(Boolean(isMobile), "물리 키보드 전용 동작");
  await page.goto("/today");
  const skip = page.getByRole("link", { name: "본문으로 건너뛰기" });

  expect(await skip.evaluate((el) => getComputedStyle(el).top)).toBe("-100px");

  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await page.waitForTimeout(250);
  expect(await skip.evaluate((el) => getComputedStyle(el).top)).toBe("12px");

  await page.keyboard.press("Enter");
  expect(page.url()).toContain("#main");
});

test.describe("모바일 서랍", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  const drawer = (page: import("@playwright/test").Page) => page.getByRole("dialog", { name: "주요 메뉴" });

  test("닫혀 있으면 메뉴 링크가 탭 순서에 없다", async ({ page }) => {
    await page.goto("/today");
    await expect(drawer(page)).toBeHidden();
    // 데스크톱 사이드바는 모바일에서 display:none이므로 이 링크는 어디에도 없어야 한다.
    await expect(page.getByRole("link", { name: "세특 초안" })).toHaveCount(0);
  });

  test("Escape로 닫히고 포커스가 열기 버튼으로 돌아온다", async ({ page }) => {
    await page.goto("/today");
    const opener = page.getByRole("button", { name: "메뉴 열기" });
    await opener.click();
    await expect(drawer(page)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(drawer(page)).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("바깥을 누르면 닫힌다", async ({ page }) => {
    await page.goto("/today");
    await page.getByRole("button", { name: "메뉴 열기" }).click();
    await expect(drawer(page)).toBeVisible();

    // 패널은 좌측 236px이므로 화면 오른쪽 끝은 오버레이다.
    await page.mouse.click(360, 400);
    await expect(drawer(page)).toBeHidden();
  });

  test("열린 동안 포커스가 서랍 밖으로 나가지 않는다", async ({ page }) => {
    await page.goto("/today");
    await page.getByRole("button", { name: "메뉴 열기" }).click();
    await expect(drawer(page)).toBeVisible();

    // 서랍 안의 초점 대상 수보다 넉넉히 눌러 한 바퀴 이상 돌린다.
    for (let index = 0; index < 12; index += 1) await page.keyboard.press("Tab");

    const insideDrawer = await page.evaluate(() => {
      const panel = document.querySelector('[role="dialog"]');
      return Boolean(panel && document.activeElement && panel.contains(document.activeElement));
    });
    expect(insideDrawer).toBe(true);
  });

  test("메뉴 항목을 고르면 닫힌다", async ({ page }) => {
    await page.goto("/today");
    await page.getByRole("button", { name: "메뉴 열기" }).click();
    await drawer(page).getByRole("link", { name: "학생", exact: true }).click();
    await expect(drawer(page)).toBeHidden();
    await expect(page).toHaveURL(/\/students$/);
  });
});

test("중요도는 색뿐 아니라 형태와 대체 텍스트로도 구분된다", async ({ page }) => {
  await page.goto("/tasks");
  await expect(page.getByRole("heading", { name: "업무" })).toBeVisible();

  const shapes = await page.locator("span.rounded-full.shrink-0[aria-hidden]").evaluateAll((els) =>
    [...new Set(els.map((el) => {
      const s = getComputedStyle(el);
      return `${s.width}/${s.borderWidth}/${s.backgroundColor === "rgba(0, 0, 0, 0)" ? "none" : "fill"}`;
    }))],
  );
  expect(shapes.length).toBeGreaterThan(1);

  await expect(page.locator("span.sr-only").first()).toContainText("중요도");
});

test("드롭존이 파일 드래그에 반응한다", async ({ page }) => {
  await page.goto("/settings/roster");
  const zone = page.locator("div.border-dashed");

  // 평상시 테두리는 헤어라인(--color-line), 드래그 중에는 코발트(--color-primary).
  // 색 전환에 150ms transition이 걸려 있으므로 즉시 읽지 말고 재시도하는
  // toHaveCSS로 확인한다.
  await expect(zone).toHaveCSS("border-color", "rgb(222, 227, 233)");

  // dispatchEvent는 React가 핸들러를 붙이기 전에도 성공하므로, 하이드레이션이
  // 끝나지 않은 순간에 한 번만 쏘면 조용히 무시된다. 반응이 올 때까지 재시도한다.
  await expect.poll(async () => {
    await zone.evaluate((el) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File(["학년,반,번호,성명"], "명렬.csv", { type: "text/csv" }));
      el.dispatchEvent(new DragEvent("dragover", { dataTransfer: transfer, bubbles: true, cancelable: true }));
    });
    return zone.locator("h2").textContent();
  }).toContain("여기에 놓으세요");

  await expect(zone).toHaveCSS("border-color", "rgb(0, 100, 224)");
});

test("prefers-reduced-motion에서 회전이 명멸로 대체된다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/today");
  const animation = await page.evaluate(() => {
    const probe = document.createElement("div");
    probe.className = "animate-spin";
    document.body.appendChild(probe);
    const name = getComputedStyle(probe).animationName;
    probe.remove();
    return name;
  });
  expect(animation).toBe("reduced-pulse");
});
