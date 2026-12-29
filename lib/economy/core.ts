// 경제 규칙 순수 함수. 서버 API(서버 권위)와 화면(예측 표시)이 같이 쓴다.
import type { BrandSnap, Snapshot } from "../genrank/snapshot.ts";
import { COSMETIC, BAG, CONVEYOR, ECONOMY, RAID, RARITY, REBIRTH, RARITIES, RUSH, BASE_GRID, WEEK_SET, type Cosmetic, type Rarity, type Trait } from "./constants.ts";
import { seeded } from "./random.ts";
import type { Player, Unit } from "./types.ts";

export class GameError extends Error {
  readonly code: string;
  readonly status: number;
  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export type BrandIndex = Map<string, BrandSnap>;

// ───────────── 기지 ─────────────

export const slotCount = (p: Pick<Player, "rebirths">) => Math.min(ECONOMY.maxSlots, ECONOMY.baseSlots + ECONOMY.slotsPerRebirth * p.rebirths);
export const defenseSlotCount = (p: Pick<Player, "rebirths">) => BASE_GRID.defenseSlots + p.rebirths;
export const incomeMultiplier = (p: Pick<Player, "rebirths">) => 1 + p.rebirths;

export function freeSlot(p: Player): number | null {
  const used = new Set(p.units.map((u) => u.slot));
  for (let i = 0; i < slotCount(p); i++) if (!used.has(i)) return i;
  return null;
}

// ───────────── 브랜드 스탯 ─────────────

export interface UnitStats {
  rarity: Rarity;
  traits: Trait[];
  baseIncome: number;
  price: number;
  inSnapshot: boolean;
  brand?: BrandSnap;
}

/** 이번 주 스냅숏 기준 스탯. 100위 밖으로 빠졌으면 일반 등급 최저 수입으로 본다. */
export function unitStats(u: Pick<Unit, "brandKey">, idx: BrandIndex): UnitStats {
  const b = idx.get(u.brandKey);
  if (!b) return { rarity: "common", traits: [], baseIncome: RARITY.common.baseIncome * 0.8, price: RARITY.common.price, inSnapshot: false };
  return { rarity: b.rarity, traits: b.traits, baseIncome: b.income, price: b.price, inSnapshot: true, brand: b };
}

export const tierMult = (tier: number) => (tier > 0 ? ECONOMY.collectionTiers[tier - 1].mult : 1);

export function unitIncome(u: Unit, p: Player, idx: BrandIndex, boostCategory: string | null = null): number {
  const s = unitStats(u, idx);
  let r = s.baseIncome * COSMETIC[u.cosmetic].mult * incomeMultiplier(p);
  r *= tierMult(p.categoryTiers[u.category] ?? 0);
  if (boostCategory && u.category === boostCategory) r *= 1.2;
  if (p.weekSetDone) r *= WEEK_SET.mult;
  return r;
}

export function incomeRate(p: Player, idx: BrandIndex, boostCategory: string | null = null): number {
  return p.units.reduce((s, u) => s + unitIncome(u, p, idx, boostCategory), 0);
}

export function unitPrice(u: Pick<Unit, "brandKey" | "cosmetic">, idx: BrandIndex): number {
  const s = unitStats(u, idx);
  return Math.round(s.price * (u.cosmetic === "none" ? 1 : ECONOMY.specialPriceMult));
}

export function netWorth(p: Player, idx: BrandIndex): number {
  return Math.floor(p.coins + p.units.reduce((s, u) => s + unitPrice(u, idx), 0));
}

// ───────────── 주간 도감 세트 ─────────────

const setCache = new WeakMap<Snapshot, BrandSnap[]>();

/**
 * 이번 주 세트 브랜드 12개(일반 → 전설 순). 주 이름을 시드로 쓰므로 서버와 화면이 같은 세트를 얻는다.
 * 카테고리는 되도록 겹치지 않게 고른다.
 */
export function weeklySetBrands(s: Snapshot): BrandSnap[] {
  const hit = setCache.get(s);
  if (hit) return hit;
  const rand = seeded(s.week, "weekset");
  const cats = s.categories.filter((c) => c.brands.length);
  for (let i = cats.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cats[i], cats[j]] = [cats[j], cats[i]];
  }
  const used = new Set<string>();
  const picked: BrandSnap[] = [];
  const fits = (b: BrandSnap, r: Rarity) => b.rarity === r && (r !== "common" || b.rank <= WEEK_SET.commonMaxRank) && !picked.includes(b);
  for (const r of WEEK_SET.mix) {
    const fresh = cats.filter((c) => !used.has(c.key) && c.brands.some((b) => fits(b, r)));
    const pool = fresh.length ? fresh : cats.filter((c) => c.brands.some((b) => fits(b, r)));
    if (!pool.length) continue;
    const cat = pool[Math.floor(rand() * pool.length)];
    const choices = cat.brands.filter((b) => fits(b, r));
    picked.push(choices[Math.floor(rand() * choices.length)]);
    used.add(cat.key);
  }
  const order = (r: Rarity) => RARITIES.indexOf(r);
  const out = picked.sort((a, b) => order(a.rarity) - order(b.rarity) || a.rank - b.rank);
  setCache.set(s, out);
  return out;
}

