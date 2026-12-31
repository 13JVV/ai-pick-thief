// 몰래 떠보기: 먼저 해 보기, 내 후보 섞기, 받을 사람이 고르기, 보낸 사람만 보는 결과
import { expect, test, type Page } from "@playwright/test";

const left = (p: Page) => p.getByTestId("shelf").locator("li:not([data-gone]) button");
async function giveFive(p: Page) {
  for (let n = 6; n > 1; n--) {
    await expect(left(p)).toHaveCount(n);
    await left(p).first().click();
  }
  await expect(left(p)).toHaveCount(1);
}
async function hide(p: Page, gift: string) {
  await p.goto("/");
  await giveFive(p);
  await p.getByTestId("mix").click();
  await p.getByTestId("gift").fill(gift);
  await p.getByTestId("make").click();
}

test("숨겨 보내면 받는 사람은 모르고, 보낸 사람만 결과를 본다", async ({ page, browser }) => {
  await hide(page, "수면 양말");
  await expect(page.getByTestId("hidden").getByText("내 것")).toBeVisible();
  const mom = await (await browser.newContext()).newPage();
  const res = await mom.goto(page.url());
  // 화면뿐 아니라 내려받은 글에도 누가 고른 것인지 없다
  expect(await res!.text()).not.toMatch(/\\"from\\"|내 것/);
  // 양말만 남기고 모두 내준다
  for (let n = 5; n > 0; n--) await left(mom).filter({ hasNotText: "수면 양말" }).first().click();
  await expect(mom.getByText("섞여 있어요")).toBeVisible();
  await mom.getByTestId("send").click();
  await expect(mom.getByTestId("mine-too")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "끝까지 지키셨어요" })).toBeVisible();
  await expect(page.getByTestId("report").getByRole("listitem").first()).toContainText("내가 숨긴 선물");
  await expect(page.getByTestId("buy")).toHaveAttribute("href", /shopping\.naver\.com/);
  // 결과에서 이어서 할 일: 형제에게 알리기, 쪽지, 다시 떠보기
  await page.evaluate(() => Object.defineProperty(navigator, "share", { value: (d: { text: string }) => ((window as unknown as { sent: string }).sent = d.text) }));
  await page.getByTestId("tell").click();
  expect(await page.evaluate(() => (window as unknown as { sent: string }).sent)).toContain("수면 양말은 끝까지");
  await page.getByTestId("card").click();
  await expect(page.getByText("쪽지를 보냈어요")).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { sent: string }).sent)).toContain("진짜로 가져왔어요");
  await page.getByTestId("again").click();
  await expect(page.getByTestId("gift")).toBeVisible();
  // 다시 열어도 한 번 더 고를 수 없다
  await mom.reload();
  await expect(mom.getByText("이미 다 고른 진열장이에요")).toBeVisible();
});

test("엄마가 고르는 동안 숨긴 사람 화면의 진열장도 하나씩 비고, 확정하면 새로고침 없이 결과로 바뀐다", async ({ page, browser }) => {
  await hide(page, "수면 양말");
  const gone = page.getByTestId("hidden").locator("li[data-gone]");
  await expect(page.getByTestId("share")).toBeVisible();
  const ctx = await browser.newContext();
  const mom = await ctx.newPage();
  await mom.goto(page.url());
  // 고르기 전에 보낸 쪽에 보인다고 먼저 알린다
  await expect(mom.getByText("고르는 순서는 보낸 쪽에도 바로 보여요")).toBeVisible();
  await expect(page.getByRole("heading", { name: "엄마가 고르는 중" })).toBeVisible({ timeout: 8000 });
  const other = left(mom).filter({ hasNotText: "수면 양말" });
  await other.first().click();
  await other.first().click();
  await expect(gone).toHaveCount(2);
  await expect(page.getByText("2개를 내줬는데 내 선물은 아직 있어요")).toBeVisible();
  await expect(page.getByTestId("watching")).toContainText("4개가 남았어요");
  await mom.getByTestId("undo").click();
  await expect(gone).toHaveCount(1);
  for (let n = 4; n > 0; n--) await other.first().click();
  await expect(page.getByText("내 선물만 남았어요")).toBeVisible();
  await mom.getByTestId("send").click();
  await expect(page.getByRole("heading", { name: "끝까지 지키셨어요" })).toBeVisible();
  await ctx.close();
});

