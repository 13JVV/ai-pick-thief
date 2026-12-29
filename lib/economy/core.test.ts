import { describe, expect, it } from "vitest";
import { demoSnapshot } from "../genrank/demo";
import { brandIndex } from "../genrank/snapshot";
import { CONVEYOR, ECONOMY, RAID, RARITY, RUSH, WEEK_SET } from "./constants";
import {
  addToCollection,
  buy,
  canRebirth,
  collect,
  conveyorItem,
  GameError,
  incomeRate,
  makeUnit,
  pendingIncome,
  pickRarity,
  rebirth,
  refreshTickets,
  rumorBoostAt,
  sell,
  setVault,
  slotCount,
  visibleSlots,
  ensureWeekSet,
  stampWeekSet,
  weeklySet,
  weeklySetBrands,
  unitIncome,
  normalizePlayer,
  rarityOdds,
  rushAvailable,
  rushSlot,
  slotAt,
  startRush,
  weeklyLeaders,
} from "./core";
import { checkNickname } from "./nickname";
import { aiVaultLayout, minRunMs, playerBaseLayout, validateDefenses } from "./raid";
import type { Player } from "./types";

const snap = demoSnapshot();
const idx = brandIndex(snap);
const T0 = Date.UTC(2026, 11, 21, 3, 11, 0); // 소문 부스터가 없는 시각(정시+11분)

function newPlayer(over: Partial<Player> = {}): Player {
  return {
    id: "p1", nickname: "테스트", createdAt: T0, coins: ECONOMY.startCoins, lastCollectedAt: T0, lastSeenAt: T0,
    rebirths: 0, tickets: RAID.maxTickets, ticketsAt: T0, revengeTargets: [], shieldUntil: 0, units: [], defenses: [],
    collection: [], categoryTiers: {}, log: [], week: snap.week, weeklyRaidWins: 0, totalRaidWins: 0, dailyTargets: {},
    boughtSlots: [], tutorialStep: 0, freeClaimed: false, seenEventWeek: snap.week, weekSetWeek: "", weekSet: [], weekSetDone: false, lossDay: "", lossCount: 0, rushWeek: "", rushFrom: 0, rushUntil: 0, bagWeek: "", version: 0, ...over,
  };
}
const common = snap.categories[0].brands.find((b) => b.rarity === "common" && !b.traits.length)!;

describe("컨베이어", () => {
  it("같은 칸은 언제나 같은 브랜드(서버 검증 가능)", () => {
    expect(conveyorItem(snap, 12345)).toEqual(conveyorItem(snap, 12345));
  });
  it("5분마다 레드카펫은 전설 이상", () => {
    const it = conveyorItem(snap, CONVEYOR.redCarpetEverySlots * 7)!;
    expect(it.redCarpet).toBe(true);
    expect(["legendary", "mythic", "epic"]).toContain(it.rarity);
  });
  it("등장 확률이 밸런스 시트와 비슷하다", () => {
    const n = 20000;
    let common = 0;
    for (let i = 1; i <= n; i++) if (pickRarity(((i * 7919) % n) / n, 1 + CONVEYOR.mythicBoostLengthSlots) === "common") common++;
    expect(common / n).toBeCloseTo(RARITY.common.weight, 1);
  });
  it("첫 구매는 무료, 그다음은 코인 차감", () => {
    const p = newPlayer({ coins: 0 });
    const now = T0;
    const slots = visibleSlots(now);
    const u = buy(p, snap, idx, slots[5], now);
    expect(u.via).toBe("free");
    expect(p.freeClaimed).toBe(true);
    expect(() => buy(p, snap, idx, slots[4], now)).toThrow(GameError);
  });
  it("같은 칸 두 번·지나간 칸은 못 산다", () => {
    const p = newPlayer({ coins: 1e9, freeClaimed: true });
    const s = visibleSlots(T0);
    buy(p, snap, idx, s[3], T0);
    expect(() => buy(p, snap, idx, s[3], T0)).toThrow("이미");
    expect(() => buy(p, snap, idx, s[0] - 5, T0)).toThrow("지나갔");
  });
  it("칸이 가득 차면 못 산다", () => {
    const p = newPlayer({ coins: 1e9, freeClaimed: true });
    for (let i = 0; i < slotCount(p); i++) p.units.push(makeUnit(common, i, "none", "buy", T0, snap.week));
    expect(() => buy(p, snap, idx, visibleSlots(T0)[5], T0)).toThrow("가득");
  });
});

