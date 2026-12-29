// 밸런스 시트 (기획안 6.1~6.3). 수치를 바꾸면 tools/sim 으로 다시 확인한다.

export type Rarity = "common" | "rare" | "epic" | "legendary" | "mythic";

export const RARITIES: Rarity[] = ["common", "rare", "epic", "legendary", "mythic"];

export interface RarityInfo {
  label: string;
  /** 순위 범위(포함) */
  minRank: number;
  maxRank: number;
  baseIncome: number;
  price: number;
  /** 컨베이어 등장 확률 */
  weight: number;
  /** 털이 때 들고 뛰면 느려지는 비율 */
  carrySlow: number;
  color: string;
}

export const RARITY: Record<Rarity, RarityInfo> = {
  common: { label: "일반", minRank: 31, maxRank: Infinity, baseIncome: 1, price: 30, weight: 0.7, carrySlow: 0.1, color: "#94a3b8" },
  rare: { label: "레어", minRank: 11, maxRank: 30, baseIncome: 5, price: 300, weight: 0.22, carrySlow: 0.18, color: "#3b82f6" },
  epic: { label: "에픽", minRank: 4, maxRank: 10, baseIncome: 25, price: 3_000, weight: 0.065, carrySlow: 0.27, color: "#a855f7" },
  legendary: { label: "전설", minRank: 2, maxRank: 3, baseIncome: 120, price: 36_000, weight: 0.013, carrySlow: 0.36, color: "#f59e0b" },
  mythic: { label: "신화", minRank: 1, maxRank: 1, baseIncome: 500, price: 300_000, weight: 0.002, carrySlow: 0.45, color: "#ef4444" },
};

export type Trait = "rising" | "new" | "falling" | "unanimous" | "solo";

export interface TraitInfo {
  label: string;
  mult: number;
  /** 카드에 보여 줄 설명 (GenRank 데이터에서 왜 붙었는지) */
  why: string;
}

export const TRAIT: Record<Trait, TraitInfo> = {
  rising: { label: "급상승", mult: 2, why: "지난주보다 순위가 크게 올랐어요" },
  new: { label: "신규 진입", mult: 1.5, why: "지난주 순위에 없다가 이번 주 새로 들어왔어요" },
  falling: { label: "하락", mult: 0.7, why: "지난주보다 순위가 크게 떨어졌어요" },
  unanimous: { label: "만장일치", mult: 3, why: "AI 6곳이 모두 자주 추천했어요(질문 10번에 1번 이상)" },
  solo: { label: "단독픽", mult: 2.5, why: "AI 딱 1곳만 추천했어요" },
};

export type Cosmetic = "none" | "gold" | "diamond";
export const COSMETIC: Record<Cosmetic, { label: string; chance: number; mult: number }> = {
  none: { label: "", chance: 0, mult: 1 },
  gold: { label: "골드", chance: 0.05, mult: 1.5 },
  diamond: { label: "다이아", chance: 0.01, mult: 3 },
};

export const ECONOMY = {
  startCoins: 100,
  baseSlots: 10,
  slotsPerRebirth: 5,
  maxSlots: 25,
  vaultSlots: 3,
  sellRate: 0.5,
  /** 특성·변이가 붙은 개체 가격 배수 */
  specialPriceMult: 1.5,
  /** 접속 중으로 보는 마지막 동기화 후 시간 */
  onlineGraceMs: 90_000,
  offlineMaxMs: 2 * 60 * 60 * 1000,
  offlineRate: 0.5,
  collectionTopN: 10,
  /** 카테고리 상위 10개 중 모은 수에 따라 그 카테고리 수입 배수(정체 → 돌파 리듬). 한 번 오르면 순위가 바뀌어도 내려가지 않는다 */
  collectionTiers: [
    { need: 3, mult: 1.2 },
    { need: 6, mult: 1.5 },
    { need: 10, mult: 2 },
  ],
} as const;

