// GenRank 데이터 → 게임 규칙 (기획안 5장 매핑표). 전부 순수 함수.
import { ECONOMY, RARITY, TRAIT, type Rarity, type Trait } from "../economy/constants.ts";
import { AI_SERVICES, CITATION_TYPE_LABEL, aiIdForModel, type CategoryConfig } from "./config.ts";
import type {
  CitationsResponse,
  HistoryResponse,
  MatrixResponse,
  MatrixRow,
  RankingItem,
} from "./types.ts";
import type { BrandSnap, CategorySnap, CitationSnap, VaultSnap } from "./snapshot.ts";

/** 등급 = 이번 주 순위. 1위 신화, 2~3 전설, 4~10 에픽, 11~30 레어, 31~ 일반 */
export function rarityFromRank(rank: number): Rarity {
  if (rank <= 1) return "mythic";
  if (rank <= 3) return "legendary";
  if (rank <= 10) return "epic";
  if (rank <= 30) return "rare";
  return "common";
}

/** AI id → 언급 수. matrix 에 없으면 null */
export function mentionsByAi(row: MatrixRow | undefined): Record<string, number> | null {
  if (!row) return null;
  const out: Record<string, number> = {};
  for (const a of AI_SERVICES) out[a.id] = 0;
  for (const c of row.cells) {
    const id = aiIdForModel(c.model_id);
    if (id) out[id] += c.mentions;
  }
  return out;
}

/**
 * 급상승 기준: 3계단 이상, 그리고 지난주 순위의 25% 이상.
 * 기획안은 "3계단 이상"이었지만 실제 2026-52주 데이터에서 하위권 순위가 크게 흔들려
 * 1,539개 중 639개(41%)가 급상승이 되어, 순위가 낮을수록 더 많이 움직여야 붙게 보정했다.
 */
export const risingThreshold = (prev: number) => Math.max(3, Math.ceil(prev * 0.25));
/** 하락 기준: 5계단 이상, 그리고 지난주 순위의 40% 이상 */
export const fallingThreshold = (prev: number) => Math.max(5, Math.ceil(prev * 0.4));

/**
 * 만장일치 기준: AI 6곳 모두가 각자 질문의 10% 이상에서 추천.
 * 기획안은 "6곳 모두 언급"이었지만 실제 데이터에서 전설의 81%·신화의 88%가 해당돼 특별하지 않았고,
 * 시뮬레이션에서 100만 코인 도달이 목표(35분)보다 크게 빨랐다.
 */
export const UNANIMOUS_MIN_SHARE = 0.1;

/** 순위 변화(previous_rank)와 AI별 차이(matrix)로 특성을 정한다. trials 는 6곳 합계 질문 수 */
export function traitsFor(
  item: Pick<RankingItem, "rank" | "previous_rank">,
  mentions: Record<string, number> | null,
  trials: number | null = null,
): Trait[] {
  const traits: Trait[] = [];
  if (item.previous_rank === null) traits.push("new");
  else if (item.previous_rank - item.rank >= risingThreshold(item.previous_rank)) traits.push("rising");
  else if (item.rank - item.previous_rank >= fallingThreshold(item.previous_rank)) traits.push("falling");

  if (mentions) {
    const mentioned = Object.values(mentions).filter((n) => n > 0).length;
    const perAi = trials ? trials / AI_SERVICES.length : 0;
    const minNeeded = perAi ? Math.max(1, Math.ceil(perAi * UNANIMOUS_MIN_SHARE)) : 1;
    const strong = AI_SERVICES.every((a) => (mentions[a.id] ?? 0) >= minNeeded);
    if (mentioned === AI_SERVICES.length && strong) traits.push("unanimous");
    else if (mentioned === 1) traits.push("solo");
  }
  return traits;
}

export function traitMultiplier(traits: Trait[]): number {
  return traits.reduce((m, t) => m * TRAIT[t].mult, 1);
}

/** 기본 수입 = 등급 기본 수입 × (0.8 + 0.4 × 같은 등급 안에서 점수 정규화) × 특성 배수 */
export function incomeFor(rarity: Rarity, normScore: number, traits: Trait[]): number {
  const base = RARITY[rarity].baseIncome * (0.8 + 0.4 * clamp01(normScore));
  return round2(base * traitMultiplier(traits));
}