describe("수입 정산", () => {
  it("접속 중에는 100%", () => {
    const p = newPlayer({ units: [makeUnit(common, 0, "none", "buy", T0, snap.week)] });
    const rate = incomeRate(p, idx);
    const got = pendingIncome(p, idx, null, T0 + 60_000);
    expect(got.online).toBeCloseTo(rate * 60, 5);
    expect(got.offline).toBe(0);
  });
  it("오프라인은 50%, 최대 2시간", () => {
    const p = newPlayer({ units: [makeUnit(common, 0, "none", "buy", T0, snap.week)] });
    const rate = incomeRate(p, idx);
    const got = pendingIncome(p, idx, null, T0 + 10 * 3600_000);
    expect(got.online).toBeCloseTo(rate * 90, 5);
    expect(got.offline).toBeCloseTo(rate * 7200 * 0.5, 5);
    collect(p, idx, null, T0 + 10 * 3600_000);
    expect(p.lastCollectedAt).toBe(T0 + 10 * 3600_000);
  });
  it("환생 횟수만큼 수입 배수 +1, 골드 ×1.5", () => {
    const u = makeUnit(common, 0, "gold", "buy", T0, snap.week);
    const base = incomeRate(newPlayer({ units: [{ ...u, cosmetic: "none" }] }), idx);
    expect(incomeRate(newPlayer({ units: [u] }), idx)).toBeCloseTo(base * 1.5, 5);
    expect(incomeRate(newPlayer({ units: [u], rebirths: 2 }), idx)).toBeCloseTo(base * 1.5 * 3, 5);
  });
  it("소문 부스터 구간은 해당 카테고리 ×1.2", () => {
    const start = Date.UTC(2026, 11, 21, 3, 0, 0);
    const boost = rumorBoostAt(snap, start)!;
    const brand = snap.categories.find((c) => c.key === boost.category)!.brands.at(-1)!;
    const p = newPlayer({ lastCollectedAt: start, lastSeenAt: start + 3600_000, units: [makeUnit(brand, 0, "none", "buy", start, snap.week)] });
    const got = pendingIncome(p, idx, snap, start + 60_000);
    expect(got.online).toBeCloseTo(incomeRate(p, idx) * 60 * 1.2, 5);
  });
});

describe("판매·금고·도감·환생", () => {
  it("판매는 구매가의 50%", () => {
    const p = newPlayer({ coins: 0, units: [makeUnit(common, 0, "none", "buy", T0, snap.week)] });
    expect(sell(p, idx, p.units[0].id)).toBe(Math.floor(common.price / 2));
    expect(p.units).toHaveLength(0);
  });
  it("금고는 3칸", () => {
    const p = newPlayer({ units: [0, 1, 2, 3].map((i) => makeUnit(common, i, "none", "buy", T0, snap.week)) });
    p.units.slice(0, 3).forEach((u) => setVault(p, u.id, true));
    expect(() => setVault(p, p.units[3].id, true)).toThrow("금고");
  });
  it("카테고리 상위 10개 중 3·6·10개를 모으면 단계가 오르고, 그 카테고리 수입에만 붙는다", () => {
    const cat = snap.categories[1];
    const p = newPlayer({ units: [makeUnit(cat.brands.find((b) => b.rank === 20)!, 0, "none", "buy", T0, snap.week), makeUnit(common, 1, "none", "buy", T0, snap.week)] });
    const base = p.units.map((u) => unitIncome(u, p, idx));
    const seen: number[] = [];
    for (const b of cat.brands.filter((x) => x.rank <= 10)) {
      addToCollection(p, snap, b.key);
      p.weekSetDone = false;
      seen.push(p.categoryTiers[cat.key] ?? 0);
    }
    expect(seen).toEqual([0, 0, 1, 1, 1, 2, 2, 2, 2, 3]);
    expect(unitIncome(p.units[0], p, idx)).toBeCloseTo(base[0] * 2);
    expect(unitIncome(p.units[1], p, idx)).toBeCloseTo(base[1]);
  });
  it("예전 저장(완성 카테고리 목록)은 가장 높은 단계로 옮긴다", () => {
    const old = newPlayer() as Partial<Player> & { completedCategories?: string[] };
    delete old.categoryTiers;
    old.completedCategories = ["x"];
    expect(normalizePlayer(old as Player).categoryTiers).toEqual({ x: 3 });
  });
  it("환생: 100만 코인 + 신화 1개, 금고만 남김", () => {
    const mythic = snap.categories[0].brands[0];
    const p = newPlayer({ coins: 1_000_000, units: [makeUnit(mythic, 0, "none", "raid", T0, snap.week), makeUnit(common, 1, "none", "buy", T0, snap.week)] });
    expect(canRebirth(p, idx).ok).toBe(true);
    p.units[1].vault = true;
    rebirth(p, idx, T0);
    expect(p.rebirths).toBe(1);
    expect(p.coins).toBe(ECONOMY.startCoins);
    expect(p.units).toHaveLength(1);
    expect(slotCount(p)).toBe(15);
    expect(canRebirth(p, idx).needCoins).toBe(10_000_000);
  });
});

