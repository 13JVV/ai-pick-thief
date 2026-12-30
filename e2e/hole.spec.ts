// 첫 화면(아기 입 구멍): 크기 맞추기, 검사 기록, 동전, 다른 화면과 이어짐
import { expect, test } from "@playwright/test";

const CARD = 53.98;
const HOLE = 31.7;

test("맞춘 카드 크기와 구멍 크기의 비율이 실제 비율과 같고, 다시 열어도 유지된다", async ({ page }) => {
  await page.goto("/hole");
  await page.getByTestId("fit-start").click();
  await page.getByTestId("size").fill("300");
  const card = (await page.getByTestId("ruler").boundingBox())!.width;
  await page.getByTestId("fitted").click();
  const hole = (await page.getByTestId("hole").boundingBox())!.width;
  expect(Math.abs(hole / card - HOLE / CARD)).toBeLessThan(0.005);
  await page.reload();
  await expect(page.getByTestId("in")).toBeVisible();
  expect(Math.abs((await page.getByTestId("hole").boundingBox())!.width - hole)).toBeLessThan(0.5);
});

test("크기를 맞추기 전에는 들어가는지 묻지 않는다", async ({ page }) => {
  await page.goto("/hole");
  await expect(page.getByTestId("fit-start")).toBeVisible();
  await expect(page.getByTestId("in")).toHaveCount(0);
});

test("들어간 조각은 치울 목록에 남고, 다시 재서 안 들어가면 빠진다", async ({ page }) => {
  await page.goto("/hole");
  await page.getByTestId("fit-start").click();
  await page.getByTestId("fitted").click();
  await page.getByTestId("in").click();
  await expect(page.getByTestId("line")).toContainText("삼킬 수 있는 크기");
  await expect(page.getByTestId("advice")).toContainText("119");
  await expect(page.getByTestId("board")).toContainText("치워 둘 조각 1개");
  await page.reload();
  await expect(page.getByTestId("board")).toContainText("들어감");
  await page.getByTestId("out").click();
  await expect(page.getByTestId("advice")).toContainText("안전하다는 뜻은 아니에요");
  await expect(page.getByTestId("board")).toContainText("안 들어감");
  await expect(page.getByTestId("send")).toHaveCount(0);
});

test("동전을 떨어뜨리면 검은 테두리가 남게 구멍 안에 놓인다", async ({ page }) => {
  await page.goto("/hole");
  await page.getByTestId("try-coin").first().click();
  await expect(page.getByTestId("line")).toContainText("500원 동전은 쏙 들어가요");
  await page.waitForTimeout(500);
  const coin = (await page.getByTestId("coin").boundingBox())!;
  const hole = (await page.getByTestId("hole").boundingBox())!;
  expect(coin.width).toBeLessThan(hole.width);
  expect(Math.abs(coin.x + coin.width / 2 - hole.x - hole.width / 2)).toBeLessThan(1);
});

test("답을 눌러도 구멍이 움직이지 않는다", async ({ page }) => {
  await page.goto("/hole");
  await page.getByTestId("fit-start").click();
  await page.getByTestId("fitted").click();
  const y = async () => (await page.getByTestId("hole").boundingBox())!.y;
  await expect(page.getByTestId("in")).toBeVisible();
  const before = await y();
  for (const answer of ["in", "out"]) {
    await page.getByTestId(answer).click();
    expect(Math.abs((await y()) - before)).toBeLessThan(1);
    await page.getByRole("button", { name: "다시 재기" }).click();
    expect(Math.abs((await y()) - before)).toBeLessThan(1);
  }
});

test("장난감과 조각을 골라 재고, 다음 조각으로 넘어간다", async ({ page }) => {
  await page.goto("/hole");
  await page.getByTestId("fit-start").click();
  await page.getByTestId("by-coin").click();
  await page.getByTestId("fitted").click();
  await page.getByTestId("what").click();
  const first = page.getByTestId("toys").getByRole("button").nth(1);
  const name = (await first.locator("span").innerText()).trim();
  await first.click();
  await page.getByTestId("part").nth(1).click();
  const part = await page.getByTestId("part").nth(1).innerText();
  await page.getByTestId("picked").click();
  await expect(page.getByTestId("what")).toContainText(name);
  await expect(page.getByTestId("what")).toContainText(part);
  await page.getByTestId("in").click();
  await expect(page.getByTestId("board")).toContainText(part);
  await page.getByTestId("next").click();
  await expect(page.getByTestId("what")).not.toContainText(part);
  await expect(page.getByTestId("in")).toBeVisible();
});

test("크기 맞추기는 뒤로 가기 키로 닫힌다", async ({ page }) => {
  await page.goto("/hole");
  await page.getByTestId("fit-start").click();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("fit")).toHaveCount(0);
  await expect(page.getByTestId("fit-start")).toBeVisible();
});

test("첫 화면에 측정 주, 출처, 고지가 보이고 미리보기 그림이 나온다", async ({ page }) => {
  await page.goto("/hole");
  await expect(page.getByRole("heading", { level: 1, name: "이 장난감, 아기 입에 들어갈까?" })).toBeVisible();
  await expect(page.getByTestId("hole")).toBeInViewport();
  await expect(page.getByRole("link", { name: "출처: GenRank.com" }).first()).toBeVisible();
  await expect(page.getByText(/\d{4}-\d{2}주 AI 추천 기준/).first()).toBeVisible();
  await expect(page.getByText("품질이나 판매 순위가 아닙니다")).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  const img = await page.request.get(new URL(og!).pathname);
  expect(img.status()).toBe(200);
  expect(img.headers()["content-type"]).toBe("image/png");
});

test("질문을 고르고 들어오면 그 질문의 장난감이 골라져 있다", async ({ page }) => {
  await page.goto("/hole");
  const row = page.getByTestId("asks").locator("a").nth(1);
  const slug = (await row.getAttribute("href"))!.replace("/q/", "");
  const name = (await row.locator("b").first().innerText()).trim();
  await page.goto(`/hole?q=${slug}`);
  await page.getByTestId("fit-start").click();
  await page.getByTestId("fitted").click();
  await expect(page.getByTestId("what")).toContainText(name);
});

test("첫 화면에서 모임 털이로 가고, 조카 선물에서 다시 조각 재기로 돌아온다", async ({ page }) => {
  await page.goto("/hole");
  await page.getByRole("link", { name: "모임 털이" }).first().click();
  await expect(page).toHaveURL(/\/gather\/party$/);
  await page.getByRole("link", { name: "조카 선물" }).click();
  await expect(page).toHaveURL(/\/gather\/gift$/);
  await page.getByRole("link", { name: "사기 전에 조각 크기 재 보기" }).click();
  await expect(page.getByTestId("hole")).toBeVisible();
});
