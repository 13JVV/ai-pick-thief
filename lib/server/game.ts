// 서버 권위 게임 서비스: 모든 경제 행동은 여기서 검증하고 저장한다.
import { AI_SERVICES } from "../genrank/config.ts";
import type { BrandSnap, Snapshot } from "../genrank/snapshot.ts";
import { DEFENSE, ECONOMY, RAID, RARITY, WEEK_SET, type DefenseType, type Rarity, type Trait } from "../economy/constants.ts";
import {
  displayBag,
  addToCollection,
  buy,
  canRebirth,
  collect,
  defenseSlotCount,
  ensureWeekSet,
  freeSlot,
  GameError,
  incomeRate,
  kstDay,
  lossesToday,
  makeUnit,
  moveUnit,
  netWorth,
  newId,
  normalizePlayer,
  rebirth,
  refreshTickets,
  rumorBoostAt,
  rushAvailable,
  sell,
  setVault,
  slotCount,
  startRush,
  unitIncome,
  unitPrice,
  unitStats,
  weeklyLeaders,
  weeklySet,
  type BrandIndex,
} from "../economy/core.ts";
import { checkNickname, randomNickname } from "../economy/nickname.ts";
import { rivals } from "../economy/rivals.ts";
import { aiVaultLayout, minRunMs, playerBaseLayout, validateDefenses, type RaidTargetUnit } from "../economy/raid.ts";
import type { DefensePlacement, Player, Unit } from "../economy/types.ts";
import { resolveBag } from "../bag.ts";
import { itemId } from "../genrank/answers.ts";
import { loadAnswers, loadSnapshot } from "./snapshot-service.ts";
import { getStore, type PlayerSummary, type RaidRecord } from "./store.ts";

// ───────────── 화면으로 보내는 모양 ─────────────

export interface UnitView extends Unit {
  rarity: Rarity;
  traits: Trait[];
  income: number;
  price: number;
  inSnapshot: boolean;
}

export interface WeeklyEvent {
  week: string;
  weekLabel: string;
  promoted: RankChange[];
  demoted: RankChange[];
}

export interface RankChange {
  name: string;
  category: string;
  cosmetic: Unit["cosmetic"];
  from: Rarity;
  to: Rarity;
}

export interface PlayerView {
  id: string;
  nickname: string;
  coins: number;
  incomeRate: number;
  netWorth: number;
  rebirths: number;
  incomeMult: number;
  slotCount: number;
  defenseSlotCount: number;
  tickets: number;
  nextTicketAt: number | null;
  shieldUntil: number;
  newbieUntil: number;
  units: UnitView[];
  defenses: DefensePlacement[];
  collection: string[];
  categoryTiers: Record<string, number>;
  log: Player["log"];
  revengeTargets: { id: string; nickname: string }[];
  weeklyRaidWins: number;
  totalRaidWins: number;
  tutorialStep: number;
  freeClaimed: boolean;
  rebirth: { cost: number; hasMythic: boolean; ok: boolean };
  boughtSlots: number[];
  /** 이번 주 도감 세트: 12개 브랜드 key(일반 → 전설), 도장 찍은 것, 환영 선물 칸, 완성 여부 */
  weekSet: { keys: string[]; got: string[]; gift: string[]; done: boolean; mult: number };
  /** 오늘 털린 횟수 / 하루 상한 */
  losses: { today: number; max: number };
  /** 급상승 러시: 이번 주에 쓸 수 있는지, 진행 구간 */
  rush: { available: boolean; from: number; until: number };
}

/** 자리를 비운 사이 일어난 일(다시 들어왔을 때 한 번 보여 줌) */
export interface AwayReport {
  coins: number;
  ms: number;
  stolen: { by: string; byNickname: string; unitName: string; canRevenge: boolean }[];
  defended: number;
  reward: number;
}

export interface StateResponse {
  now: number;
  /** 서버가 쓰는 스냅숏의 주. 화면이 들고 있는 것과 다르면 스냅숏을 다시 받는다 */
  week: string;
  player: PlayerView;
  offline?: AwayReport;
  event?: WeeklyEvent;
  boost: { category: string; until: number } | null;
}

// ───────────── 공통 ─────────────