describe("털이", () => {
  it("티켓은 20분마다 1장, 최대 5장", () => {
    const p = newPlayer({ tickets: 2, ticketsAt: T0 });
    refreshTickets(p, T0 + RAID.ticketEveryMs * 2 + 1000);
    expect(p.tickets).toBe(4);
    refreshTickets(p, T0 + RAID.ticketEveryMs * 10);
    expect(p.tickets).toBe(5);
  });
  it("튜토리얼 창고는 함정이 없고, 난이도가 오를수록 함정이 많다", () => {
    expect(aiVaultLayout(0, "s").hazards).toHaveLength(0);
    expect(aiVaultLayout(6, "s").hazards.length).toBeGreaterThan(aiVaultLayout(1, "s").hazards.length);
    expect(aiVaultLayout(6, "s").lockMs).toBe(5000);
  });
  it("경보기가 있으면 제한 시간 −3초", () => {
    expect(playerBaseLayout([{ type: "alarm", x: 1, y: 4 }], "s").timeLimitMs).toBe(RAID.timeLimitMs - 3000);
  });
  it("무거운 브랜드일수록 최소 시간이 길다", () => {
    expect(minRunMs(0, "mythic")).toBeGreaterThan(minRunMs(0, "common"));
    expect(minRunMs(0, "common")).toBeGreaterThanOrEqual(RAID.minDurationMs);
  });
  it("방어물 배치 검증", () => {
    expect(validateDefenses([{ type: "laser", x: 1, y: 4 }], 3)).toBeNull();
    expect(validateDefenses([{ type: "laser", x: 1, y: 1 }], 3)).toMatch("가운데");
    expect(validateDefenses([{ type: "laser", x: 1, y: 4 }, { type: "sticky", x: 1, y: 4 }], 3)).toMatch("같은 칸");
    expect(validateDefenses(Array.from({ length: 4 }, (_, i) => ({ type: "sticky" as const, x: i, y: 4 })), 3)).toMatch("3개");
  });
});

describe("닉네임", () => {
  it("금칙어·브랜드 이름 거르기", () => {
    expect(checkNickname("번개너구리7")).toBeNull();
    expect(checkNickname("a")).toMatch("2~10");
    expect(checkNickname("시 발")).toMatch(/2~10|한글/);
    expect(checkNickname("시발왕")).toMatch("쓸 수 없는");
    expect(checkNickname("레고왕", ["레고"])).toMatch("브랜드");
  });
});

