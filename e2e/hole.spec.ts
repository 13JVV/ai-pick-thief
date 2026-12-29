// 아기 입 구멍 시험판: 크기 맞추기, 검사 기록, 동전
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
