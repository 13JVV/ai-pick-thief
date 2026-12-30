// 파티: 두 사람이 서로 모르게 같은 선물을 적으면 나중에 적은 사람에게만 알린다
import { expect, test, type Page } from "@playwright/test";

const enter = async (p: Page, name: string, gift: string) => {
  await p.getByTestId("name").fill(name);
  await p.getByTestId("gift").fill(gift);
  await p.getByTestId("ring").click();
};

test("파티를 열고 두 사람이 겹치면 나중 사람만 알고, 바꾸면 풀린다", async ({ page, browser }) => {
  await page.goto("/party");
  await page.getByTestId("open").click();
  await expect(page.getByText("무슨 자리인지 적거나 골라 주세요")).toBeVisible();
  await page.getByRole("button", { name: "집들이" }).click();
  await page.getByTestId("open").click();
  await page.waitForURL(/\/party\/[\w-]{10}$/);
  await enter(page, "첫째", "록시땅 핸드크림");
  await expect(page.getByTestId("line")).toHaveText("첫 번째로 왔어요");

  const other = await (await browser.newContext()).newPage();
  const seen: string[] = [];
  other.on("response", async (r) => {
    if (r.url().includes("/api/party/")) seen.push(await r.text().catch(() => ""));
  });
  await other.goto(page.url());
  await expect(other.getByTestId("party-guests")).toContainText("첫째");
  expect(await other.content()).not.toContain("록시땅");
  await enter(other, "막내", "이솝 핸드크림");
  await expect(other.getByTestId("line")).toHaveText("종류가 같은 선물이 있어요");
  await other.getByTestId("change").click();
  await enter(other, "막내", "핸드크림 록시땅");
  await expect(other.getByTestId("line")).toHaveText("똑같은 선물이 먼저 와 있어요");
  expect(seen.length).toBeGreaterThan(1);
  expect(seen.join("")).not.toMatch(/록시땅|핸드크림|keys/);

  // 먼저 온 사람은 바꾸지 않아도 된다
  await page.reload();
  await expect(page.getByTestId("line")).toHaveText("그대로 들고 가면 돼요");
  await other.getByTestId("change").click();
  await enter(other, "막내", "꽃다발");
  await expect(other.getByTestId("line")).toHaveText("똑같은 선물은 없어요");
  await other.context().close();
});

test("첫 화면에서 고른 선물을 주소에 남기지 않고 파티로 들고 간다", async ({ page }) => {
  await page.goto("/gift/health-vitamins-best-red-ginseng");
  await page.getByTestId("gift").fill("한삼인");
  await page.getByTestId("ring").click();
  await page.getByTestId("skip").click();
  await page.getByTestId("invite").click();
  await page.waitForURL(/\/party$/);
  await page.getByTestId("title").fill("아빠 생신");
  await page.getByTestId("open").click();
  await page.waitForURL(/\/party\/[\w-]{10}$/);
  await expect(page.getByTestId("gift")).toHaveValue("한삼인 홍삼");
  expect(decodeURIComponent(page.url())).not.toContain("한삼인");
});

test("없는 파티와 끊긴 연결을 사람 말로 알려 준다", async ({ page, context }) => {
  await page.goto("/party/zzzzzzzzzz");
  await expect(page.getByTestId("no-party")).toContainText("문이 잠겨 있어요");
  await page.goto("/party");
  await page.getByRole("button", { name: "집들이" }).click();
  await context.setOffline(true);
  await page.getByTestId("open").click();
  await expect(page.getByText("인터넷 연결을 확인하고 다시 눌러 주세요")).toBeVisible();
  await context.setOffline(false);
  await page.getByTestId("open").click();
  await page.waitForURL(/\/party\/[\w-]{10}$/);
});

test("새 주에 다시 오면 지난번 선물이 이번 주에 겹치는지 문에 적혀 있다", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("apt_last_gift", JSON.stringify({ slug: "winter-scarves-for-gifts", gift: "아무도 모르는 이름", week: "2026-01주" })));
  await page.reload();
  await expect(page.getByText("이번 주엔 아무도 안 들고 왔어요")).toBeVisible();
});

test("상자를 열기 전에는 상자 속이 보이지 않는다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("inside")).toHaveCount(0);
  await expect(page.getByTestId("odds")).toBeVisible();
});