describe("주간 도감 세트", () => {
  it("주마다 같은 12개, 등급 구성 고정, 카테고리는 겹치지 않게", () => {
    const set = weeklySetBrands(snap);
    expect(set).toHaveLength(12);
    expect(weeklySet(demoSnapshot())).toEqual(set.map((b) => b.key)); // 새로 만든 스냅숏 객체여도 같은 세트
    expect(set.map((b) => b.rarity).sort()).toEqual([...WEEK_SET.mix].sort());
    expect(new Set(set.map((b) => b.category)).size).toBe(12);
    expect(set.filter((b) => b.rarity === "common").every((b) => b.rank <= WEEK_SET.commonMaxRank)).toBe(true);
    const other = weeklySet({ ...snap, week: "2027-01" });
    expect(other).not.toEqual(set.map((b) => b.key));
  });

  it("처음 2칸은 선물로 찍혀 있고, 다 모으면 그 주 수입 ×1.25", () => {
    const p = newPlayer();
    ensureWeekSet(p, snap);
    expect(p.weekSet).toHaveLength(WEEK_SET.gift);
    const keys = weeklySet(snap);
    const u = makeUnit(idx.get(keys[0])!, 0, "none", "buy", T0, snap.week);
    p.units.push(u);
    const before = unitIncome(u, p, idx);
    for (const k of keys.slice(WEEK_SET.gift)) expect(stampWeekSet(p, snap, k)).toBe(true);
    expect(stampWeekSet(p, snap, keys[5])).toBe(false); // 두 번 찍지 않음
    expect(p.weekSetDone).toBe(true);
    expect(unitIncome(u, p, idx)).toBeCloseTo(before * WEEK_SET.mult);
    // 새 주가 되면 다시 시작
    ensureWeekSet(p, { ...snap, week: "2027-01" });
    expect(p.weekSetDone).toBe(false);
  });

  it("컨베이어에 세트 브랜드가 충분히 자주 나온다(등급 확률은 그대로)", () => {
    const keys = new Set(weeklySet(snap));
    let hits = 0;
    const N = 20_000;
    const counts: Record<string, number> = {};
    for (let s = 1; s <= N; s++) {
      const it = conveyorItem(snap, s)!;
      if (keys.has(it.brandKey)) hits++;
      if (s % CONVEYOR.redCarpetEverySlots !== 0) counts[it.rarity] = (counts[it.rarity] ?? 0) + 1;
    }
    expect(hits / N).toBeGreaterThan(0.2);
    expect(hits / N).toBeLessThan(0.4);
    expect(counts.common / N).toBeGreaterThan(0.6);
  });
});

describe("확률 공개", () => {
  it("공개하는 확률은 합이 1이고 실제 추첨 결과와 맞는다", () => {
    for (const [boost, slot] of [[false, CONVEYOR.mythicBoostLengthSlots + 1], [true, 1]] as const) {
      const odds = rarityOdds(boost);
      expect(Object.values(odds).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
      const N = 100_000;
      const seen: Record<string, number> = {};
      for (let i = 0; i < N; i++) seen[pickRarity((i + 0.5) / N, slot)] = (seen[pickRarity((i + 0.5) / N, slot)] ?? 0) + 1;
      for (const [r, o] of Object.entries(odds)) expect(seen[r] / N).toBeCloseTo(o, 3);
    }
  });
});

describe("주간 발표와 급상승 러시", () => {
  it("1위가 바뀐 카테고리를 먼저 발표한다", () => {
    const l = weeklyLeaders(snap);
    expect(l).toHaveLength(snap.categories.length);
    const lastChanged = l.map((x) => x.changed).lastIndexOf(true);
    const firstKept = l.findIndex((x) => !x.changed);
    if (lastChanged >= 0 && firstKept >= 0) expect(lastChanged).toBeLessThan(firstKept);
    for (const x of l) expect(idx.get(x.key)?.rank).toBe(1);
  });

  it("러시는 첫 털이 뒤 주 1번, 다음 칸부터 30분", () => {
    const p = newPlayer();
    expect(() => startRush(p, snap.week, T0)).toThrow("첫 털이");
    p.tutorialStep = 3;
    startRush(p, snap.week, T0);
    expect(rushSlot(p, slotAt(T0))).toBe(false);
    expect(rushSlot(p, slotAt(T0) + 1)).toBe(true);
    expect(rushSlot(p, slotAt(T0) + 1 + RUSH.lengthMs / CONVEYOR.intervalMs)).toBe(false);
    expect(() => startRush(p, snap.week, T0 + 1)).toThrow("이미");
    expect(rushAvailable(p, "다음 주")).toBe(true);
  });

  it("러시는 급상승 브랜드를 늘리고 등급 확률은 바꾸지 않는다", () => {
    let normal = 0;
    let rush = 0;
    for (let s = 1; s < 4000; s++) {
      const a = conveyorItem(snap, s)!;
      const b = conveyorItem(snap, s, true)!;
      if (idx.get(a.brandKey)!.traits.includes("rising")) normal++;
      if (idx.get(b.brandKey)!.traits.includes("rising")) rush++;
      expect(b.rarity).toBe(a.rarity);
    }
    expect(rush).toBeGreaterThan(normal * 1.5);
  });
});
