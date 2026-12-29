// 스모크: 첫 화면 → 바로 시작 → 첫 브랜드 무료 구매 → ChatGPT 창고 튜토리얼 털이 성공.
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

test("첫 화면에 게임 설명·측정 주·출처가 보인다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "AI 픽 도둑" })).toBeVisible();
  await expect(page.getByText("AI 6곳이 이번 주 추천한 브랜드")).toBeVisible();
  await expect(page.getByRole("link", { name: "출처: GenRank.com" })).toBeVisible();
  await expect(page.getByText(/\d{4}-\d{2}주 AI 추천 기준/)).toBeVisible();
  await expect(page.getByText("품질·판매 순위가 아닙니다")).toBeVisible();

  // 링크를 보냈을 때 나오는 미리보기 이미지
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  const img = await page.request.get(new URL(og!).pathname);
  expect(img.status()).toBe(200);
  expect(img.headers()["content-type"]).toBe("image/png");
});

test("시작 버튼: 도둑이 훔쳐 간 뒤 게임으로 가고, 돌아와도 다시 누를 수 있다", async ({ page }) => {
  await page.goto("/");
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
  await page.goto("/");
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
  await page.goto("/");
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
  await expect(page.getByText("품질·판매 순위가 아닙니다", { exact: false }).last()).toBeVisible();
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
  await expect(show.getByText("품질·판매 순위가 아닙니다")).toBeVisible();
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
