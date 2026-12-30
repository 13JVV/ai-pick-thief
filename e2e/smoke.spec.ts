// 스모크: 모임 털이와 보따리, 그리고 내 가게: 바로 시작 → 첫 브랜드 무료 구매 → ChatGPT 창고 튜토리얼 털이 성공.
// CI 에는 GenRank 키가 없으므로 데모 데이터(GAME_DEMO_DATA=1)로 돈다.
import { expect, test, type Page } from "@playwright/test";

/**
 * 도둑을 목표 칸까지 옮긴다. 느린 CI 에서는 키를 떼는 명령이 0.7초씩 늦게 닿아 시간으로 거리를 맞출 수 없으므로,
 * 페이지 안에서 프레임마다 위치를 보고 키를 누르고 뗀다. 목표에 닿거나 털이가 끝나면 멈춘다.
 */
async function walk(page: Page, axis: "x" | "y", target: number, tolerance = 0.3) {
  await page.evaluate(
    ({ axis, target, tolerance }) =>
      new Promise<void>((resolve, reject) => {
        const codes = axis === "x" ? [65, 68] : [87, 83]; // A·D, W·S
        let held = 0;
        const press = (code: number) => {
          if (code === held) return;
          if (held) window.dispatchEvent(new KeyboardEvent("keyup", { keyCode: held }));
          if (code) window.dispatchEvent(new KeyboardEvent("keydown", { keyCode: code }));
          held = code;
        };
        const until = performance.now() + 12_000;
        const tick = () => {
          const pos = document.querySelector<HTMLCanvasElement>("[data-testid=raid-canvas] canvas")?.dataset.thief;
          const gap = pos ? target - Number(pos.split(",")[axis === "x" ? 0 : 1]) : 0;
          if (!pos || Math.abs(gap) <= tolerance) {
            press(0);
            return resolve();
          }
          if (performance.now() > until) {
            press(0);
            return reject(new Error(`도둑이 목표(${axis}=${target})에 못 감: ${pos}`));
          }
          press(gap < 0 ? codes[0] : codes[1]);
          requestAnimationFrame(tick);
        };
        tick();
      }),
    { axis, target, tolerance },
  );
}

/** 매대에서 하나 훔친다. 불빛 위치와 상관없이 되도록 구석 자리(불빛이 닿지 않는 곳)를 고른다 */
async function stealFour(page: Page) {
  for (let i = 0; i < 4; i++) {
    await expect(page.getByTestId("sack").locator("[data-full]")).toHaveCount(i);
    await page.getByTestId("goods-hidden").first().dispatchEvent("click");
  }
  await page.getByTestId("leave").click();
  await expect(page).toHaveURL(/\/bag\/party-/, { timeout: 15_000 });
}

test("모임 털이: 바로 훔칠 수 있고 측정 주, 출처, 고지가 보인다", async ({ page }) => {
  await page.goto("/gather/party");
  await expect(page.getByRole("heading", { level: 1, name: "친구 집에 뭐 사 가지?" })).toBeVisible();
  await expect(page.getByTestId("goods").first()).toBeInViewport();
  await expect(page.getByRole("link", { name: "출처: GenRank.com" }).first()).toBeVisible();
  await expect(page.getByText(/\d{4}-\d{2}주 AI 추천 기준/).first()).toBeVisible();
  await expect(page.getByText("품질이나 판매 순위가 아닙니다")).toBeVisible();

  // 링크를 보냈을 때 나오는 미리보기 이미지
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  const img = await page.request.get(new URL(og!).pathname);
  expect(img.status()).toBe(200);
  expect(img.headers()["content-type"]).toBe("image/png");
});

test("모임 털이: 네 개를 훔쳐 목록을 만들고, 담은 표시가 남고, 다시 오면 지난 보따리가 보인다", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/gather/party");
  await stealFour(page);
  const items = page.getByTestId("bag-items").locator("> li");
  await expect(items).toHaveCount(4);
  await page.getByRole("checkbox").first().click();
  await expect(page.getByTestId("progress")).toHaveText("4개 중 1개 담았어요");
  await page.reload();
  await expect(page.getByRole("checkbox").first()).toHaveAttribute("aria-checked", "true");
  await page.goto("/gather/party");
  await expect(page.getByTestId("last-bag")).toBeVisible();
  expect(errors).toEqual([]);
});

