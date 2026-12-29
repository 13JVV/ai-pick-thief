// 조용히 뜯기 시험판: 연습, 마이크 거절, 마이크 측정(크롬이 만드는 가짜 삐 소리)
import { expect, test } from "@playwright/test";

const beep = { launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] } };

test("연습: 천천히 밀면 안 들키고, 기록에는 남지 않는다", async ({ page }) => {
  await page.goto("/quiet");
  await page.getByTestId("practice").click();
  const bar = page.getByTestId("tear");
  await bar.focus();
  for (let i = 0; i < 50; i++) {
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(70);
  }
  await expect(page.getByTestId("room")).not.toHaveAttribute("data-sleep", "awake");
  await page.getByRole("button", { name: "그만두기" }).click();
  await expect(page.getByTestId("mic")).toBeVisible();
  await expect(page.getByTestId("board")).toHaveCount(0);
});

test("연습: 확 뜯으면 큰 소리로 센다", async ({ page }) => {
  await page.goto("/quiet");
  await page.getByTestId("practice").click();
  await page.getByTestId("tear").fill("100");
  await expect(page.getByTestId("result")).toBeVisible();
  await expect(page.getByTestId("result")).toContainText("1번");
});

test("마이크를 허용하지 않으면 이유와 다른 방법을 알려 준다", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("no", "NotAllowedError"));
  });
  await page.goto("/quiet");
  await page.getByTestId("mic").click();
  await expect(page.locator("section [role=alert]")).toContainText("연습으로 해 보세요");
  await expect(page.getByTestId("practice")).toBeVisible();
});

test("마이크로 재면 기록이 남고 다시 열어도 보이며, 끝나면 마이크가 꺼진다", async ({ playwright, baseURL }) => {
  const browser = await playwright.chromium.launch(beep.launchOptions);
  const page = await browser.newPage({ baseURL, permissions: ["microphone"] });
  await page.addInitScript(() => {
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (c) => ((window as unknown as { mic: MediaStream }).mic = await real(c));
  });
  await page.goto("/quiet");
  await page.getByTestId("mic").click();
  await expect(page.getByTestId("line")).toContainText("지금 뜯으세요", { timeout: 10_000 });
  await expect(page.getByTestId("result")).toBeVisible({ timeout: 25_000 });
  expect(await page.evaluate(() => (window as unknown as { mic: MediaStream }).mic.getTracks().every((t) => t.readyState === "ended"))).toBe(true);
  await page.reload();
  await expect(page.getByTestId("board")).toContainText("dB");
  await browser.close();
});