/**
 * 가격: 특성이 붙으면 max(×1.5, 특성 배수×0.8).
 * 기획안은 ×1.5였지만 실제 데이터에선 상위권 대부분이 만장일치(×3)라 회수 시간이 절반이 되어
 * 시뮬레이션에서 100만 코인 도달이 20분으로 너무 빨랐다 → 특성 배수에 비례하게 보정.
 */
export function priceFor(rarity: Rarity, traits: Trait[]): number {
  const special = traits.some((t) => t !== "falling");
  if (!special) return RARITY[rarity].price;
  return Math.round(RARITY[rarity].price * Math.max(ECONOMY.specialPriceMult, traitMultiplier(traits)));
}

/** 같은 등급 안에서 점수를 0~1로 정규화 */
export function normalizeWithinRarity(items: RankingItem[]): Map<string, number> {
  const byRarity = new Map<Rarity, RankingItem[]>();
  for (const it of items) {
    const r = rarityFromRank(it.rank);
    byRarity.set(r, [...(byRarity.get(r) ?? []), it]);
  }
  const out = new Map<string, number>();
  for (const group of byRarity.values()) {
    const scores = group.map((g) => g.score);
    const min = Math.min(...scores);
    const max = Math.max(...scores);
    for (const g of group) out.set(g.id, max === min ? 0.5 : (g.score - min) / (max - min));
  }
  return out;
}

export function historyRanks(history: HistoryResponse | null, brandId: string): (number | null)[] {
  if (!history) return [];
  const weeks = history.weeks.map((w) => w.week_start);
  const byWeek = new Map(history.points.filter((p) => p.entity_id === brandId).map((p) => [p.week_start, p.rank]));
  return weeks.map((w) => byWeek.get(w) ?? null);
}

export function topCitation(c: CitationsResponse | null): { domain: CitationSnap | null; type: CategorySnap["topCitationType"] } {
  if (!c) return { domain: null, type: null };
  const d = [...c.domains].sort((a, b) => b.responses - a.responses)[0];
  const typeTotals = c.types
    .filter((t) => t.type !== "other")
    .map((t) => ({ type: t.type, responses: t.by_model.reduce((s, m) => s + m.responses, 0) }))
    .sort((a, b) => b.responses - a.responses);
  const t = typeTotals[0];
  return {
    domain: d ? { domain: d.domain, type: d.type, typeLabel: CITATION_TYPE_LABEL[d.type] ?? d.type, responses: d.responses } : null,
    type: t && t.responses > 0 ? { type: t.type, typeLabel: CITATION_TYPE_LABEL[t.type] ?? t.type, responses: t.responses } : null,
  };
}

export interface CategoryInput {
  config: CategoryConfig;
  rankings: RankingItem[];
  total: number;
  matrix: MatrixResponse | null;
  citations: CitationsResponse | null;
  history: HistoryResponse | null;
}

export function buildCategory(input: CategoryInput): CategorySnap {
  const { config, rankings, matrix, citations, history } = input;
  const rows = new Map((matrix?.rows ?? []).map((r) => [r.id, r]));
  const norm = normalizeWithinRarity(rankings);
  const brands: BrandSnap[] = rankings.map((it) => {
    const mentions = mentionsByAi(rows.get(it.id));
    const rarity = rarityFromRank(it.rank);
    const traits = traitsFor(it, mentions, rows.get(it.id)?.total.trials ?? null);
    return {
      key: `${config.key}:${it.id}`,
      id: it.id,
      slug: it.slug,
      name: it.name,
      category: config.key,
      rank: it.rank,
      previousRank: it.previous_rank,
      score: it.score,
      rarity,
      traits,
      income: incomeFor(rarity, norm.get(it.id) ?? 0.5, traits),
      price: priceFor(rarity, traits),
      mentions,
      trials: rows.get(it.id)?.total.trials ?? null,
      history: historyRanks(history, it.id),
    };
  });
  const cite = topCitation(citations);
  return {
    key: config.key,
    label: config.label,
    icon: config.icon,
    color: config.color,
    total: input.total,
    brands,
    topCitation: cite.domain,
    topCitationType: cite.type,
  };
}