test("모임 털이: 인터넷이 끊기면 알려 주고 훔친 물건은 남는다", async ({ page, context }) => {
  await page.goto("/gather/party");
  await page.getByTestId("goods-hidden").first().click();
  await expect(page.getByTestId("left")).toContainText("3개만 더");
  await context.setOffline(true);
  await expect(page.getByTestId("net-notice")).toContainText("인터넷이 끊겼어요");
  await expect(page.getByTestId("left")).toContainText("3개만 더");
  await context.setOffline(false);
  await expect(page.getByTestId("net-notice")).toHaveCount(0);
});

test("보따리 바꿔치기: 링크를 받은 친구가 하나를 훔치면 무엇이 바뀌었는지 보인다", async ({ page, browser }) => {
  await page.goto("/gather/party");
  await stealFour(page);
  const friend = await (await browser.newContext()).newPage();
  await friend.goto(page.url());
  await friend.getByTestId("swap").first().click();
  await friend.getByTestId("shelf").getByTestId("goods-hidden").first().dispatchEvent("click");
  await expect(friend).toHaveURL(/-s0/, { timeout: 15_000 });
  await expect(friend.getByTestId("swapped")).toContainText("훔쳐 가고");
  await page.goto(friend.url());
  await expect(page.getByTestId("swapped")).toBeVisible();
  await friend.context().close();
});

test("보따리를 내 가게에 진열한다", async ({ page }) => {
  await page.goto("/gather/party");
  await stealFour(page);
  await page.getByTestId("display").click();
  await page.getByTestId("bag-display").click();
  await expect(page.getByText(/진열했어요|코인을 받았어요/).first()).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL(/\/play$/);
});

test("발견, 카테고리, 질문, 브랜드 화면은 제목, 설명, 대표 주소, 미리보기 그림이 저마다 다르다", async ({ page }) => {
  await page.goto("/facts");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  const paths = [...sitemap.matchAll(/<loc>[^<]*?:\d+([^<]*)<\/loc>/g)].map((m) => m[1]);
  const pick = ["/c/", "/q/", "/b/"].map((p) => paths.find((x) => x.startsWith(p))!);
  const seen = new Set<string>();
  for (const path of ["/", "/gather/party", "/facts", ...pick]) {
    expect((await page.goto(path))!.status()).toBe(200);
    const meta = async (s: string, a = "content") => (await page.locator(s).first().getAttribute(a)) ?? "";
    const row = [await page.title(), await meta('meta[name="description"]'), await meta('link[rel="canonical"]', "href")];
    for (const v of row) {
      expect(v.length).toBeGreaterThan(5);
      expect(seen.has(v)).toBe(false);
      seen.add(v);
    }
    const og = new URL(await meta('meta[property="og:image"]')).pathname;
    const img = await page.request.get(og);
    expect(img.headers()["content-type"]).toBe("image/png");
    // 첫 화면 그림을 물려받지 않고 저마다 다른 그림을 쓴다
    expect(seen.has(og), og).toBe(false);
    seen.add(og);
  }
});

test("고장 난 보따리 주소도 돌아갈 길을 보여 준다", async ({ page }) => {
  expect((await page.goto("/bag/nope"))!.status()).toBe(404);
  await expect(page.getByRole("link").first()).toBeVisible();
  const api = await page.request.get("/api/bag/nope");
  expect(api.status()).toBe(404);
  expect((await api.json()).error).toMatch(/[가-힣]/);
});

test("시작 버튼: 도둑이 훔쳐 간 뒤 게임으로 가고, 돌아와도 다시 누를 수 있다", async ({ page }) => {
  await page.goto("/tycoon");
  const start = page.getByTestId("start");
  for (let i = 0; i < 2; i++) {
    await expect(start).not.toHaveClass(/heist-go/);
    await page.getByRole("link", { name: /바로 시작/ }).click();
    await expect(start).toHaveClass(/heist-go/);
    await expect(page).toHaveURL(/\/play$/, { timeout: 15_000 });
    await expect(page.getByTestId("coins")).toBeVisible({ timeout: 30_000 });
    await page.goBack();
  }
});

test("시작 버튼: 동작 줄이기 설정이면 바로 이동한다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tycoon");
  await page.getByRole("link", { name: /바로 시작/ }).click();
  await expect(page).toHaveURL(/\/play$/, { timeout: 15_000 });
});