export const CONVEYOR = {
  intervalMs: 3_000,
  visible: 6,
  /** 5분마다 전설 보장(레드카펫) */
  redCarpetEverySlots: 100,
  /** 15분마다 3분 동안 신화 확률 10배 */
  mythicBoostEverySlots: 300,
  mythicBoostLengthSlots: 60,
  mythicBoostMult: 10,
} as const;

/**
 * 급상승 러시: 일주일에 한 번, 각자 원할 때 시작하는 30분. 컨베이어가 굴린 등급 안에서 절반은 급상승 브랜드로 채운다.
 * 정해진 시각에 접속해야 하는 "약속 플레이"를 피하려고 전체 동시 이벤트로 만들지 않았다(리서치 X4). 등급 확률은 그대로다.
 */
export const RUSH = {
  lengthMs: 30 * 60 * 1000,
  share: 0.5,
  /** 첫 털이(튜토리얼 3단계)를 끝낸 뒤부터 */
  minTutorialStep: 3,
} as const;

export const REBIRTH = {
  /** n번째 환생(0부터)에 필요한 코인 */
  cost: (n: number) => 1_000_000 * 10 ** n,
  lockBonusMs: 10_000,
} as const;

export const RAID = {
  maxTickets: 5,
  ticketEveryMs: 20 * 60 * 1000,
  shieldMs: 15 * 60 * 1000,
  newbieShieldMs: 30 * 60 * 1000,
  maxPerTargetPerDay: 3,
  /** 미니게임 제한 시간 */
  timeLimitMs: 25_000,
  /** 사람이 맵을 가장 빨리 돌아도 걸리는 시간(서버 검증) */
  minDurationMs: 3_500,
  matchRange: 0.5,
  /** 한 기지가 하루(한국 시각)에 털릴 수 있는 최대 횟수(어린 플레이어 스트레스 줄이기, 리서치 X1) */
  maxLossesPerDay: 3,
  /** 털이를 막아 내면 내 초당 수입 × 이 초만큼 보상 */
  defendRewardSec: 60,
  defendRewardMin: 20,
} as const;

/**
 * 주간 도감 세트: 매주 브랜드 12개(일반 6·레어 3·에픽 2·전설 1)를 정하고, 모두 모으면 그 주 동안 수입 ×1.25.
 * 처음 2칸은 환영 선물로 미리 찍어 준다(부여된 진척, Nunes & Drèze 2006).
 * 컨베이어는 굴린 등급 안에서 30% 확률로 세트 브랜드를 내보내 일주일 안에 모을 수 있게 한다.
 */
export const WEEK_SET = {
  mix: ["legendary", "epic", "epic", "rare", "rare", "rare", "common", "common", "common", "common", "common", "common"] as Rarity[],
  gift: 2,
  mult: 1.25,
  conveyorShare: 0.3,
  /** 일반 등급 세트 브랜드는 이 순위 안에서만(이름을 들어 본 브랜드 위주) */
  commonMaxRank: 60,
} as const;

/** 모임 털이 보따리 진열: 일주일에 한 번. 전설과 신화를 공짜로 주면 초반 경제가 깨지므로 에픽까지 하나만 진열하고 나머지는 도감에 올린다 */
export const BAG = { place: ["common", "rare", "epic"] as Rarity[], giftCoins: 1_500 } as const;

export type DefenseType = "lockDoor" | "laser" | "guardBot" | "sticky" | "alarm";

export const DEFENSE: Record<DefenseType, { label: string; price: number; desc: string }> = {
  lockDoor: { label: "자물쇠 문", price: 500, desc: "털이 시작 후 5초간 출구가 닫혀요" },
  sticky: { label: "끈끈이 바닥", price: 1_500, desc: "밟으면 2초 동안 느려져요" },
  laser: { label: "레이저", price: 2_000, desc: "일정 주기로 켜졌다 꺼져요" },
  alarm: { label: "경보기", price: 4_000, desc: "털이 시도를 알려 주고 제한 시간을 3초 줄여요" },
  guardBot: { label: "경비 로봇", price: 8_000, desc: "정해진 길을 순찰해요" },
};

export const BASE_GRID = { cols: 6, rows: 8, defenseSlots: 3 } as const;