/**
 * AI 창고 6곳: 각 AI가 "다른 AI보다 유독 많이" 언급한 브랜드 8개(카테고리당 최대 2개).
 * 단순 언급 수로 고르면 6곳이 거의 같은 브랜드가 되어 AI별 차이가 안 보여서, 다른 AI 평균 대비 비율을 곱했다.
 * 0번 자리는 "카테고리 1위(신화) 중 그 AI 점수가 가장 높은 것" → 환생 조건인 신화를 털이로 얻는 길.
 */
export function aiAffinity(b: BrandSnap, aiId: string): number {
  if (!b.mentions) return 0;
  const mine = b.mentions[aiId] ?? 0;
  const others = Object.entries(b.mentions).filter(([k]) => k !== aiId).map(([, v]) => v);
  const avg = others.reduce((a, v) => a + v, 0) / Math.max(1, others.length);
  return mine * (mine / (avg + 1));
}

export function buildVaults(categories: CategorySnap[], modelNames: Record<string, string>, size = 8): VaultSnap[] {
  const all = categories.flatMap((c) => c.brands).filter((b) => b.mentions);
  const usedMythics = new Set<string>();
  // 난이도 높은 AI부터 신화를 고르면 쉬운 창고(ChatGPT)와 겹치는 일이 줄어든다
  const order = [...AI_SERVICES].sort((a, b) => a.difficulty - b.difficulty);
  const vaults = order.map((ai) => {
    const ranked = all.filter((b) => (b.mentions?.[ai.id] ?? 0) > 0).sort((a, b) => aiAffinity(b, ai.id) - aiAffinity(a, ai.id) || a.rank - b.rank);
    const mythics = ranked.filter((b) => b.rarity === "mythic");
    const mythic =
      mythics.find((b) => !usedMythics.has(b.key)) ?? mythics[0] ?? all.filter((b) => b.rarity === "mythic").sort((a, b) => b.score - a.score)[0];
    if (mythic) usedMythics.add(mythic.key);
    const perCat = new Map<string, number>();
    if (mythic) perCat.set(mythic.category, 1);
    const rest: BrandSnap[] = [];
    for (const b of ranked) {
      if (rest.length >= size - (mythic ? 1 : 0)) break;
      if (b.key === mythic?.key || (perCat.get(b.category) ?? 0) >= 2) continue;
      perCat.set(b.category, (perCat.get(b.category) ?? 0) + 1);
      rest.push(b);
    }
    return {
      aiId: ai.id,
      label: ai.label,
      modelName: modelNames[ai.id] ?? ai.label,
      difficulty: ai.difficulty,
      color: ai.color,
      brandKeys: [...(mythic ? [mythic.key] : []), ...rest.map((b) => b.key)],
    };
  });
  return AI_SERVICES.map((ai) => vaults.find((v) => v.aiId === ai.id)!);
}

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}
function round2(n: number) {
  return Math.round(n * 100) / 100;
}

/** 매핑 규칙을 바꿨을 때 API 를 다시 부르지 않고 저장된 스냅숏의 원자료(순위·점수·언급 수)로 다시 계산한다 */
export function remapSnapshot<T extends { categories: CategorySnap[]; vaults: VaultSnap[] }>(snap: T): T {
  const categories = snap.categories.map((c) => {
    const items = c.brands.map((b) => ({ id: b.id, slug: b.slug, name: b.name, rank: b.rank, score: b.score, previous_rank: b.previousRank }));
    const norm = normalizeWithinRarity(items);
    return {
      ...c,
      brands: c.brands.map((b) => {
        const rarity = rarityFromRank(b.rank);
        const traits = traitsFor({ rank: b.rank, previous_rank: b.previousRank }, b.mentions, b.trials);
        return { ...b, rarity, traits, income: incomeFor(rarity, norm.get(b.id) ?? 0.5, traits), price: priceFor(rarity, traits) };
      }),
    };
  });
  const names = Object.fromEntries(snap.vaults.map((v) => [v.aiId, v.modelName]));
  return { ...snap, categories, vaults: buildVaults(categories, names) };
}