export const weeklySet = (s: Snapshot) => weeklySetBrands(s).map((b) => b.key);

/** 새 주가 되면 세트를 바꾸고 환영 선물 2칸을 찍어 준다 */
export function ensureWeekSet(p: Player, s: Snapshot) {
  if (p.weekSetWeek === s.week) return;
  p.weekSetWeek = s.week;
  p.weekSet = weeklySet(s).slice(0, WEEK_SET.gift);
  p.weekSetDone = false;
}

/** 세트 브랜드를 얻으면 도장. 새로 찍었으면 true */
export function stampWeekSet(p: Player, s: Snapshot, brandKey: string): boolean {
  ensureWeekSet(p, s);
  const set = weeklySet(s);
  if (!set.includes(brandKey) || p.weekSet.includes(brandKey)) return false;
  p.weekSet.push(brandKey);
  if (set.every((k) => p.weekSet.includes(k))) p.weekSetDone = true;
  return true;
}

/** 저장된 옛 플레이어 기록에 새 필드가 없을 때 기본값 */
export function normalizePlayer(p: Player): Player {
  // 예전에는 10개를 다 모은 카테고리만 목록으로 저장했다
  p.categoryTiers ??= Object.fromEntries(((p as { completedCategories?: string[] }).completedCategories ?? []).map((c) => [c, ECONOMY.collectionTiers.length]));
  p.weekSetWeek ??= "";
  p.weekSet ??= [];
  p.weekSetDone ??= false;
  p.lossDay ??= "";
  p.lossCount ??= 0;
  p.rushWeek ??= "";
  p.rushFrom ??= 0;
  p.rushUntil ??= 0;
  p.bagWeek ??= "";
  return p;
}

/** 한국 날짜(YYYY-MM-DD) */
export const kstDay = (t: number) => new Date(t + 9 * 3600_000).toISOString().slice(0, 10);

export function lossesToday(p: Pick<Player, "lossDay" | "lossCount">, now: number): number {
  return p.lossDay === kstDay(now) ? p.lossCount : 0;
}

// ───────────── 주간 발표·급상승 러시 ─────────────

export interface Leader {
  category: string;
  label: string;
  key: string;
  name: string;
  /** 지난주 1위(100위 밖으로 나갔으면 null) */
  previous: string | null;
  changed: boolean;
}

/** 카테고리별 이번 주 1위. 1위가 바뀐 카테고리를 먼저 보여 준다 */
export function weeklyLeaders(s: Pick<Snapshot, "categories">): Leader[] {
  const all = s.categories.flatMap((c) => {
    const lead = c.brands.find((b) => b.rank === 1);
    if (!lead) return [];
    const prev = c.brands.find((b) => b.previousRank === 1);
    return [{ category: c.key, label: c.label, key: lead.key, name: lead.name, previous: prev?.name ?? null, changed: lead.previousRank !== 1 }];
  });
  return [...all.filter((l) => l.changed), ...all.filter((l) => !l.changed)];
}