async function requireSnapshot(): Promise<{ snap: Snapshot; idx: BrandIndex }> {
  const { snap, idx } = await loadSnapshot();
  if (!snap) throw new GameError("no_data", "이번 주 AI 추천 데이터를 아직 받지 못했어요. 잠시 후 다시 시도해 주세요", 503);
  return { snap, idx };
}

export function summarize(p: Player, idx: BrandIndex): PlayerSummary {
  const top = [...p.units].sort((a, b) => unitPrice(b, idx) - unitPrice(a, idx)).slice(0, 3);
  return {
    id: p.id,
    nickname: p.nickname,
    netWorth: netWorth(p, idx),
    weeklyRaidWins: p.weeklyRaidWins,
    collectionCount: p.collection.length,
    week: p.week,
    shieldUntil: p.shieldUntil,
    lossDay: p.lossDay,
    lossCount: p.lossCount,
    rebirths: p.rebirths,
    topUnits: top.map((u) => ({ name: u.name, category: u.category, brandKey: u.brandKey, cosmetic: u.cosmetic })),
  };
}

function newPlayer(id: string, now: number, week: string): Player {
  return {
    id,
    nickname: randomNickname(),
    createdAt: now,
    coins: ECONOMY.startCoins,
    lastCollectedAt: now,
    lastSeenAt: now,
    rebirths: 0,
    tickets: RAID.maxTickets,
    ticketsAt: now,
    revengeTargets: [],
    shieldUntil: 0,
    units: [],
    defenses: [],
    collection: [],
    categoryTiers: {},
    log: [],
    week,
    weeklyRaidWins: 0,
    totalRaidWins: 0,
    dailyTargets: {},
    boughtSlots: [],
    tutorialStep: 0,
    freeClaimed: false,
    seenEventWeek: week,
    weekSetWeek: "",
    weekSet: [],
    weekSetDone: false,
    lossDay: "",
    lossCount: 0,
    rushWeek: "",
    rushFrom: 0,
    rushUntil: 0,
    bagWeek: "",
    version: 0,
  };
}

export async function createPlayer(id: string): Promise<Player> {
  const { snap, idx } = await requireSnapshot();
  const now = Date.now();
  const store = getStore();
  for (let i = 0; i < 5; i++) {
    const p = newPlayer(id, now, snap.week);
    try {
      if (await store.savePlayer(p, summarize(p, idx), null)) return p;
    } catch (e) {
      if ((e as Error).message !== "nickname_taken") throw e;
    }
  }
  throw new GameError("create", "플레이어를 만들지 못했어요. 다시 시도해 주세요", 500);
}

/** 주간 시즌 교체: 보유 브랜드 등급을 이번 주 데이터로 재평가하고 주간 기록을 초기화 */
function applyWeek(p: Player, snap: Snapshot, idx: BrandIndex): WeeklyEvent | undefined {
  if (p.seenEventWeek === snap.week) return undefined;
  const ev: WeeklyEvent = { week: snap.week, weekLabel: snap.weekLabel, promoted: [], demoted: [] };
  const order: Rarity[] = ["common", "rare", "epic", "legendary", "mythic"];
  for (const u of p.units) {
    const r = unitStats(u, idx).rarity;
    if (r !== u.lastRarity) {
      (order.indexOf(r) > order.indexOf(u.lastRarity) ? ev.promoted : ev.demoted).push({ name: u.name, category: u.category, cosmetic: u.cosmetic, from: u.lastRarity, to: r });
    }
    u.lastRarity = r;
    u.lastWeek = snap.week;
  }
  p.seenEventWeek = snap.week;
  p.week = snap.week;
  p.weeklyRaidWins = 0;
  return ev;
}

