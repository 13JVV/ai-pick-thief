// Supabase 저장소 시험: PostgREST 의 필요한 동작만 흉내 낸 가짜 서버로 실제 게임 흐름을 돌린다.
// 실제 데이터베이스 확인은 npm run check:db 가 한다.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { KEY, startFakeSupabase, stats } from "../../tools/fake-supabase";

let db: Awaited<ReturnType<typeof startFakeSupabase>>;

beforeAll(async () => {
  db = await startFakeSupabase();
  vi.stubEnv("GAME_DEMO_DATA", "1");
  vi.stubEnv("SUPABASE_URL", db.url + "/");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", KEY);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.UTC(2026, 11, 22, 1, 11, 0));
});
afterAll(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  db.close();
});

describe("Supabase 저장소", () => {
  it("구매·털이가 되고, 종료 요청을 동시에 여러 번 보내도 보상은 한 번", async () => {
    const game = await import("./game");
    const { getStore } = await import("./store");
    const { visibleSlots } = await import("../economy/core");
    const store = getStore();
    expect(store.kind).toBe("supabase");
    await game.createPlayer("a");
    await game.actions.buy("a", visibleSlots(Date.now())[5]);
    vi.setSystemTime(Date.now() + 61_500); // 소수 코인이 쌓인 채로도 정수 컬럼에 저장된다
    await game.actions.state("a");

    const { snap } = await (await import("./snapshot-service")).loadSnapshot();
    const { raid } = await game.startRaid("a", `ai:${snap!.vaults[0].aiId}`);
    vi.setSystemTime(Date.now() + 20_000);
    const end = () => game.endRaid("a", { raidId: raid.id, pedestal: raid.units[0].pedestal, outcome: "escaped" });
    const res = await Promise.allSettled([end(), end(), end()]);
    expect(res.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const p = (await store.getPlayer("a"))!;
    expect(p.totalRaidWins).toBe(1);
    expect(p.units).toHaveLength(2);
  });

  it("동시에 온 행동을 하나도 잃지 않는다", async () => {
    const game = await import("./game");
    const { getStore } = await import("./store");
    const before = (await getStore().getPlayer("a"))!.version;
    await Promise.all([game.actions.state("a"), game.actions.state("a"), game.actions.state("a")]);
    expect((await getStore().getPlayer("a"))!.version).toBe(before + 3);
  });

  it("스냅숏 본문은 바뀌었을 때만 다시 읽는다", async () => {
    const { getStore } = await import("./store");
    const { loadSnapshot, clearSnapshotCache } = await import("./snapshot-service");
    const { demoSnapshot } = await import("../genrank/demo");
    const s = demoSnapshot();
    await getStore().saveSnapshot(s);
    clearSnapshotCache();
    stats.snapshotBodyReads = 0;
    for (let i = 0; i < 5; i++) {
      await loadSnapshot();
      vi.setSystemTime(Date.now() + 61_000);
    }
    expect(stats.snapshotBodyReads).toBe(1);
    await getStore().saveSnapshot({ ...s, syncedAt: new Date(Date.now()).toISOString() });
    vi.setSystemTime(Date.now() + 61_000);
    await loadSnapshot();
    expect(stats.snapshotBodyReads).toBe(2);
  });

  it("하루 지난 털이 기록을 지운다", async () => {
    const { getStore } = await import("./store");
    expect(db.tables.raids.length).toBeGreaterThan(0);
    await getStore().pruneRaids(Date.now() + 1000);
    expect(db.tables.raids).toHaveLength(0);
  });
});