test("첫 화면에 AI마다 갈린 추천과 그 답으로 가는 링크, 지어내지 않은 예시가 있다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("sure").locator("tbody tr")).toHaveCount(6);
  await expect(page.locator("#how")).toContainText("내준 순서만 지어냈어요");
  await page.goto("/facts");
  await expect(page.locator("#sure tbody tr")).toHaveCount(6);
});

test("답이 오면 첫 화면이 먼저 알려 주고, 숨긴 목록에서 다시 볼 수 있다", async ({ page, browser }) => {
  await hide(page, "수면 양말");
  await expect(page.getByTestId("share")).toBeVisible();
  const url = page.url();
  await page.goto("/");
  await expect(page.getByTestId("mine")).toContainText("수면 양말");
  await expect(page.getByTestId("news")).toHaveCount(0);
  const mom = await (await browser.newContext()).newPage();
  await mom.goto(url);
  await giveFive(mom);
  await mom.getByTestId("send").click();
  await expect(mom.getByTestId("mine-too")).toBeVisible();
  await page.goto("/");
  await page.getByTestId("news").click();
  await expect(page.getByTestId("report")).toBeVisible();
  await page.goto("/");
  await expect(page.getByTestId("mine")).toContainText("결과 다시 보기");
  await expect(page.getByTestId("news")).toHaveCount(0);
});

test("형제가 함께 숨기면 서로의 선물은 안 보이고, 고르던 사람은 바뀐 진열장을 다시 받는다", async ({ page, browser }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: (d: { url: string }) => ((window as unknown as { sent: string }).sent = d.url) }));
  await hide(page, "발목 양말");
  await page.getByTestId("invite").click();
  const link = await page.evaluate(() => (window as unknown as { sent: string }).sent);
  const mom = await (await browser.newContext()).newPage();
  await mom.goto(link.split("?")[0]);
  const sis = await (await browser.newContext()).newPage();
  const res = await sis.goto(link);
  expect(await res!.text()).not.toContain("발목");
  await sis.getByTestId("gift").fill("안마 쿠션");
  await sis.getByTestId("make").click();
  await expect(sis.getByTestId("hidden")).toContainText("같이 숨긴 선물");
  await expect(sis.getByTestId("hidden")).not.toContainText("발목");
  // 받을 사람에게 잘못 보내도 들키지 않게 주소에서 초대 말이 사라진다
  expect(sis.url()).not.toContain("join");
  // 엄마는 안마 쿠션이 들어오기 전 진열장을 보고 있었다
  await giveFive(mom);
  await mom.getByTestId("send").click();
  await expect(mom.getByText("진열장이 바뀌었어요")).toBeVisible();
  for (let n = 5; n > 0; n--) await left(mom).filter({ hasNotText: "안마 쿠션" }).first().click();
  await mom.getByTestId("send").click();
  await expect(mom.getByTestId("mine-too")).toBeVisible();
  await sis.reload();
  await expect(sis.getByRole("heading", { name: "끝까지 지키셨어요" })).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("report")).toContainText("무엇인지는 숨긴 사람만 알아요");
  await expect(page.getByTestId("report")).not.toContainText("안마");
});

test("종류별 화면은 같은 종류 여섯 개로 놀고, 그 종류로 숨길 수 있다", async ({ page }) => {
  await page.goto("/gift/winter-scarves-for-gifts");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("목도리, 하나만 지켜!");
  await giveFive(page);
  await page.getByTestId("mix").click();
  await page.getByTestId("gift").fill("직접 뜬 것");
  await page.getByTestId("make").click();
  await expect(page.getByTestId("hidden")).toContainText("직접 뜬 것");
  expect((await page.goto("/gift/no-such"))!.status()).toBe(404);
  await page.goto("/keep");
  await expect(page).toHaveURL(/\/$/);
});

test("작은 휴대폰에서도 도둑과 진열장이 한 화면에 들어오고 옆으로 넘치지 않는다", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  for (const path of ["/", "/gift/long-wallets-gifts-mom"]) {
    await page.goto(path);
    await expect(page.getByTestId("shelf")).toBeInViewport({ ratio: 1 });
    await expect(page.getByTestId("say")).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  }
});

