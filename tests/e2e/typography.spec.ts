import { expect, test } from "@playwright/test";

/**
 * Pretendard 자체 호스팅 회귀 방지.
 *
 * 이전에는 font-family에 이름만 적혀 있고 폰트 파일이 로드되지 않아 한글이
 * OS 기본 서체로 폴백됐다. 이름만 남고 자산이 사라져도 화면은 그럴듯하게
 * 보이므로 육안으로는 알아채기 어렵다 — 실제 로드 여부를 단언한다.
 */

test("한글 본문이 Pretendard로 렌더된다", async ({ page }) => {
  await page.goto("/today");
  await expect(page.getByRole("heading", { name: "오늘의 업무" })).toBeVisible();

  // 폰트 로딩 완료를 기다린 뒤 실제 사용 가능 여부를 확인한다.
  await page.evaluate(() => document.fonts.ready);
  const available = await page.evaluate(() => document.fonts.check('16px "Pretendard Variable"'));
  expect(available).toBe(true);

  const loaded = await page.evaluate(() =>
    [...document.fonts].filter((f) => f.family === "Pretendard Variable" && f.status === "loaded").length,
  );
  expect(loaded).toBeGreaterThan(0);
});

test("동적 서브셋이 필요한 청크만 내려받는다", async ({ page }) => {
  await page.goto("/today");
  await page.evaluate(() => document.fonts.ready);

  // 네트워크 이벤트가 아니라 Resource Timing으로 센다. 폰트에는 immutable 캐시가
  // 걸려 있어 두 번째 방문부터는 네트워크 요청이 발생하지 않지만, 페이지가 실제로
  // 필요로 한 청크 수는 캐시 여부와 무관하게 여기에 남는다.
  const chunks = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((entry) => /\/fonts\/pretendard-[\d.]+\/.*\.woff2$/.test(entry.name))
      .map((entry) => (entry as PerformanceResourceTiming).decodedBodySize),
  );

  const total = chunks.reduce((sum, size) => sum + size, 0);
  console.log(`  필요한 청크 ${chunks.length}개 · ${(total / 1024).toFixed(0)} KB`);

  expect(chunks.length).toBeGreaterThan(0);
  // 전체 한글 단일 파일은 약 2.0MB다. 동적 서브셋의 존재 이유가 이 차이이므로,
  // 한 페이지가 그에 근접하면 서브셋이 무력화된 것이다.
  expect(total).toBeLessThan(1_200_000);
});

test("라틴 글리프는 Montserrat, 한글은 Pretendard가 담당한다", async ({ page }) => {
  await page.goto("/today");
  await page.evaluate(() => document.fonts.ready);

  const stack = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  const montserratFirst = stack.indexOf("montserrat") >= 0 || stack.indexOf("Montserrat") >= 0;
  expect(montserratFirst).toBe(true);
  // Pretendard가 Montserrat 뒤에 와야 라틴은 Montserrat, 한글은 Pretendard가 그린다.
  expect(stack.indexOf("Pretendard")).toBeGreaterThan(0);
});