function view(p: Player, snap: Snapshot, idx: BrandIndex, now: number, revengeNames: Map<string, string>): PlayerView {
  const boost = rumorBoostAt(snap, now);
  const rb = canRebirth(p, idx);
  return {
    id: p.id,
    nickname: p.nickname,
    coins: p.coins,
    incomeRate: incomeRate(p, idx, boost?.category ?? null),
    netWorth: netWorth(p, idx),
    rebirths: p.rebirths,
    incomeMult: 1 + p.rebirths,
    slotCount: slotCount(p),
    defenseSlotCount: defenseSlotCount(p),
    tickets: p.tickets,
    nextTicketAt: p.tickets >= RAID.maxTickets ? null : p.ticketsAt + RAID.ticketEveryMs,
    shieldUntil: p.shieldUntil,
    newbieUntil: p.createdAt + RAID.newbieShieldMs,
    units: p.units.map((u) => {
      const s = unitStats(u, idx);
      return { ...u, rarity: s.rarity, traits: s.traits, income: unitIncome(u, p, idx, boost?.category ?? null), price: unitPrice(u, idx), inSnapshot: s.inSnapshot };
    }),
    defenses: p.defenses,
    collection: p.collection,
    categoryTiers: p.categoryTiers,
    log: p.log.slice(-30).reverse(),
    revengeTargets: p.revengeTargets.map((id) => ({ id, nickname: revengeNames.get(id) ?? "누군가" })),
    weeklyRaidWins: p.weeklyRaidWins,
    totalRaidWins: p.totalRaidWins,
    tutorialStep: p.tutorialStep,
    freeClaimed: p.freeClaimed,
    rebirth: { cost: rb.needCoins, hasMythic: rb.hasMythic, ok: rb.ok },
    boughtSlots: p.boughtSlots,
    weekSet: {
      keys: weeklySet(snap),
      got: p.weekSet,
      gift: weeklySet(snap).slice(0, WEEK_SET.gift),
      done: p.weekSetDone,
      mult: WEEK_SET.mult,
    },
    losses: { today: lossesToday(p, now), max: RAID.maxLossesPerDay },
    rush: { available: rushAvailable(p, snap.week), from: p.rushFrom, until: p.rushUntil },
  };
}

/**
 * 플레이어를 읽어 수입 정산·티켓 충전·주간 재평가를 한 뒤 fn 을 실행하고, 버전이 같을 때만 저장한다.
 * 동시에 다른 요청(예: 다른 사람이 나를 털이)이 먼저 저장했으면 다시 읽어서 재시도한다.
 */
export async function withPlayer<T>(
  id: string,
  fn: (p: Player, ctx: { snap: Snapshot; idx: BrandIndex; now: number }) => T | Promise<T>,
): Promise<{ result: T; state: StateResponse }> {
  const { snap, idx } = await requireSnapshot();
  const store = getStore();
  for (let attempt = 0; attempt < 5; attempt++) {
    const p = await store.getPlayer(id);
    if (!p) throw new GameError("no_player", "플레이어 정보를 찾을 수 없어요. 새로고침해 주세요", 401);
    normalizePlayer(p);
    const version = p.version;
    const now = Date.now();
    const lastSeen = p.lastSeenAt;
    const wasOfflineMs = now - lastSeen;
    const got = collect(p, idx, snap, now);
    refreshTickets(p, now);
    const event = applyWeek(p, snap, idx);
    ensureWeekSet(p, snap);
    const result = await fn(p, { snap, idx, now });
    if (await store.savePlayer(p, summarize(p, idx), version)) {
      const names = new Map<string, string>();
      for (const o of await Promise.all(p.revengeTargets.map((rid) => store.getPlayer(rid)))) if (o) names.set(o.id, o.nickname);
      const boost = rumorBoostAt(snap, now);
      return {
        result,
        state: {
          now,
          week: snap.week,
          player: view(p, snap, idx, now, names),
          ...(wasOfflineMs > ECONOMY.onlineGraceMs ? awayReport(p, lastSeen, Math.floor(got.offline + got.online), wasOfflineMs) : {}),
          ...(event ? { event } : {}),
          boost: boost ? { category: boost.category, until: boost.until } : null,
        },
      };
    }
  }
  throw new GameError("busy", "동시에 여러 요청이 들어와 처리하지 못했어요. 다시 시도해 주세요", 409);
}

function awayReport(p: Player, since: number, coins: number, ms: number): { offline?: AwayReport } {
  const events = p.log.filter((l) => l.at > since);
  if (coins <= 0 && !events.length) return {};
  const stolen = events
    .filter((l) => l.kind === "stolen")
    .map((l) => ({ by: l.by, byNickname: l.byNickname, unitName: l.unitName ?? "브랜드", canRevenge: p.revengeTargets.includes(l.by) }));
  const blocked = events.filter((l) => l.kind !== "stolen");
  return { offline: { coins, ms, stolen, defended: blocked.length, reward: blocked.reduce((s, l) => s + (l.reward ?? 0), 0) } };
}

// ───────────── 행동 ─────────────

