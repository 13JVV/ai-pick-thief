// 게임이 읽는 주별 스냅숏 형태. 동기화(sync.ts)가 API 응답을 이 모양으로 바꿔 저장하고,
// 화면과 서버 경제 로직은 GenRank API 를 직접 부르지 않고 이것만 읽는다.
import type { Rarity, Trait } from "../economy/constants.ts";

export interface BrandSnap {
  /** `${categoryKey}:${genrankId}` (같은 브랜드가 여러 카테고리에 있을 수 있어서) */
  key: string;
  id: string;
  slug: string;
  name: string;
  category: string;
  rank: number;
  previousRank: number | null;
  score: number;
  rarity: Rarity;
  traits: Trait[];
  /** 특성까지 반영한 초당 기본 수입(게임 계산값) */
  income: number;
  price: number;
  /** AI id → 언급 수 (matrix 상위 50위 안에 있을 때만) */
  mentions: Record<string, number> | null;
  trials: number | null;
  /** 오래된 주 → 이번 주 순위 (없으면 null) */
  history: (number | null)[];
}

export interface CitationSnap {
  domain: string;
  type: string;
  typeLabel: string;
  responses: number;
}

export interface CategorySnap {
  key: string;
  label: string;
  icon: string;
  color: string;
  total: number;
  brands: BrandSnap[];
  topCitation: CitationSnap | null;
  topCitationType: { type: string; typeLabel: string; responses: number } | null;
}

export interface VaultSnap {
  aiId: string;
  label: string;
  modelName: string;
  difficulty: number;
  color: string;
  /** 브랜드 key 목록. 0번은 그 AI가 가장 많이 언급한 카테고리 1위(신화) 브랜드 */
  brandKeys: string[];
}

export interface Snapshot {
  source: "genrank" | "demo";
  week: string;
  weekLabel: string;
  previousWeek: string | null;
  historyWeeks: string[];
  matrixWindow: { from: string; to: string } | null;
  methodology: string;
  syncedAt: string;
  categories: CategorySnap[];
  vaults: VaultSnap[];
}

export function brandIndex(s: Snapshot): Map<string, BrandSnap> {
  const m = new Map<string, BrandSnap>();
  for (const c of s.categories) for (const b of c.brands) m.set(b.key, b);
  return m;
}