test("아래 메뉴: 평소에는 줄어 있다가 호버하거나 누르면 커진다", async ({ page, isMobile }) => {
  await page.goto("/play");
  await expect(page.getByTestId("coins")).toBeVisible({ timeout: 30_000 });
  const dock = page.getByTestId("dock");
  const height = async () => Math.round((await dock.boundingBox())!.height);
  await expect(dock).toHaveAttribute("data-open", "false", { timeout: 10_000 });
  await expect.poll(height).toBeLessThan(50);

  const dex = page.getByTestId("tab-dex");
  if (isMobile) await dex.tap();
  else await dex.hover();
  await expect(dock).toHaveAttribute("data-open", "true");
  if (!isMobile) await dex.click();
  await expect(dex).toHaveAttribute("aria-current", "page");
  await expect(page.getByTestId("tab-base")).not.toHaveAttribute("aria-current", "page");

  if (!isMobile) await page.mouse.move(5, 200);
  await expect(dock).toHaveAttribute("data-open", "false", { timeout: 10_000 });
});

test("튜토리얼: 무료 브랜드 구매 → 첫 털이 성공", async ({ page }) => {
  // 실패했을 때 원인을 바로 볼 수 있게 브라우저 오류·서버 오류 응답을 로그로 남긴다
  page.on("pageerror", (e) => console.log("[pageerror]", e.message));
  page.on("response", async (r) => {
    if (r.status() >= 400 && r.url().includes("/api/")) console.log("[api]", r.status(), r.url(), (await r.text().catch(() => "")).slice(0, 200));
  });
  await page.goto("/tycoon");
  await page.getByRole("link", { name: /바로 시작/ }).click();
  await expect(page.getByTestId("coins")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("tutorial")).toContainText("무료");

  // 컨베이어의 무료 브랜드 하나 사기. 벨트가 계속 움직여 좌표 클릭은 다른 칸에 맞을 수 있으므로
  // 그 요소에 직접 클릭 이벤트를 보내고 서버 응답을 기다린다.
  const item = page.getByTestId("belt-item").filter({ hasText: "무료!" }).first();
  const bought = page.waitForResponse((r) => r.url().endsWith("/api/action") && r.request().method() === "POST");
  await item.dispatchEvent("click");
  expect((await bought).status()).toBe(200);
  await expect(page.getByTestId("base-unit")).toHaveCount(1, { timeout: 10_000 });

  // 브랜드 카드에 AI 6곳·출처·고지
  await page.getByTestId("base-unit").first().click();
  await expect(page.getByText("출처: GenRank.com", { exact: false }).last()).toBeVisible();
  await expect(page.getByText("품질이나 판매 순위가 아닙니다", { exact: false }).last()).toBeVisible();
  await page.getByRole("button", { name: "닫기" }).click();

  // 털이 탭 → ChatGPT 창고(튜토리얼: 함정 없음)
  await page.getByTestId("tab-raid").click();
  await page.getByTestId("vault-chatgpt").click();
  const canvas = page.getByTestId("raid-canvas").locator("canvas");
  await expect(canvas).toBeVisible();
  await canvas.click({ position: { x: 5, y: 5 } }).catch(() => {});
  await expect(canvas).toHaveAttribute("data-thief", /,/);
  // 입구 (3, 7.5) → 받침대 (2, 2) → 입구. 집기 반경은 약 0.46칸
  await walk(page, "x", 2);
  await walk(page, "y", 2);
  await expect(page.getByText(/들고 출구로/)).toBeVisible({ timeout: 3000 });
  await walk(page, "x", 3);
  await walk(page, "y", 7.8, 0.1);
  await expect(page.getByRole("heading", { name: "털이 성공!" })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/번 중 \d+번 추천한/)).toBeVisible();
  await page.getByRole("button", { name: "기지로 돌아가기" }).click();
  await page.getByTestId("tab-base").click();
  await expect(page.getByTestId("base-unit")).toHaveCount(2);
});