export const actions = {
  state: (id: string) => withPlayer(id, () => null),
  buy: (id: string, slot: number) =>
    withPlayer(id, (p, { snap, idx, now }) => {
      if (!Number.isInteger(slot)) throw new GameError("bad", "잘못된 요청이에요");
      const u = buy(p, snap, idx, slot, now);
      if (p.tutorialStep < 1) p.tutorialStep = 1;
      return { unitId: u.id, name: u.name };
    }),
  bag: async (id: string, code: string) => {
    const { now, prev } = await loadAnswers();
    const bag = now && resolveBag(code.slice(0, 200), now, prev);
    if (!bag) throw new GameError("bag", "이 보따리를 열 수 없어요. 새로 털어 오세요");
    return withPlayer(id, (p, { snap, now: at }) => {
      // 보따리 주소를 고쳐 보내도 이번 주 순위에 실제로 있는 물건만 인정된다
      const brands = bag.items.flatMap((i) => snap.categories.find((c) => c.key === i.q.cat)?.brands.filter((b) => itemId(b.id) === i.goods.id) ?? []);
      return displayBag(p, snap, [...new Map(brands.map((b) => [b.key, b])).values()], at);
    });
  },
  sell: (id: string, unitId: string) => withPlayer(id, (p, { idx }) => ({ coins: sell(p, idx, unitId) })),
  vault: (id: string, unitId: string, on: boolean) => withPlayer(id, (p) => setVault(p, unitId, on)),
  move: (id: string, unitId: string, slot: number) => withPlayer(id, (p) => moveUnit(p, unitId, slot)),
  rebirth: (id: string) => withPlayer(id, (p, { idx, now }) => rebirth(p, idx, now)),
  rush: (id: string) => withPlayer(id, (p, { snap, now }) => startRush(p, snap.week, now)),
  tutorial: (id: string, step: number) =>
    withPlayer(id, (p) => {
      if (Number.isInteger(step) && step > p.tutorialStep && step <= 99) p.tutorialStep = step;
    }),
  nickname: (id: string, name: string) =>
    withPlayer(id, async (p, { snap }) => {
      const brandNames = snap.categories.flatMap((c) => c.brands.slice(0, 30).map((b) => b.name));
      const err = checkNickname(name, brandNames);
      if (err) throw new GameError("nickname", err);
      const other = await getStore().getPlayerByNickname(name.trim());
      if (other && other.id !== p.id) throw new GameError("nickname_taken", "이미 누가 쓰고 있는 닉네임이에요");
      p.nickname = name.trim();
    }),
  defense: (id: string, body: { action: "buy" | "remove" | "move"; type?: DefenseType; index?: number; x?: number; y?: number }) =>
    withPlayer(id, (p) => {
      const list = [...p.defenses];
      if (body.action === "buy") {
        if (!body.type || !(body.type in DEFENSE)) throw new GameError("bad", "알 수 없는 방어물이에요");
        const price = DEFENSE[body.type].price;
        if (p.coins < price) throw new GameError("coins", "코인이 모자라요");
        list.push({ type: body.type, x: Number(body.x), y: Number(body.y) });
        const err = validateDefenses(list, defenseSlotCount(p));
        if (err) throw new GameError("defense", err);
        p.coins -= price;
      } else {
        const i = Number(body.index);
        if (!list[i]) throw new GameError("bad", "그 방어물이 없어요");
        if (body.action === "remove") {
          p.coins += Math.floor(DEFENSE[list[i].type].price * 0.5);
          list.splice(i, 1);
        } else {
          list[i] = { ...list[i], x: Number(body.x), y: Number(body.y) };
          const err = validateDefenses(list, defenseSlotCount(p));
          if (err) throw new GameError("defense", err);
        }
      }
      p.defenses = list;
    }),
};

// ───────────── 털이 ─────────────

export interface RaidTargetsResponse {
  ai: { aiId: string; label: string; modelName: string; difficulty: number; color: string; top: { name: string; rarity: Rarity }[]; tutorial: boolean }[];
  players: { id: string; nickname: string; netWorth: number; topUnits: PlayerSummary["topUnits"]; shielded: boolean; capped: boolean; reason: "match" | "rich" | "revenge" }[];
}