export const rushAvailable = (p: Pick<Player, "rushWeek" | "tutorialStep">, week: string) => p.rushWeek !== week && p.tutorialStep >= RUSH.minTutorialStep;

/** 그 칸이 내 러시 구간에 나온 칸인지. 서버의 구매 검증과 화면이 같은 식을 쓴다 */
export const rushSlot = (p: Pick<Player, "rushFrom" | "rushUntil">, slot: number) => {
  const t = slot * CONVEYOR.intervalMs;
  return t >= p.rushFrom && t < p.rushUntil;
};

export function startRush(p: Player, week: string, now: number) {
  if (p.tutorialStep < RUSH.minTutorialStep) throw new GameError("rush_locked", "첫 털이에 성공하면 급상승 러시를 시작할 수 있어요");
  if (p.rushWeek === week) throw new GameError("rush_used", "이번 주 급상승 러시는 이미 썼어요. 다음 주에 또 만나요");
  p.rushWeek = week;
  // 이미 벨트 위에 보이는 칸은 바꾸지 않고 다음 칸부터
  p.rushFrom = (slotAt(now) + 1) * CONVEYOR.intervalMs;
  p.rushUntil = p.rushFrom + RUSH.lengthMs;
}

// ───────────── 소문 부스터 (인용 출처) ─────────────
// 30분마다 카테고리 하나가 10분 동안 "소문" 상태가 되어 수입 ×1.2.
// 어떤 카테고리인지는 그 주 스냅숏과 시각으로 정해지고, 카드에는 그 카테고리에서 AI가 가장 많이 인용한 곳을 보여 준다.
export const BOOST = { periodMs: 30 * 60 * 1000, activeMs: 10 * 60 * 1000, mult: 1.2 } as const;

export interface RumorBoost {
  category: string;
  from: number;
  until: number;
}

export function rumorBoostAt(s: Snapshot, t: number): RumorBoost | null {
  const cats = s.categories.filter((c) => c.topCitation);
  if (!cats.length) return null;
  const period = Math.floor(t / BOOST.periodMs);
  const from = period * BOOST.periodMs;
  if (t - from >= BOOST.activeMs) return null;
  const r = seeded(s.week, "rumor", period)();
  return { category: cats[Math.floor(r * cats.length)].key, from, until: from + BOOST.activeMs };
}

export function nextRumorBoost(s: Snapshot, t: number): RumorBoost | null {
  const cur = rumorBoostAt(s, t);
  if (cur) return cur;
  const next = (Math.floor(t / BOOST.periodMs) + 1) * BOOST.periodMs;
  return rumorBoostAt(s, next);
}

// ───────────── 수입 정산 ─────────────

/**
 * last_collected_at 부터 now 까지 수입을 계산한다.
 * - 마지막 접속 확인(lastSeenAt) + 90초까지는 접속 중(100%)
 * - 그 뒤는 오프라인: 50% 효율, 최대 2시간
 * - 소문 부스터 구간은 해당 카테고리 ×1.2
 */
export function pendingIncome(p: Player, idx: BrandIndex, s: Snapshot | null, now: number): { online: number; offline: number } {
  const start = p.lastCollectedAt;
  if (now <= start || !p.units.length) return { online: 0, offline: 0 };
  const onlineUntil = Math.min(now, Math.max(start, p.lastSeenAt + ECONOMY.onlineGraceMs));
  const offlineUntil = Math.min(now, onlineUntil + ECONOMY.offlineMaxMs);

  const integrate = (a: number, b: number) => {
    let sum = 0;
    let t = a;
    while (t < b) {
      const boost = s ? rumorBoostAt(s, t) : null;
      const periodEnd = (Math.floor(t / BOOST.periodMs) + 1) * BOOST.periodMs;
      const segEnd = Math.min(b, boost ? boost.until : periodEnd);
      sum += incomeRate(p, idx, boost?.category ?? null) * ((segEnd - t) / 1000);
      t = segEnd;
    }
    return sum;
  };
  return { online: integrate(start, onlineUntil), offline: integrate(onlineUntil, offlineUntil) * ECONOMY.offlineRate };
}

