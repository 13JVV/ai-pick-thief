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

/** 순위 변화(previous_rank)와 AI별 차이(matrix)로 특성을 정한다 */
export function traitsFor(item: Pick<RankingItem, "rank" | "previous_rank">, mentions: Record<string, number> | null): Trait[] {
  const traits: Trait[] = [];
  if (item.previous_rank === null) traits.push("new");
  else if (item.previous_rank - item.rank >= 3) traits.push("rising");
  else if (item.rank - item.previous_rank >= 5) traits.push("falling");

  if (mentions) {
    const mentioned = Object.values(mentions).filter((n) => n > 0).length;
    if (mentioned === AI_SERVICES.length) traits.push("unanimous");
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

export function priceFor(rarity: Rarity, traits: Trait[]): number {
  const special = traits.some((t) => t !== "falling");
  return Math.round(RARITY[rarity].price * (special ? ECONOMY.specialPriceMult : 1));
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
    const traits = traitsFor(it, mentions);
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
 * AI 창고 6곳: 각 AI가 가장 많이 언급한 브랜드 8개.
 * 0번 자리는 "카테고리 1위(신화) 브랜드 중 그 AI가 가장 많이 언급한 것" → 환생 조건인 신화를 털이로 얻는 길.
 */
export function buildVaults(categories: CategorySnap[], modelNames: Record<string, string>, size = 8): VaultSnap[] {
  const all = categories.flatMap((c) => c.brands).filter((b) => b.mentions);
  return AI_SERVICES.map((ai) => {
    const score = (b: BrandSnap) => (b.mentions?.[ai.id] ?? 0) / Math.max(1, (b.trials ?? 6) / 6);
    const sorted = [...all].filter((b) => (b.mentions?.[ai.id] ?? 0) > 0).sort((a, b) => score(b) - score(a) || a.rank - b.rank);
    const mythic = sorted.find((b) => b.rarity === "mythic") ?? all.filter((b) => b.rarity === "mythic").sort((a, b) => b.score - a.score)[0];
    const rest = sorted.filter((b) => b.key !== mythic?.key).slice(0, size - (mythic ? 1 : 0));
    return {
      aiId: ai.id,
      label: ai.label,
      modelName: modelNames[ai.id] ?? ai.label,
      difficulty: ai.difficulty,
      color: ai.color,
      brandKeys: [...(mythic ? [mythic.key] : []), ...rest.map((b) => b.key)],
    };
  });
}

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}
function round2(n: number) {
  return Math.round(n * 100) / 100;
}
