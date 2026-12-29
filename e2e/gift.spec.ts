// 시험판 "이 선물, AI가 골랐지?": 적고, 초인종을 누르고, 상자를 연다
import { expect, test } from "@playwright/test";

test("선물을 적고 초인종을 누르면 상자 6개가 열리고 겹쳤는지 알려 준다", async ({ page }) => {
  await page.goto("/gift");
  await page.getByTestId("any").click();
  const pick = page.getByTestId("picks").getByRole("button").first();
  const name = (await pick.innerText()).trim();
  await pick.click();
  await page.getByTestId("skip").click();
  await expect(page.getByTestId("guests").locator("li[data-open]")).toHaveCount(6);
  await expect(page.getByTestId("line")).toHaveText(/겹쳤어요|선물이에요/);
  await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
});

test("들키면 덜 뻔한 선물로 바꿔 다시 넣을 수 있다", async ({ page }) => {
  await page.goto("/gift");
  await page.getByTestId("gift").fill("아무도 모르는 이름");
  await page.getByTestId("ring").click();
  await page.getByTestId("skip").click();
  await expect(page.getByTestId("line")).toHaveText("나만 들고 온 선물이에요");
  const box = (await page.getByTestId("guests").locator("li").first().locator("span").first().innerText()).trim();
  await page.getByTestId("again").click();
  await page.getByTestId("gift").fill(box);
  await page.getByTestId("ring").click();
  await page.getByTestId("skip").click();
  await expect(page.getByTestId("line")).toHaveText(/손님.*겹쳤어요/);
  await page.getByTestId("less").click();
  await page.getByTestId("picks").getByRole("button").first().click();
  await page.getByTestId("skip").click();
  await expect(page.getByTestId("line")).toHaveText("아슬아슬하게 안 겹쳤어요");
});

test("비워 두거나 흔한 말만 적으면 무엇을 적을지 알려 준다", async ({ page }) => {
  await page.goto("/gift");
  await page.getByTestId("ring").click();
  await expect(page.getByText("들고 갈 선물을 먼저 적어 주세요")).toBeVisible();
  await page.getByTestId("gift").fill("장지갑");
  await page.getByTestId("ring").click();
  await expect(page.getByText("브랜드나 상품 이름까지 적어 주세요")).toBeVisible();
});

test("작은 휴대폰에서도 초인종 버튼이 한 화면에 있고 옆으로 넘치지 않는다", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/gift?a=winter-scarves-for-gifts");
  await expect(page.getByRole("button", { name: "목도리" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("ring")).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});