export function collect(p: Player, idx: BrandIndex, s: Snapshot | null, now: number): { online: number; offline: number } {
  const got = pendingIncome(p, idx, s, now);
  p.coins += got.online + got.offline;
  p.lastCollectedAt = now;
  p.lastSeenAt = now;
  return got;
}

// ───────────── 털이 티켓 ─────────────

export function refreshTickets(p: Player, now: number) {
  if (p.tickets >= RAID.maxTickets) {
    p.ticketsAt = now;
    return;
  }
  const gained = Math.floor((now - p.ticketsAt) / RAID.ticketEveryMs);
  if (gained > 0) {
    p.tickets = Math.min(RAID.maxTickets, p.tickets + gained);
    p.ticketsAt = p.tickets >= RAID.maxTickets ? now : p.ticketsAt + gained * RAID.ticketEveryMs;
  }
}

// ───────────── 컨베이어 ─────────────

export interface ConveyorItem {
  slot: number;
  brandKey: string;
  cosmetic: Cosmetic;
  price: number;
  rarity: Rarity;
  redCarpet: boolean;
}

export const slotAt = (t: number) => Math.floor(t / CONVEYOR.intervalMs);

/** 지금 벨트 위에 있는 칸 번호들(오래된 것 → 새것) */
export function visibleSlots(now: number): number[] {
  const cur = slotAt(now);
  return Array.from({ length: CONVEYOR.visible }, (_, i) => cur - (CONVEYOR.visible - 1) + i);
}

export function mythicBoostActive(slot: number) {
  return slot % CONVEYOR.mythicBoostEverySlots < CONVEYOR.mythicBoostLengthSlots;
}

/** 등급별 실제 등장 확률(합 1). 컨베이어 추첨과 메뉴의 확률 공개가 같은 값을 쓴다 */
export function rarityOdds(mythicBoost: boolean): Record<Rarity, number> {
  const weights = RARITIES.map((k) => RARITY[k].weight * (k === "mythic" && mythicBoost ? CONVEYOR.mythicBoostMult : 1));
  const total = weights.reduce((a, b) => a + b, 0);
  return Object.fromEntries(RARITIES.map((k, i) => [k, weights[i] / total])) as Record<Rarity, number>;
}

export function pickRarity(r: number, slot: number): Rarity {
  const odds = rarityOdds(mythicBoostActive(slot));
  let x = r;
  for (let i = 0; i < RARITIES.length; i++) {
    x -= odds[RARITIES[i]];
    if (x < 0) return RARITIES[i];
  }
  return "common";
}

