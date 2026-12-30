// 떠보기 서버 시험: 가짜 Supabase 로 실제 저장 경로를 지난다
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

describe("몰래 떠보기", () => {
  it("만들고, 받을 사람이 고르면, 보낸 사람만 결과를 본다", async () => {
    const { answerKeep, createKeep, readKeep } = await import("./keep");
    const { id } = await createKeep("me", { who: "엄마", gift: "수면 양말", cash: true });
    const seen = await readKeep(id, null);
    expect(seen.items).toHaveLength(6);
    expect(JSON.stringify(seen)).not.toContain("from");
    await expect(answerKeep(id, "me", [0, 1, 2, 3, 4, 5])).rejects.toMatchObject({ code: "owner" });
    // 두 사람이 동시에 답해도 하나만 남는다
    const two = await Promise.allSettled([answerKeep(id, null, [0, 1, 2, 3, 4, 5]), answerKeep(id, "x", [5, 4, 3, 2, 1, 0])]);
    expect(two.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await readKeep(id, "me")).done).toBe(true);
    expect(JSON.stringify(await readKeep(id, null))).not.toContain("order");
  });
  it("모르는 선물은 그림을 고르게 하고, 이상한 이름은 받지 않는다", async () => {
    const { createKeep } = await import("./keep");
    await expect(createKeep("me", { who: "친구", gift: "화투" })).rejects.toMatchObject({ code: "art" });
    expect((await createKeep("me", { who: "친구", gift: "화투", art: "bag" })).id).toHaveLength(10);
    for (const gift of ["", "a", "http://x.co", "<b>양말</b>"]) await expect(createKeep("me", { who: "친구", gift })).rejects.toMatchObject({ code: "gift" });
    await expect(createKeep("me", { who: "사장", gift: "양말" })).rejects.toMatchObject({ code: "who" });
  });
  it("2주가 지나면 못 열고 지워진다", async () => {
    const { createKeep, readKeep } = await import("./keep");
    const { getStore } = await import("./store");
    const { id } = await createKeep("me", { who: "아빠", gift: "안마기" });
    await expect(readKeep(id, "me", Date.now() + 15 * 86400_000)).rejects.toMatchObject({ code: "no_keep" });
    await getStore().pruneParties(Date.now() + 15 * 86400_000);
    expect(await getStore().getKeep(id)).toBeNull();
  });
});
