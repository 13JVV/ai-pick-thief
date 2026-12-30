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
  await p.goto("/keep");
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
