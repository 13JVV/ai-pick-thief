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

const all = [0, 1, 2, 3, 4, 5];

describe("몰래 떠보기", () => {
  it("만들고, 받을 사람이 고르면, 숨긴 사람만 결과를 본다", async () => {
    const { answerKeep, createKeep, readKeep, tallies } = await import("./keep");
    const { id } = await createKeep("me", { who: "엄마", gift: "수면 양말", cash: true });
    const seen = await readKeep(id, null);
    expect(seen.role === "guest" && seen.items).toHaveLength(6);
    expect(JSON.stringify(seen)).not.toContain("from");
    await expect(answerKeep(id, "me", { order: all, v: 0 })).rejects.toMatchObject({ code: "owner" });
    // 두 사람이 동시에 답해도 하나만 남는다
    const two = await Promise.allSettled([answerKeep(id, null, { order: all, v: 0 }), answerKeep(id, "x", { order: [...all].reverse(), v: 0 })]);
    expect(two.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await readKeep(id, "me")).done).toBe(true);
    expect(JSON.stringify(await readKeep(id, null))).not.toContain("order");
    const { real } = await tallies("2026-53주");
    expect(real).toMatchObject({ rounds: 1 });
    // 집계에는 선물 이름도 사람 번호도 없다
    expect(JSON.stringify(real)).not.toMatch(/양말|voters":\["/);
  });
  it("초대받은 사람만 함께 숨기고, 고르는 사이 바뀌면 다시 고르게 한다", async () => {
    const { answerKeep, createKeep, joinKeep, readKeep } = await import("./keep");
    const { id } = await createKeep("me", { who: "엄마", gift: "수면 양말" });
    const k = await readKeep(id, "me");
    const join = k.role === "giver" ? k.join : "";
    await expect(joinKeep(id, "sis", { join: "틀림", gift: "안마기" })).rejects.toMatchObject({ code: "join" });
    // 자리가 둘 남았는데 셋이 동시에 숨긴다
    const three = await Promise.allSettled(["sis", "bro", "aunt"].map((g, i) => joinKeep(id, g, { join, gift: ["안마기", "꽃다발", "등산 가방"][i] })));
    expect(three.filter((r) => r.status === "fulfilled")).toHaveLength(2);
    await expect(answerKeep(id, null, { order: all, v: 0 })).rejects.toMatchObject({ code: "changed" });
    await answerKeep(id, null, { order: all, v: 2 });
    await expect(joinKeep(id, "late", { join, gift: "모자" })).rejects.toMatchObject({ code: "done" });
  });
  it("고르는 동안 숨긴 사람만 지금까지 내준 칸을 보고, 확정하면 답이 우선한다", async () => {
    const { answerKeep, createKeep, followKeep, joinKeep, readKeep } = await import("./keep");
    const { id } = await createKeep("me", { who: "엄마", gift: "수면 양말" });
    const live = async (at?: number) => {
      const k = await readKeep(id, "me", undefined, at);
      return k.role === "giver" ? k.live : null;
    };
    expect(await live()).toBeUndefined();
    await followKeep(id, null, { gone: [], v: 0 });
    expect(await live()).toEqual({ gone: [], on: true });
    await followKeep(id, null, { gone: [3, 1], v: 0 });
    expect(await live()).toEqual({ gone: [3, 1], on: true });
    // 오래 누르지 않으면 고르다 멈춘 것으로 본다
    expect(await live(Date.now() + 120_000)).toEqual({ gone: [3, 1], on: false });
    expect(JSON.stringify(await readKeep(id, null))).not.toContain("gone");
    for (const gone of [all, [1, 1], [9], "x"]) await expect(followKeep(id, null, { gone, v: 0 })).rejects.toMatchObject({ code: "order" });
    await expect(followKeep(id, "me", { gone: [1], v: 0 })).rejects.toMatchObject({ code: "owner" });
    // 형제가 숨겨 진열장이 바뀌면 옛 자리는 뜻이 달라져서 보여 주지 않는다
    const k = await readKeep(id, "me");
    await joinKeep(id, "sis", { join: k.role === "giver" ? k.join : "", gift: "안마기" });
    expect(await live()).toBeUndefined();
    await expect(followKeep(id, null, { gone: [1], v: 0 })).rejects.toMatchObject({ code: "changed" });
    await answerKeep(id, null, { order: all, v: 1 });
    await expect(followKeep(id, null, { gone: [1], v: 1 })).rejects.toMatchObject({ code: "done" });
    expect(await live()).toBeUndefined();
  });
  it("첫 화면 놀이는 한 사람을 한 번만 센다", async () => {
    const { playRound } = await import("./keep");
    const { loadAnswers } = await import("./snapshot-service");
    const week = (await loadAnswers()).now!.weekLabel;
    expect(await playRound("a", { order: all, week })).toEqual({ rounds: 1, same: 1 });
    expect(await playRound("a", { order: all, week })).toEqual({ rounds: 1, same: 1 });
    await Promise.all([playRound("b", { order: all, week }), playRound("c", { order: [...all].reverse(), week })]);
    expect(await playRound("a", { order: all, week })).toEqual({ rounds: 3, same: 2 });
    await expect(playRound("d", { order: all, week: "2020-01주" })).rejects.toMatchObject({ code: "week" });
  });
  it("종류 안에서 고르는 판도 만든다", async () => {
    const { createKeep, readKeep } = await import("./keep");
    const { id } = await createKeep("me", { who: "엄마", gift: "이름 모를 것", kind: "long-wallets-gifts-mom" });
    const k = await readKeep(id, null);
    expect(k.role === "guest" && new Set(k.items.map((i) => i.art))).toEqual(new Set(["wallet"]));
  });
  it("모르는 선물은 그림을 고르게 하고, 이상한 이름은 받지 않는다", async () => {
    const { createKeep } = await import("./keep");
    await expect(createKeep("me", { who: "친구", gift: "화투" })).rejects.toMatchObject({ code: "art" });
    expect((await createKeep("me", { who: "친구", gift: "화투", art: "bag" })).id).toHaveLength(10);
    for (const gift of ["", "a", "http://x.co", "<b>양말</b>"]) await expect(createKeep("me", { who: "친구", gift })).rejects.toMatchObject({ code: "gift" });
    await expect(createKeep("me", { who: "사장", gift: "양말" })).rejects.toMatchObject({ code: "who" });
  });
  it("2주가 지나면 못 열고 지워진다", async () => {
    const { createKeep, followKeep, readKeep } = await import("./keep");
    const { getStore } = await import("./store");
    const { id } = await createKeep("me", { who: "아빠", gift: "안마기" });
    await followKeep(id, null, { gone: [0], v: 0 });
    const later = Date.now() + 15 * 86400_000;
    await expect(readKeep(id, "me", undefined, later)).rejects.toMatchObject({ code: "no_keep" });
    await getStore().pruneRooms(later);
    expect(await getStore().getKeep(id)).toBeNull();
    expect(await getStore().getLive(id)).toBeNull();
  });
});
