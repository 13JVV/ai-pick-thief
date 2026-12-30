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
  // 다시 열어도 한 번 더 고를 수 없다
  await mom.reload();
  await expect(mom.getByText("이미 다 고른 진열장이에요")).toBeVisible();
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

test("그림을 모르는 선물은 비슷한 그림을 고르게 하고, 없는 주소는 안내한다", async ({ page }) => {
  await hide(page, "화투");
  await page.getByRole("button", { name: "책", exact: true }).click();
  await page.getByTestId("make").click();
  await expect(page.getByTestId("hidden")).toContainText("화투");
  await page.goto("/keep/nope");
  await expect(page.getByTestId("no-keep")).toBeVisible();
});