export async function raidTargets(id: string): Promise<RaidTargetsResponse> {
  const { snap, idx } = await requireSnapshot();
  const store = getStore();
  const me = await store.getPlayer(id);
  if (!me) throw new GameError("no_player", "플레이어 정보를 찾을 수 없어요", 401);
  const now = Date.now();
  const myWorth = netWorth(me, idx);
  const all = (await store.listSummaries()).filter((s) => s.id !== id && s.topUnits.length > 0);
  const tutorial = me.totalRaidWins === 0;
  const pick = new Map<string, RaidTargetsResponse["players"][number]>();
  const add = (s: PlayerSummary, reason: "match" | "rich" | "revenge") => {
    if (!pick.has(s.id))
      pick.set(s.id, { id: s.id, nickname: s.nickname, netWorth: s.netWorth, topUnits: s.topUnits, shielded: s.shieldUntil > now, capped: lossesToday({ lossDay: s.lossDay ?? "", lossCount: s.lossCount ?? 0 }, now) >= RAID.maxLossesPerDay, reason });
  };
  for (const rid of me.revengeTargets) {
    const s = all.find((x) => x.id === rid);
    if (s) add(s, "revenge");
  }
  all
    .filter((s) => Math.abs(s.netWorth - myWorth) <= Math.max(500, myWorth * RAID.matchRange))
    .sort(() => Math.random() - 0.5)
    .slice(0, 5)
    .forEach((s) => add(s, "match"));
  [...all].sort((a, b) => b.netWorth - a.netWorth).slice(0, 5).forEach((s) => add(s, "rich"));
  return {
    ai: snap.vaults.map((v) => ({
      aiId: v.aiId,
      label: v.label,
      modelName: v.modelName,
      difficulty: v.difficulty,
      color: v.color,
      top: (tutorial && v.aiId === "chatgpt" ? v.brandKeys.filter((k) => ["common", "rare"].includes(idx.get(k)?.rarity ?? "")) : v.brandKeys)
        .slice(0, 3)
        .map((k) => ({ name: idx.get(k)?.name ?? "?", rarity: idx.get(k)?.rarity ?? "common" })),
      tutorial: tutorial && v.aiId === "chatgpt",
    })),
    players: [...pick.values()].slice(0, 12),
  };
}

const today = kstDay;

export interface RaidStartResponse {
  raid: Pick<RaidRecord, "id" | "targetType" | "targetNickname" | "layout" | "units" | "startedAt">;
  state: StateResponse;
}