/** 컨베이어 칸 번호 → 그 칸에 흐르는 브랜드. 같은 입력이면 늘 같은 결과(서버가 구매를 검증할 수 있음). rush 는 내 급상승 러시 구간인지 */
export function conveyorItem(s: Snapshot, slot: number, rush = false): ConveyorItem | null {
  const rand = seeded(s.week, "conveyor", slot);
  const redCarpet = slot % CONVEYOR.redCarpetEverySlots === 0;
  let rarity: Rarity = redCarpet ? "legendary" : pickRarity(rand(), slot);
  const setRoll = rand();
  const cats = s.categories.filter((c) => c.brands.length);
  if (!cats.length) return null;
  // 레드카펫은 이번 주 급상승 브랜드를 먼저
  let pool: BrandSnap[] = [];
  if (redCarpet) {
    pool = cats.flatMap((c) => c.brands.filter((b) => b.traits.includes("rising") && b.rank <= 10));
    if (pool.length) rarity = pool[0].rarity;
  }
  // 러시: 등급은 그대로 두고 그 등급의 급상승 브랜드로 바꿔 준다(없으면 평소대로)
  if (!pool.length && rush && seeded(s.week, "rush", slot)() < RUSH.share) {
    pool = cats.flatMap((c) => c.brands.filter((b) => b.rarity === rarity && b.traits.includes("rising")));
  }
  // 같은 등급 안에서 일정 확률로 이번 주 세트 브랜드(등급 확률은 그대로)
  if (!pool.length && setRoll < WEEK_SET.conveyorShare) pool = weeklySetBrands(s).filter((b) => b.rarity === rarity);
  if (!pool.length) {
    const cat = cats[Math.floor(rand() * cats.length)];
    pool = cat.brands.filter((b) => b.rarity === rarity);
    if (!pool.length) pool = cats.flatMap((c) => c.brands.filter((b) => b.rarity === rarity));
    if (!pool.length) pool = cat.brands;
  }
  const brand = pool[Math.floor(rand() * pool.length)];
  const c = rand();
  const cosmetic: Cosmetic = c < COSMETIC.diamond.chance ? "diamond" : c < COSMETIC.diamond.chance + COSMETIC.gold.chance ? "gold" : "none";
  const price = Math.round(brand.price * (cosmetic === "none" ? 1 : ECONOMY.specialPriceMult));
  return { slot, brandKey: brand.key, cosmetic, price, rarity: brand.rarity, redCarpet };
}

// ───────────── 행동 ─────────────

let idCounter = 0;
export function newId(now: number) {
  idCounter = (idCounter + 1) % 1e6;
  return `${now.toString(36)}${Math.floor(Math.random() * 1e9).toString(36)}${idCounter.toString(36)}`;
}

export function makeUnit(b: BrandSnap, slot: number, cosmetic: Cosmetic, via: Unit["via"], now: number, week: string, from?: string): Unit {
  return {
    id: newId(now),
    brandKey: b.key,
    name: b.name,
    slug: b.slug,
    category: b.category,
    cosmetic,
    slot,
    vault: false,
    acquiredAt: now,
    lastRarity: b.rarity,
    lastWeek: week,
    via,
    ...(from ? { from } : {}),
  };
}

export function addToCollection(p: Player, s: Snapshot, brandKey: string) {
  if (!p.collection.includes(brandKey)) p.collection.push(brandKey);
  stampWeekSet(p, s, brandKey);
  const cat = s.categories.find((c) => brandKey.startsWith(c.key + ":"));
  if (!cat) return;
  const got = cat.brands.filter((b) => b.rank <= ECONOMY.collectionTopN && p.collection.includes(b.key)).length;
  const tier = ECONOMY.collectionTiers.filter((t) => got >= t.need).length;
  if (tier > (p.categoryTiers[cat.key] ?? 0)) p.categoryTiers[cat.key] = tier;
}

export function buy(p: Player, s: Snapshot, idx: BrandIndex, slotNo: number, now: number): Unit {
  const visible = visibleSlots(now);
  // 네트워크 지연을 생각해 벨트에서 막 사라진 칸 1개까지 허용
  if (slotNo < visible[0] - 1 || slotNo > visible[visible.length - 1]) throw new GameError("gone", "벨트에서 이미 지나갔어요");
  if (p.boughtSlots.includes(slotNo)) throw new GameError("bought", "이미 산 브랜드예요");
  const item = conveyorItem(s, slotNo, rushSlot(p, slotNo));
  const brand = item && idx.get(item.brandKey);
  if (!item || !brand) throw new GameError("missing", "브랜드 정보를 찾을 수 없어요");
  const slot = freeSlot(p);
  if (slot === null) throw new GameError("full", "기지 칸이 가득 찼어요. 팔거나 환생해서 칸을 늘리세요");
  // 첫 브랜드 무료는 일반·레어만(전설을 공짜로 받으면 초반 경제가 깨진다)
  const free = !p.freeClaimed && (item.rarity === "common" || item.rarity === "rare");
  if (!free && p.coins < item.price) throw new GameError("coins", "코인이 모자라요");
  if (free) p.freeClaimed = true;
  else p.coins -= item.price;
  p.boughtSlots = [...p.boughtSlots.filter((x) => x >= visible[0] - 2), slotNo];
  const unit = makeUnit(brand, slot, item.cosmetic, free ? "free" : "buy", now, s.week);
  p.units.push(unit);
  addToCollection(p, s, brand.key);
  return unit;
}