/** 화면이 옆으로 넘치거나, 이름이 칸 밖으로 나오거나, 단추가 44px보다 작거나, 진열장이 안내 글을 가리면 알려 준다 */
const misfit = (p: Page) =>
  p.evaluate(() => {
    const bad: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth) bad.push("옆으로 넘침");
    const box = (e: Element) => e.getBoundingClientRect();
    for (const e of document.querySelectorAll("li b")) {
      if (e.closest("li")!.hasAttribute("data-gone")) continue; // 이미 내줘서 안 보이는 칸
      const r = document.createRange();
      r.selectNodeContents(e);
      const [t, c] = [r.getBoundingClientRect(), box(e.closest("button, li")!)];
      if (t.width && (t.right > c.right + 1 || t.bottom > c.bottom + 1)) bad.push(`이름 넘침 ${e.textContent}`);
    }
    for (const e of document.querySelectorAll<HTMLElement>("a[href], button, select")) {
      const q = box(e);
      if (q.width && (q.height < 43.5 || q.width < 43.5)) bad.push(`작은 단추 ${e.innerText.slice(0, 12)}`);
    }
    const [lead, shelf] = [document.querySelector("section h1 + p"), document.querySelector("[data-testid=shelf], [data-testid=hidden]")];
    if (lead && shelf && box(lead).bottom > box(shelf).top - 16) bad.push("지붕이 안내 글을 가림");
    return bad;
  });

test("답은 저장됐는데 대답이 끊겨 다시 눌러도, 받는 사람이 막히지 않는다", async ({ page, browser }) => {
  await hide(page, "수면 양말");
  await expect(page.getByTestId("share")).toBeVisible();
  const ctx = await browser.newContext();
  const mom = await ctx.newPage();
  await mom.goto(page.url());
  await giveFive(mom);
  await mom.route("**/api/keep/*", async (r) => {
    await r.fetch();
    await r.abort();
  });
  await mom.getByTestId("send").click();
  await expect(mom.getByTestId("trouble")).toContainText("인터넷 연결을 확인하고 다시 눌러 주세요. 고른 순서는 그대로 있어요.");
  await mom.unroute("**/api/keep/*");
  await mom.getByTestId("send").click();
  await expect(mom.getByText("고른 순서를 보낸 사람에게 전했어요")).toBeVisible();
  // 공유 창을 그냥 닫으면 알렸다고 하지 않는다
  await page.reload();
  await page.evaluate(() => Object.defineProperty(navigator, "share", { value: () => Promise.reject(new DOMException("닫음", "AbortError")) }));
  await page.getByTestId("tell").click();
  await page.waitForTimeout(300);
  await expect(page.getByText("알렸어요.", { exact: true })).toHaveCount(0);
  await ctx.close();
});

test("휴대폰 크기 여섯 가지와 눕힌 휴대폰, 태블릿, 컴퓨터에서 첫 화면부터 결과까지 넘치거나 가려지는 곳이 없다", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const SIZES = [[320, 568], [360, 640], [375, 667], [390, 844], [412, 915], [430, 932], [844, 390], [768, 1024], [1280, 800]];
  const everySize = async (p: Page, name: string) => {
    for (const [width, height] of SIZES) {
      await p.setViewportSize({ width, height });
      expect(await misfit(p), `${name} ${width}x${height}`).toEqual([]);
    }
  };
  await page.goto("/");
  await everySize(page, "첫 화면");
  await giveFive(page);
  await expect(page.getByTestId("mix")).toBeVisible();
  await everySize(page, "첫 화면에서 하나 지킨 뒤");
  await hide(page, "운동화 화이트 와이드 270 사이");
  await expect(page.getByTestId("hidden")).toBeVisible();
  await everySize(page, "숨긴 뒤");
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const mom = await ctx.newPage();
  await mom.goto(page.url());
  await everySize(mom, "받은 화면");
  await expect(page.getByTestId("watching")).toBeVisible({ timeout: 8000 });
  await giveFive(mom);
  await expect(mom.getByTestId("send")).toBeVisible();
  await everySize(page, "고르는 중 지켜보기");
  await everySize(mom, "지킨 뒤");
  await mom.getByTestId("send").click();
  await expect(mom.getByTestId("mine-too")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("report")).toBeVisible();
  await everySize(page, "결과");
  await ctx.close();
});

test("보내기 전에 미리 해 봐도 진짜 답으로 남지 않는다", async ({ page }) => {
  await hide(page, "손마사지기");
  await page.getByTestId("try").click();
  await left(page).first().click();
  await page.getByTestId("undo").click();
  await giveFive(page);
  await page.getByTestId("see").click();
  await expect(page.getByText("미리 해 본 결과예요")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("share")).toBeVisible();
});