export async function startRaid(id: string, target: string): Promise<RaidStartResponse> {
  const store = getStore();
  const [kind, targetId] = target.split(":");
  let raid: RaidRecord | null = null;
  const { state } = await withPlayer(id, async (p, { snap, idx, now }) => {
    if (kind !== "self" && freeSlot(p) === null) throw new GameError("full", "기지 칸이 가득 차서 훔쳐 와도 둘 곳이 없어요");
    const raidId = newId(now);
    const seed = `${raidId}`;
    if (kind === "ai") {
      const v = snap.vaults.find((x) => x.aiId === targetId);
      if (!v) throw new GameError("bad", "그런 AI 창고는 없어요");
      const tutorial = p.totalRaidWins === 0 && v.aiId === "chatgpt";
      if (!tutorial) {
        if (p.tickets < 1) throw new GameError("tickets", "털이 티켓이 없어요. 20분마다 1장씩 충전돼요");
        p.tickets -= 1;
        if (p.tickets === RAID.maxTickets - 1) p.ticketsAt = now;
      }
      const ai = AI_SERVICES.find((a) => a.id === v.aiId)!;
      // 튜토리얼 털이는 성공 보장이지만 경제가 깨지지 않게 일반·레어만 놓는다
      const keys = tutorial ? v.brandKeys.filter((k) => ["common", "rare"].includes(idx.get(k)?.rarity ?? "")).slice(0, 3) : v.brandKeys;
      const tutorialKeys = keys.length ? keys : v.brandKeys.slice(-2);
      const units: RaidTargetUnit[] = tutorialKeys.flatMap((k, i) => {
        const b = idx.get(k);
        if (!b) return [];
        return [{ unitId: k, brandKey: k, name: b.name, category: b.category, rarity: b.rarity, cosmetic: "none", pedestal: tutorial ? i + 1 : i, mentions: b.mentions?.[ai.id], trials: b.trials ? Math.round(b.trials / 6) : undefined }];
      });
      raid = {
        id: raidId, attacker: p.id, targetType: "ai", targetId: v.aiId, targetNickname: `${v.label} 창고`, revenge: false,
        startedAt: now, layout: aiVaultLayout(tutorial ? 0 : v.difficulty, seed), units, status: "active",
      };
    } else if (kind === "player") {
      if (targetId === p.id) throw new GameError("bad", "내 기지는 '방어 시험'에서 달려 볼 수 있어요");
      const victim = await store.getPlayer(targetId);
      if (!victim) throw new GameError("bad", "그 기지를 찾을 수 없어요");
      normalizePlayer(victim);
      if (lossesToday(victim, now) >= RAID.maxLossesPerDay) throw new GameError("loss_cap", `오늘 ${RAID.maxLossesPerDay}번 털린 기지라 쉬는 중이에요. 내일 다시 털 수 있어요`);
      const revenge = p.revengeTargets.includes(victim.id);
      if (!revenge && victim.shieldUntil > now) throw new GameError("shield", "방금 털려서 보호막이 켜져 있어요");
      if (victim.createdAt + RAID.newbieShieldMs > now) throw new GameError("newbie", "막 시작한 플레이어는 30분 동안 보호받아요");
      const dayKey = `${today(now)}:${victim.id}`;
      if ((p.dailyTargets[dayKey] ?? 0) >= RAID.maxPerTargetPerDay) throw new GameError("daily", "같은 상대는 하루 3번까지만 털 수 있어요");
      const stealable = victim.units.filter((u) => !u.vault).sort((a, b) => unitPrice(b, idx) - unitPrice(a, idx)).slice(0, 8);
      if (!stealable.length) throw new GameError("empty", "훔칠 브랜드가 없는 기지예요(전부 금고에 있어요)");
      if (revenge) p.revengeTargets = p.revengeTargets.filter((x) => x !== victim.id);
      else {
        if (p.tickets < 1) throw new GameError("tickets", "털이 티켓이 없어요. 20분마다 1장씩 충전돼요");
        p.tickets -= 1;
        if (p.tickets === RAID.maxTickets - 1) p.ticketsAt = now;
      }
      p.dailyTargets = Object.fromEntries(Object.entries(p.dailyTargets).filter(([k]) => k.startsWith(today(now))));
      p.dailyTargets[dayKey] = (p.dailyTargets[dayKey] ?? 0) + 1;
      raid = {
        id: raidId, attacker: p.id, targetType: "player", targetId: victim.id, targetNickname: victim.nickname, revenge,
        startedAt: now, layout: playerBaseLayout(victim.defenses, seed), status: "active",
        units: stealable.map((u, i) => ({ unitId: u.id, brandKey: u.brandKey, name: u.name, category: u.category, rarity: unitStats(u, idx).rarity, cosmetic: u.cosmetic, pedestal: i })),
      };
    } else if (kind === "self") {
      raid = {
        id: raidId, attacker: p.id, targetType: "self", targetId: p.id, targetNickname: "내 기지(시험 주행)", revenge: false,
        startedAt: now, layout: playerBaseLayout(p.defenses, seed), status: "active",
        units: p.units.slice(0, 8).map((u, i) => ({ unitId: u.id, brandKey: u.brandKey, name: u.name, category: u.category, rarity: unitStats(u, idx).rarity, cosmetic: u.cosmetic, pedestal: i })),
      };
    } else throw new GameError("bad", "잘못된 털이 대상이에요");
  });
  if (!raid) throw new GameError("bad", "털이를 시작하지 못했어요");
  await store.saveRaid(raid);
  const r = raid as RaidRecord;
  return { raid: { id: r.id, targetType: r.targetType, targetNickname: r.targetNickname, layout: r.layout, units: r.units, startedAt: r.startedAt }, state };
}

export interface RaidEndResponse {
  result: "won" | "lost" | "practice";
  message: string;
  brand?: { name: string; rarity: Rarity; brandKey: string };
  state: StateResponse;
}