test("주간 발표 다시 보기·AI 경쟁자·확률 공개·공유 카드", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/play");
  await expect(page.getByTestId("coins")).toBeVisible({ timeout: 30_000 });

  await page.getByTestId("tab-rank").click();
  await expect(page.getByTestId("next-rival")).toBeVisible();
  await expect(page.getByRole("button", { name: /^AI 경쟁자 / })).toHaveCount(6);
  await expect(page.getByText("실제 AI 서비스가 플레이하는 것이 아니에요")).toBeVisible();

  await page.getByTestId("weekly-replay").click();
  const show = page.getByTestId("weekly-show");
  await show.getByRole("button", { name: "발표 보기" }).click();
  await show.getByRole("button", { name: "바로 공개" }).click();
  await expect(show.getByTestId("leader")).toBeVisible();
  await expect(show.getByRole("link", { name: "출처: GenRank.com" })).toBeVisible();
  await expect(show.getByText("품질이나 판매 순위가 아닙니다")).toBeVisible();
  await show.getByRole("button", { name: "건너뛰기" }).click();
  await expect(show).toHaveCount(0);

  await page.getByTestId("tab-menu").click();
  await page.getByTestId("odds").locator("summary").click();
  await expect(page.getByTestId("odds").getByText("0.20%")).toBeVisible();
  await page.getByRole("button", { name: "카드 보기" }).click();
  await expect(page.getByTestId("share-text")).toContainText("출처: GenRank.com");
  await expect(page.getByTestId("share-card")).toBeVisible({ timeout: 20_000 });
  expect(errors).toEqual([]);
});

test("API: 세션 없이 행동하면 사람 말로 된 오류", async ({ request }) => {
  const res = await request.post("/api/action", { data: { type: "buy", slot: 1 } });
  expect(res.status()).toBe(401);
  expect((await res.json()).error).toContain("새로고침");
});

test("없는 주소와 없는 가게는 한글 안내와 돌아갈 길을 보여 준다", async ({ page }) => {
  const res = await page.goto("/nope");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "페이지를 찾을 수 없어요" })).toBeVisible();
  await page.goto("/base/" + encodeURIComponent("없는가게"));
  await expect(page.getByRole("heading", { name: "이 가게를 찾을 수 없어요" })).toBeVisible();
  await page.getByRole("link", { name: "내 가게로 가기" }).click();
  await expect(page.getByTestId("coins")).toBeVisible();
});

test("브랜드 카드를 열면 떠오르는 코인 숫자가 카드 뒤로 가고 더 생기지 않는다", async ({ page }) => {
  await page.goto("/play");
  await page.getByTestId("tab-raid").click();
  await page.getByRole("button", { name: "기지로" }).click(); // 튜토리얼 중 다른 탭에서 돌아오는 버튼
  await page.getByTestId("belt-item").filter({ hasText: "무료!" }).nth(2).click({ force: true });
  await page.locator("#fx-back > div").first().waitFor({ state: "attached" });
  await page.getByTestId("base-unit").first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const z = await page.evaluate(() => ["#fx-back", '[role="dialog"]'].map((s) => Number(getComputedStyle(document.querySelector(s)!).zIndex)));
  expect(z[0]).toBeLessThan(z[1]);
  await page.waitForTimeout(1500);
  await expect(page.locator("#fx-back > div")).toHaveCount(0);
});

test("화면 색: 기기 설정을 따르고, 메뉴에서 고르면 새로 열어도 유지된다", async ({ page }) => {
  const html = page.locator("html");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/play");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.getByTestId("tab-menu").click();
  await page.getByRole("button", { name: "밝게" }).click();
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.getByTestId("tab-menu").click();
  await page.getByRole("button", { name: "자동" }).click();
  await expect(html).toHaveAttribute("data-theme", "dark");
});

test("방어 배치: 코인이 모자라면 서버가 거절하고 타일은 빈 채로 남는다", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/play");
  await page.getByTestId("tab-defense").click();
  const grid = page.getByTestId("defense-grid");
  await expect(grid.getByRole("button")).toHaveCount(24);
  // 새 가게는 코인 100이라 살 수 없다: 서버가 거절하고 타일은 빈 채로 남는다
  await page.getByRole("button", { name: /자물쇠 문/ }).click();
  await grid.getByLabel("빈 칸 2,5").click();
  await expect(page.getByText(/코인이/).first()).toBeVisible();
  await expect(grid.getByLabel("빈 칸 2,5")).toBeVisible();
  expect(errors).toEqual([]);
});