test("음력 생신을 양력으로 알려 주고, 달력 파일로 담고, 첫 화면에 남은 날을 보여 준다", async ({ page, request }) => {
  await page.clock.setFixedTime(new Date("2026-12-30T03:00:00Z"));
  await page.goto("/");
  await page.getByTestId("month").selectOption("1");
  await page.getByTestId("day").selectOption("1");
  // 2027년 설날. 중국 음력으로 세면 하루 이른 2월 6일이 된다
  await expect(page.getByTestId("when")).toContainText("2월 7일 일요일");
  await expect(page.getByTestId("when")).toContainText("1월 24일 일요일에 떠보라고");
  const href = (await page.getByTestId("ics").getAttribute("href"))!;
  const res = await request.get(href);
  expect(res.headers()["content-type"]).toContain("text/calendar");
  expect((await res.text()).replaceAll("\r\n ", "")).toContain("SUMMARY:엄마 생신 2주 전");
  expect((await request.get("/api/birthday?who=엄마&m=13&d=1")).status()).toBe(400);
  await page.getByTestId("ics").evaluate((a) => a.addEventListener("click", (e) => e.preventDefault()));
  await page.getByTestId("ics").click();
  await expect(page.getByTestId("days")).toContainText("엄마 생신 39일 남음");
  await page.reload();
  await expect(page.getByTestId("days")).toContainText("2월 7일");
  await page.getByRole("button", { name: "양력" }).click();
  await page.getByTestId("month").selectOption("2");
  await page.getByTestId("day").selectOption("30");
  await expect(page.getByTestId("when")).toContainText("2월에는 30일이 없어요");
});

test("늦거나 끊기거나 실패하면 까닭과 남아 있는 것을 알려 주고, 다시 할 수 있다", async ({ page, browser, context }) => {
  await hide(page, "수면 양말");
  await expect(page.getByTestId("share")).toBeVisible();
  const ctx = await browser.newContext();
  const mom = await ctx.newPage();
  await mom.goto(page.url());
  await giveFive(mom);
  // 서버 오류
  await mom.route("**/api/keep/*", (r) => r.fulfill({ status: 500, body: "{}" }));
  await mom.getByTestId("send").click();
  await expect(mom.getByTestId("trouble")).toContainText("고른 순서는 그대로 있어요");
  await mom.unroute("**/api/keep/*");
  // 인터넷 끊김
  await ctx.setOffline(true);
  await expect(mom.getByTestId("trouble")).toContainText("인터넷이 끊겼어요");
  await ctx.setOffline(false);
  // 숨긴 사람 쪽은 답이 오기 전에 미리 막는다. 답이 오면 알아서 결과로 넘어가 버린다
  await page.route("**/api/keep/*", (r) => r.fulfill({ status: 500, body: "{}" }));
  // 느린 답
  await mom.route("**/api/keep/*", async (r) => {
    await new Promise((ok) => setTimeout(ok, 4500));
    await r.continue();
  });
  await mom.getByTestId("send").click();
  await expect(mom.getByTestId("trouble")).toContainText("답이 늦어지고 있어요");
  await expect(mom.getByTestId("mine-too")).toBeVisible();
  // 숨긴 사람이 답을 확인하지 못하면 다시 하기로 바로 확인한다
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByTestId("trouble")).toContainText("확인하지 못했어요");
  // 1.2초마다 알아서 확인하는 것을 멈춰, 단추만으로 되살아나는지 본다
  await page.evaluate(() => {
    for (let i = setInterval(() => {}, 1e6) as unknown as number; i > 0; i--) clearInterval(i);
  });
  await page.unroute("**/api/keep/*");
  await page.getByRole("button", { name: "다시 하기" }).click();
  await expect(page.getByTestId("report")).toBeVisible();
  await context.close();
  await ctx.close();
});

test("그림을 모르는 선물은 비슷한 그림을 고르게 하고, 없는 주소는 안내한다", async ({ page }) => {
  await hide(page, "화투");
  await page.getByRole("button", { name: "책", exact: true }).click();
  await page.getByTestId("make").click();
  await expect(page.getByTestId("hidden")).toContainText("화투");
  await page.goto("/keep/nope");
  await expect(page.getByTestId("no-keep")).toBeVisible();
});
