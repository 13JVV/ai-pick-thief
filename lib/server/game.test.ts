// 서버 권위 통합 테스트: 데모 스냅숏 + 임시 파일 저장소로 두 플레이어가 서로 털이한다.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const T0 = Date.UTC(2026, 11, 22, 1, 11, 0);
let game: typeof import("./game");
let store: import("./store").Store;

beforeAll(async () => {
  process.env.GAME_DEMO_DATA = "1";
  process.env.DATA_DIR = mkdtempSync(join(tmpdir(), "apt-"));
  delete process.env.SUPABASE_URL;
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T0);
  game = await import("./game");
  store = (await import("./store")).getStore();
});
afterAll(() => vi.useRealTimers());

const advance = (ms: number) => vi.setSystemTime(Date.now() + ms);

describe("플레이어 간 털이", () => {
  it("구매 → 털이 → 보호막 → 복수까지 서버가 검증한다", async () => {
    await game.createPlayer("alice");
    await game.createPlayer("bob");

    // 둘 다 무료 브랜드 하나씩
    const { visibleSlots } = await import("../economy/core");
    await game.actions.buy("alice", visibleSlots(Date.now())[5]);
    await game.actions.buy("bob", visibleSlots(Date.now())[4]);

    // 막 시작한 기지는 30분 보호
    await expect(game.startRaid("alice", "player:bob")).rejects.toThrow("30분");
    advance(31 * 60_000);

    const { raid } = await game.startRaid("alice", "player:bob");
    expect(raid.units).toHaveLength(1);
    const alice1 = (await store.getPlayer("alice"))!;
    expect(alice1.tickets).toBe(4);

    // 최소 시간보다 빨리 끝내면 거절(치트 방지)
    const fast = await game.endRaid("alice", { raidId: raid.id, pedestal: raid.units[0].pedestal, outcome: "escaped" });
    expect(fast.result).toBe("lost");
    expect(fast.message).toContain("서버 검증");

    // 다시 시도해서 정상 시간에 성공
    const { raid: r2 } = await game.startRaid("alice", "player:bob");
    advance(9_000);
    const ok = await game.endRaid("alice", { raidId: r2.id, pedestal: r2.units[0].pedestal, outcome: "escaped" });
    expect(ok.result).toBe("won");
    const alice = (await store.getPlayer("alice"))!;
    const bob = (await store.getPlayer("bob"))!;
    expect(alice.units).toHaveLength(2);
    expect(bob.units).toHaveLength(0);
    expect(bob.shieldUntil).toBeGreaterThan(Date.now());
    expect(bob.revengeTargets).toContain("alice");
    expect(bob.log.at(-1)?.kind).toBe("stolen");

    // 같은 털이를 두 번 끝낼 수 없다
    await expect(game.endRaid("alice", { raidId: r2.id, pedestal: 0, outcome: "escaped" })).rejects.toThrow("이미");

    // 밥은 보호막 중이라 다른 사람이 못 털지만, 밥의 복수는 티켓 없이 가능
    const { raid: rev } = await game.startRaid("bob", "player:alice");
    expect((await store.getPlayer("bob"))!.tickets).toBe(5);
    expect(rev.units.length).toBeGreaterThan(0);
  });

  it("금고에 넣은 브랜드는 털 수 없다", async () => {
    await game.createPlayer("carol");
    const { visibleSlots } = await import("../economy/core");
    await game.actions.buy("carol", visibleSlots(Date.now())[5]);
    const carol = (await store.getPlayer("carol"))!;
    await game.actions.vault("carol", carol.units[0].id, true);
    advance(31 * 60_000);
    await expect(game.startRaid("alice", "player:carol")).rejects.toThrow("금고");
  });

  it("모임 털이 보따리는 일주일에 한 번만 진열되고, 고친 주소는 거절한다", async () => {
    const { GATHERINGS, buildShelves, encodeBag, weekCode } = await import("../bag");
    const { loadAnswers } = await import("./snapshot-service");
    const { now } = await loadAnswers();
    const code = encodeBag({ gathering: "party", week: weekCode(now!.weekLabel), picks: buildShelves(GATHERINGS[0], now!).map((s) => [s.asks[0].qid, s.asks[0].corner[0].id]) });
    await game.createPlayer("dana");
    await expect(game.actions.bag("dana", code.replace("party", "nope"))).rejects.toThrow("보따리");
    const { result, state } = await game.actions.bag("dana", code);
    expect(result.placed).toBeTruthy();
    expect(state.player.units).toHaveLength(1);
    expect(["common", "rare", "epic"]).toContain(state.player.units[0].rarity);
    expect(state.player.collection.length).toBeGreaterThan(1);
    await expect(game.actions.bag("dana", code)).rejects.toThrow("이미 진열");
    expect((await store.getPlayer("dana"))!.units).toHaveLength(1);
  });

  it("AI 창고 털이 성공 문구에 그 AI의 추천 수가 나온다", async () => {
    await game.createPlayer("dave");
    const { raid } = await game.startRaid("dave", "ai:claude");
    const target = raid.units[1];
    advance(15_000);
    const res = await game.endRaid("dave", { raidId: raid.id, pedestal: target.pedestal, outcome: "escaped" });
    expect(res.result).toBe("won");
    expect(res.message).toMatch(/Claude가 \d+번 중 \d+번 추천한/);
  });

  it("오프라인 수입은 50%, 최대 2시간", async () => {
    await game.createPlayer("erin");
    const { visibleSlots } = await import("../economy/core");
    await game.actions.buy("erin", visibleSlots(Date.now())[5]);
    const before = (await store.getPlayer("erin"))!.coins;
    advance(5 * 3600_000);
    const { state } = await game.actions.state("erin");
    expect(state.offline?.coins).toBeGreaterThan(0);
    expect(state.player.coins).toBeGreaterThan(before);
  });

  it("막아 내면 주인에게 보상, 다시 들어오면 자리 비운 사이 리포트", async () => {
    await game.createPlayer("fay");
    await game.createPlayer("gus");
    const { visibleSlots } = await import("../economy/core");
    await game.actions.buy("fay", visibleSlots(Date.now())[5]);
    advance(31 * 60_000);
    await game.actions.state("fay");
    const before = (await store.getPlayer("fay"))!.coins;
    const { raid } = await game.startRaid("gus", "player:fay");
    advance(6_000);
    const res = await game.endRaid("gus", { raidId: raid.id, pedestal: raid.units[0].pedestal, outcome: "caught" });
    expect(res.result).toBe("lost");
    const fay = (await store.getPlayer("fay"))!;
    expect(fay.log.at(-1)?.reward).toBeGreaterThanOrEqual(20);
    expect(fay.coins).toBeGreaterThan(before);
    advance(10 * 60_000);
    const { state } = await game.actions.state("fay");
    expect(state.offline?.defended).toBe(1);
    expect(state.offline?.reward).toBeGreaterThanOrEqual(20);
  });

  it("한 기지는 하루 3번까지만 털린다", async () => {
    const { loadSnapshot } = await import("./snapshot-service");
    const { idx } = await loadSnapshot();
    // 저장소의 플레이어를 직접 고친다(보호막은 이 테스트에서 끄고 상한만 확인)
    const tweak = async (id: string, f: (p: import("../economy/types").Player) => void) => {
      const p = (await store.getPlayer(id))!;
      f(p);
      await store.savePlayer(p, game.summarize(p, idx), p.version);
    };
    await game.createPlayer("hana");
    await tweak("hana", (p) => (p.coins = 1e6));
    const { visibleSlots } = await import("../economy/core");
    for (let i = 0; i < 5; i++) {
      await game.actions.buy("hana", visibleSlots(Date.now())[5]);
      advance(3_000);
    }
    advance(31 * 60_000);
    const thieves = ["t1", "t2", "t3", "t4"];
    for (const t of thieves) await game.createPlayer(t);
    for (const t of thieves.slice(0, 3)) {
      await tweak("hana", (p) => (p.shieldUntil = 0));
      const { raid } = await game.startRaid(t, "player:hana");
      advance(9_000);
      const r = await game.endRaid(t, { raidId: raid.id, pedestal: raid.units[0].pedestal, outcome: "escaped" });
      expect(r.result).toBe("won");
    }
    expect((await store.getPlayer("hana"))!.lossCount).toBe(3);
    await tweak("hana", (p) => (p.shieldUntil = 0));
    await expect(game.startRaid("t4", "player:hana")).rejects.toThrow("쉬는 중");
    const targets = await game.raidTargets("t4");
    expect(targets.players.find((p) => p.id === "hana")?.capped).toBe(true);
    const { state } = await game.actions.state("hana");
    expect(state.player.losses).toEqual({ today: 3, max: 3 });
  });

  it("상태에 이번 주 세트 12칸과 선물 2칸이 실린다", async () => {
    const { state } = await game.actions.state("hana");
    expect(state.player.weekSet.keys).toHaveLength(12);
    expect(state.player.weekSet.got.slice(0, 2)).toEqual(state.player.weekSet.gift);
  });

  it("순위표에 AI 경쟁자 6명이 표시와 함께 섞이고 높은 순서를 지킨다", async () => {
    const b = await game.leaderboard();
    expect(b.netWorth.filter((r) => r.ai)).toHaveLength(6);
    expect(b.netWorth.some((r) => !r.ai && r.nickname.includes("창고지기"))).toBe(false);
    for (const rows of [b.netWorth, b.raids, b.collection]) for (let i = 1; i < rows.length; i++) expect(rows[i - 1].value).toBeGreaterThanOrEqual(rows[i].value);
  });

  it("공개 기지에 공유 카드가 쓰는 이번 주 기록이 실린다", async () => {
    const hana = (await store.getPlayer("hana"))!;
    const b = (await game.publicBase(hana.nickname))!;
    expect(b.rarities).toHaveLength(hana.units.length);
    expect(b.weekSet.total).toBe(12);
    expect(b.leader?.name).toBeTruthy();
  });

  it("새 주가 오면 발표 이벤트에 내 브랜드 승급이 실리고, 러시는 주 1번만 시작된다", async () => {
    const { loadSnapshot, clearSnapshotCache } = await import("./snapshot-service");
    const { snap } = await loadSnapshot();
    const before = (await game.actions.state("hana")).state;
    const unit = before.player.units.find((u) => u.rarity !== "mythic")!;
    // 내 브랜드 하나가 1위가 된 다음 주 스냅숏
    const next = structuredClone(snap!);
    next.week = "2099-01-04";
    next.weekLabel = "2099-01주";
    for (const c of next.categories) for (const b of c.brands) if (b.key === unit.brandKey) b.rarity = "mythic";
    await store.saveSnapshot(next);
    clearSnapshotCache();
    const { state } = await game.actions.state("hana");
    expect(state.week).toBe(next.week);
    expect(state.event?.promoted).toContainEqual(expect.objectContaining({ name: unit.name, to: "mythic" }));
    expect((await game.actions.state("hana")).state.event).toBeUndefined();

    await expect(game.actions.rush("hana")).rejects.toThrow("첫 털이");
    await game.actions.tutorial("hana", 3);
    const rush = (await game.actions.rush("hana")).state.player.rush;
    expect(rush.available).toBe(false);
    expect(rush.until - rush.from).toBe(30 * 60_000);
    await expect(game.actions.rush("hana")).rejects.toThrow("이미");
  });
});
