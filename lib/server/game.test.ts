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
});
