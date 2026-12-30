// 파티 서버 시험: 가짜 Supabase 로 실제 저장 경로를 지난다
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { KEY, startFakeSupabase } from "../../tools/fake-supabase";

let db: Awaited<ReturnType<typeof startFakeSupabase>>;
beforeAll(async () => {
  db = await startFakeSupabase();
  vi.stubEnv("GAME_DEMO_DATA", "1");
  vi.stubEnv("SUPABASE_URL", db.url);
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", KEY);
});
afterAll(() => {
  vi.unstubAllEnvs();
  db.close();
});

describe("파티 저장", () => {
  it("여섯 명이 동시에 눌러도 모두 남고, 같은 선물은 한 명만 빼고 겹친다", async () => {
    const { createParty, readParty, ringParty } = await import("./party");
    const { id } = await createParty({ title: "집들이" });
    const names = ["하나", "두리", "세찬", "네오", "다섯", "여름"];
    await Promise.all(names.map((n, i) => ringParty(id, n, { name: n, gift: i < 3 ? "휴지 세트" : `물건${i}호` })));
    const v = await readParty(id, "하나");
    expect(v.guests).toHaveLength(6);
    expect(v.clashes).toBe(2);
  });
  it("저장소에 선물 이름이 남지 않는다", async () => {
    const { createParty, ringParty } = await import("./party");
    const { getStore } = await import("./store");
    const { id } = await createParty({ title: "엄마 생신", date: null });
    await ringParty(id, "g", { name: "막내", gift: "정관장 홍삼" });
    const saved = JSON.stringify(await getStore().getParty(id));
    expect(saved).toContain("막내");
    expect(saved).not.toMatch(/정관장|홍삼|ginseng/);
  });
  it("없는 파티, 나쁜 이름, 빈 선물은 사람 말로 알려 준다", async () => {
    const { createParty, readParty, ringParty } = await import("./party");
    await expect(readParty("없는번호", null)).rejects.toThrow("찾을 수 없어요");
    await expect(createParty({ title: "시발" })).rejects.toThrow("쓸 수 없는");
    await expect(createParty({ title: "생일", date: "2020-01-01" })).rejects.toThrow("1년 안");
    const { id } = await createParty({ title: "생일" });
    await expect(ringParty(id, "g", { name: "막내", gift: " " })).rejects.toThrow("선물을 두 글자");
    await expect(ringParty(id, "g", { name: "나", gift: "꽃다발" })).rejects.toThrow("이름은 2~10자");
  });
  it("보관 기간이 지난 파티만 지운다", async () => {
    const { createParty } = await import("./party");
    const { getStore } = await import("./store");
    const old = await createParty({ title: "지난 파티" }, Date.now() - 40 * 86400_000);
    const live = await createParty({ title: "이번 파티" });
    await getStore().pruneParties(Date.now());
    expect(await getStore().getParty(old.id)).toBeNull();
    expect(await getStore().getParty(live.id)).not.toBeNull();
  });
});