export async function endRaid(id: string, body: { raidId: string; pedestal: number | null; outcome: "escaped" | "caught" | "timeout" }): Promise<RaidEndResponse> {
  const store = getStore();
  const raid = await store.getRaid(String(body.raidId));
  if (!raid || raid.attacker !== id) throw new GameError("bad", "털이 기록을 찾을 수 없어요");
  if (raid.status !== "active") throw new GameError("done", "이미 끝난 털이예요");
  const now = Date.now();
  const elapsed = now - raid.startedAt;
  const target = body.pedestal === null ? undefined : raid.units.find((u) => u.pedestal === body.pedestal);
  let won = body.outcome === "escaped" && !!target;
  let reason = "";
  if (won && target) {
    if (elapsed < minRunMs(target.pedestal, target.rarity, raid.layout.lockMs)) {
      won = false;
      reason = "너무 빨라요(서버 검증 실패)";
    } else if (elapsed > raid.layout.timeLimitMs + 8000) {
      won = false;
      reason = "제한 시간이 지났어요";
    }
  }
  raid.status = won ? "won" : "lost";
  raid.endedAt = now;
  if (!(await store.finishRaid(raid))) throw new GameError("done", "이미 끝난 털이예요");

  const { snap, idx } = await requireSnapshot();
  if (raid.targetType === "self") {
    const { state } = await withPlayer(id, () => null);
    return { result: "practice", message: won ? "시험 주행 성공! 방어를 더 단단하게 해 볼까요?" : "시험 주행 실패: 방어가 잘 작동해요", state };
  }

  // 플레이어 기지: 피해자 쪽 먼저 처리(브랜드가 아직 있는지 확인하고 빼 온다)
  let stolen: Unit | null = null;
  if (raid.targetType === "player") {
    const attacker = await store.getPlayer(id);
    for (let i = 0; i < 5; i++) {
      const victim = await store.getPlayer(raid.targetId);
      if (!victim) break;
      normalizePlayer(victim);
      const v = victim.version;
      const seen = victim.lastSeenAt;
      collect(victim, idx, snap, now); // 브랜드가 빠지기 전까지 수입을 먼저 정산
      victim.lastSeenAt = seen; // 피해자의 접속 상태는 바꾸지 않음
      if (won && target) {
        const u = victim.units.find((x) => x.id === target.unitId && !x.vault);
        if (!u) {
          won = false;
          reason = "그 사이 주인이 옮겼어요";
        } else if (lossesToday(victim, now) >= RAID.maxLossesPerDay) {
          won = false;
          reason = "그 사이 다른 도둑이 다녀가서 오늘은 쉬는 기지가 됐어요";
        } else {
          victim.units = victim.units.filter((x) => x.id !== u.id);
          stolen = u;
          victim.lossCount = lossesToday(victim, now) + 1;
          victim.lossDay = today(now);
          victim.shieldUntil = now + RAID.shieldMs;
          if (!victim.revengeTargets.includes(id)) victim.revengeTargets = [...victim.revengeTargets, id].slice(-5);
          victim.log = [...victim.log, { at: now, kind: "stolen" as const, by: id, byNickname: attacker?.nickname ?? "누군가", unitName: u.name }].slice(-50);
        }
      }
      if (!stolen) {
        // 막아 낸 주인에게 1분치 수입을 보상(방어물을 놓을 이유)
        const alarm = victim.defenses.some((d) => d.type === "alarm");
        const reward = Math.max(RAID.defendRewardMin, Math.round(incomeRate(victim, idx) * RAID.defendRewardSec));
        victim.coins += reward;
        victim.log = [...victim.log, { at: now, kind: alarm ? ("alarm" as const) : ("defended" as const), by: id, byNickname: attacker?.nickname ?? "누군가", reward }].slice(-50);
      }
      if (await store.savePlayer(victim, summarize(victim, idx), v)) break;
      stolen = null;
    }
  }

  let brand: BrandSnap | undefined;
  const { state } = await withPlayer(id, (p, ctx) => {
    if (!won || !target) return;
    const slot = freeSlot(p);
    if (slot === null) {
      // 칸이 없으면 훔친 브랜드는 코인으로 바꿔 준다
      p.coins += Math.floor((stolen ? unitPrice(stolen, ctx.idx) : (ctx.idx.get(target.brandKey)?.price ?? 0)) * ECONOMY.sellRate);
      return;
    }
    brand = ctx.idx.get(target.brandKey);
    if (stolen) {
      p.units.push({ ...stolen, slot, vault: false, acquiredAt: ctx.now, via: "raid", from: raid.targetNickname });
    } else if (brand) {
      p.units.push(makeUnit(brand, slot, "none", "raid", ctx.now, ctx.snap.week, raid.targetNickname));
    }
    addToCollection(p, ctx.snap, target.brandKey);
    p.weeklyRaidWins += 1;
    p.totalRaidWins += 1;
    if (p.tutorialStep < 3) p.tutorialStep = 3;
  });

  if (!won || !target) {
    return { result: "lost", message: reason || (body.outcome === "timeout" ? "시간이 다 됐어요. 브랜드는 제자리에 있어요" : "들켰어요! 브랜드는 제자리에 있어요"), state };
  }
  const rarity = brand?.rarity ?? target.rarity;
  const message =
    raid.targetType === "ai" && target.mentions !== undefined && target.trials
      ? `${raid.targetNickname.replace(" 창고", "")}가 ${target.trials}번 중 ${target.mentions}번 추천한 '${target.name}'을(를) 훔쳤다!`
      : `${raid.targetNickname}의 '${target.name}'을(를) 훔쳤다!`;
  return { result: "won", message, brand: { name: target.name, rarity, brandKey: target.brandKey }, state };
}

