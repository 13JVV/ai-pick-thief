import type { Cosmetic, DefenseType, Rarity, Trait } from "./constants.ts";

export interface Unit {
  id: string;
  brandKey: string;
  /** 스냅숏에서 빠져도 보여 줄 수 있게 이름·카테고리를 함께 저장 */
  name: string;
  slug: string;
  category: string;
  cosmetic: Cosmetic;
  slot: number;
  vault: boolean;
  acquiredAt: number;
  /** 지난 재평가 때의 등급(주간 이벤트에서 승급/강등 표시용) */
  lastRarity: Rarity;
  lastWeek: string;
  /** 어떻게 얻었는지: 구매/털이/무료 */
  via: "buy" | "raid" | "free";
  /** 털이로 얻었으면 어디서 */
  from?: string;
}

export interface DefensePlacement {
  type: DefenseType;
  x: number;
  y: number;
}

export interface RaidLogEntry {
  at: number;
  kind: "stolen" | "defended" | "alarm";
  by: string;
  byNickname: string;
  unitName?: string;
  revengeUsed?: boolean;
  /** 막아 내서 받은 코인 */
  reward?: number;
}

export interface Player {
  id: string;
  nickname: string;
  createdAt: number;
  coins: number;
  lastCollectedAt: number;
  lastSeenAt: number;
  rebirths: number;
  tickets: number;
  ticketsAt: number;
  revengeTargets: string[];
  shieldUntil: number;
  units: Unit[];
  defenses: DefensePlacement[];
  /** 한 번이라도 가져 본 브랜드 id (카테고리:id) */
  collection: string[];
  /** 카테고리 수집 단계(1~3, ECONOMY.collectionTiers 순서). 영구 */
  categoryTiers: Record<string, number>;
  log: RaidLogEntry[];
  /** 주간 기록 (리더보드) */
  week: string;
  weeklyRaidWins: number;
  totalRaidWins: number;
  /** 오늘 같은 상대를 턴 횟수 { "YYYY-MM-DD:targetId": n } */
  dailyTargets: Record<string, number>;
  boughtSlots: number[];
  tutorialStep: number;
  freeClaimed: boolean;
  seenEventWeek: string;
  /** 주간 도감 세트: 어느 주 세트인지, 도장 찍은 브랜드, 완성 여부 */
  weekSetWeek: string;
  weekSet: string[];
  weekSetDone: boolean;
  /** 하루 털린 횟수(한국 날짜 기준) */
  lossDay: string;
  /** 급상승 러시를 마지막으로 쓴 주와 진행 구간 */
  rushWeek: string;
  rushFrom: number;
  rushUntil: number;
  lossCount: number;
  /** 모임 털이 보따리를 마지막으로 진열한 주 */
  bagWeek: string;
  version: number;
}