export interface BagResult {
  /** 진열한 브랜드 이름. 없으면 코인으로 받는다 */
  placed: string | null;
  /** 도감에 새로 올라간 수 */
  added: number;
  coins: number;
}

/** 모임 털이에서 훔친 물건을 내 가게로. brands 는 서버가 보따리 주소를 풀어 이번 주 순위에서 찾은 것만 넘긴다 */
export function displayBag(p: Player, s: Snapshot, brands: BrandSnap[], now: number): BagResult {
  if (p.bagWeek === s.week) throw new GameError("bag_done", "이번 주 보따리는 이미 진열했어요. 다음 주에 새 보따리를 가져오세요");
  const before = p.collection.length;
  const slot = freeSlot(p);
  const pick = brands.filter((b) => BAG.place.includes(b.rarity)).sort((a, b) => a.rank - b.rank)[0];
  const placed = pick && slot !== null ? pick : null;
  if (placed) p.units.push(makeUnit(placed, slot!, "none", "free", now, s.week, "모임 털이"));
  const coins = placed ? 0 : BAG.giftCoins;
  p.coins += coins;
  for (const b of brands) addToCollection(p, s, b.key);
  p.bagWeek = s.week;
  return { placed: placed?.name ?? null, added: p.collection.length - before, coins };
}

export function sell(p: Player, idx: BrandIndex, unitId: string): number {
  const u = p.units.find((x) => x.id === unitId);
  if (!u) throw new GameError("missing", "그 브랜드가 기지에 없어요");
  const value = Math.floor(unitPrice(u, idx) * ECONOMY.sellRate);
  p.units = p.units.filter((x) => x.id !== unitId);
  p.coins += value;
  return value;
}

export function setVault(p: Player, unitId: string, on: boolean) {
  const u = p.units.find((x) => x.id === unitId);
  if (!u) throw new GameError("missing", "그 브랜드가 기지에 없어요");
  if (on && !u.vault && p.units.filter((x) => x.vault).length >= ECONOMY.vaultSlots) {
    throw new GameError("vault_full", `금고는 ${ECONOMY.vaultSlots}칸까지예요`);
  }
  u.vault = on;
}

export function moveUnit(p: Player, unitId: string, slot: number) {
  const u = p.units.find((x) => x.id === unitId);
  if (!u) throw new GameError("missing", "그 브랜드가 기지에 없어요");
  if (slot < 0 || slot >= slotCount(p)) throw new GameError("slot", "없는 칸이에요");
  const other = p.units.find((x) => x.slot === slot);
  if (other) other.slot = u.slot;
  u.slot = slot;
}

export function rebirthCost(p: Pick<Player, "rebirths">) {
  return REBIRTH.cost(p.rebirths);
}

export function canRebirth(p: Player, idx: BrandIndex): { ok: boolean; needCoins: number; hasMythic: boolean } {
  const needCoins = rebirthCost(p);
  const hasMythic = p.units.some((u) => unitStats(u, idx).rarity === "mythic");
  return { ok: p.coins >= needCoins && hasMythic, needCoins, hasMythic };
}

export function rebirth(p: Player, idx: BrandIndex, now: number) {
  const c = canRebirth(p, idx);
  if (!c.hasMythic) throw new GameError("rebirth_mythic", "신화 등급 브랜드가 1개 있어야 환생할 수 있어요");
  if (!c.ok) throw new GameError("rebirth_coins", `환생하려면 코인 ${c.needCoins.toLocaleString("ko-KR")}개가 필요해요`);
  p.rebirths += 1;
  p.coins = ECONOMY.startCoins;
  // 금고 칸은 유지, 나머지 초기화
  p.units = p.units.filter((u) => u.vault).map((u, i) => ({ ...u, slot: i }));
  p.lastCollectedAt = now;
}