// ───────────── 리더보드·공개 기지 ─────────────

interface BoardRow {
  id: string;
  nickname: string;
  value: number;
  rebirths: number;
  /** AI 경쟁자(게임이 정한 목표 점수)일 때만 */
  ai?: { color: string; difficulty: number };
}

export async function leaderboard() {
  const { snap } = await requireSnapshot();
  const all = await getStore().listSummaries();
  const thisWeek = all.filter((s) => s.week === snap.week);
  const ai = rivals(snap);
  // 사람 20위까지 고른 뒤 AI 경쟁자를 끼워 넣는다(경쟁자 때문에 사람이 목록에서 밀려나지 않게)
  const top = (arr: PlayerSummary[], key: (s: PlayerSummary) => number, goal: "netWorth" | "raids" | "collection"): BoardRow[] => {
    const people: BoardRow[] = [...arr].sort((a, b) => key(b) - key(a)).slice(0, 20).filter((s) => key(s) > 0).map((s) => ({ id: s.id, nickname: s.nickname, value: key(s), rebirths: s.rebirths }));
    const bots: BoardRow[] = ai.map((r) => ({ id: r.id, nickname: r.name, value: r[goal], rebirths: 0, ai: { color: r.color, difficulty: r.difficulty } }));
    // 동점이면 사람이 위
    return [...people, ...bots].sort((a, b) => b.value - a.value || Number(!!a.ai) - Number(!!b.ai));
  };
  const totalBrands = snap.categories.reduce((n, c) => n + c.brands.length, 0);
  return {
    week: snap.week,
    weekLabel: snap.weekLabel,
    netWorth: top(thisWeek, (s) => s.netWorth, "netWorth"),
    raids: top(thisWeek, (s) => s.weeklyRaidWins, "raids"),
    collection: top(all, (s) => s.collectionCount, "collection"),
    totalBrands,
  };
}

export async function publicBase(nickname: string) {
  const { snap, idx } = await requireSnapshot();
  const p = await getStore().getPlayerByNickname(nickname);
  if (!p) return null;
  normalizePlayer(p);
  const units = [...p.units].sort((a, b) => unitPrice(b, idx) - unitPrice(a, idx));
  return {
    nickname: p.nickname,
    netWorth: netWorth(p, idx),
    rebirths: p.rebirths,
    unitCount: p.units.length,
    slotCount: slotCount(p),
    /** 비싼 등급부터 */
    rarities: p.units.map((u) => unitStats(u, idx).rarity).sort((a, b) => RARITY[a].minRank - RARITY[b].minRank),
    weekSet: { got: p.weekSetWeek === snap.week ? p.weekSet.length : WEEK_SET.gift, total: weeklySet(snap).length },
    weeklyRaidWins: p.week === snap.week ? p.weeklyRaidWins : 0,
    leader: weeklyLeaders(snap)[0] ?? null,
    defenseCount: p.defenses.length,
    shielded: p.shieldUntil > Date.now(),
    top: units.slice(0, 3).map((u) => {
      const s = unitStats(u, idx);
      return { name: u.name, category: u.category, rarity: s.rarity, rarityLabel: RARITY[s.rarity].label, cosmetic: u.cosmetic, traits: s.traits };
    }),
    weekLabel: snap.weekLabel,
    id: p.id,
  };
}
