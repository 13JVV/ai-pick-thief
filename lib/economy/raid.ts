// 털이 미니게임 맵 구성과 서버 검증 규칙. Phaser 장면(game/RaidScene)과 서버가 같은 맵을 만든다.
import { BASE_GRID, DEFENSE, RAID, RARITY, type DefenseType, type Rarity } from "./constants.ts";
import { seeded } from "./random.ts";
import type { DefensePlacement } from "./types.ts";

export const MAP = {
  cols: BASE_GRID.cols,
  rows: BASE_GRID.rows,
  /** 플레이어 속도(칸/초) */
  speed: 3.2,
  entrance: { x: 3, y: 7.5 },
  /** 방어물을 놓을 수 있는 줄(받침대·입구와 겹치지 않게) */
  defenseRows: [3, 4, 5, 6] as number[],
};

export const PEDESTALS: { x: number; y: number }[] = [
  { x: 3, y: 0.8 },
  { x: 1, y: 0.8 },
  { x: 5, y: 0.8 },
  { x: 2, y: 2 },
  { x: 4, y: 2 },
  { x: 0.8, y: 2.6 },
  { x: 5.2, y: 2.6 },
  { x: 3, y: 2.9 },
];

export interface Hazard {
  type: DefenseType;
  x: number;
  y: number;
  /** guardBot: 순찰 폭(칸), 속도(칸/초) / laser: 켜짐·꺼짐 주기(ms), 위상 */
  span?: number;
  speed?: number;
  period?: number;
  phase?: number;
  vertical?: boolean;
  /** guardBot: 이 반지름(칸)으로 (x, y) 주위를 돈다(신화 받침대 보스 경비) */
  orbit?: number;
}

export interface RaidLayout {
  seed: string;
  timeLimitMs: number;
  lockMs: number;
  hazards: Hazard[];
}

export interface RaidTargetUnit {
  unitId: string;
  brandKey: string;
  name: string;
  category: string;
  rarity: Rarity;
  cosmetic: string;
  pedestal: number;
  /** 결과 문구용: 그 AI가 몇 번 중 몇 번 추천했는지 */
  mentions?: number;
  trials?: number;
}

/** AI 창고 난이도별 함정. difficulty 0 = 튜토리얼(함정 없음, 성공 보장) */
export function aiVaultLayout(difficulty: number, seed: string): RaidLayout {
  const r = seeded(seed, "ai", difficulty);
  const hazards: Hazard[] = [];
  const botSpeed = 1.2 + difficulty * 0.25;
  // 0번 받침대(신화)는 모든 AI 창고에서 보스 경비가 빙글빙글 지킨다
  if (difficulty >= 1) hazards.push({ type: "guardBot", x: PEDESTALS[0].x, y: PEDESTALS[0].y, orbit: 1.05, speed: 2.4 + difficulty * 0.35, phase: r() });
  if (difficulty >= 1) hazards.push({ type: "guardBot", x: 0.5, y: 4.5, span: 5, speed: botSpeed, phase: r() });
  if (difficulty >= 2) {
    hazards.push({ type: "sticky", x: 1 + Math.floor(r() * 2), y: 6 });
    hazards.push({ type: "sticky", x: 3 + Math.floor(r() * 2), y: 5 });
  }
  if (difficulty >= 3) hazards.push({ type: "laser", x: 0, y: 3.5, period: 1600 - difficulty * 100, phase: r() });
  if (difficulty >= 4) hazards.push({ type: "guardBot", x: 5.5, y: 5.6, span: 5, speed: botSpeed * 0.9, phase: r() });
  if (difficulty >= 5) hazards.push({ type: "laser", x: 2.5 + Math.floor(r() * 2), y: 0, vertical: true, period: 1500, phase: r() });
  if (difficulty >= 6) {
    hazards.push({ type: "guardBot", x: 0.5, y: 2.3, span: 5, speed: botSpeed * 1.1, phase: r() });
    hazards.push({ type: "lockDoor", x: 3, y: 7.5 });
  }
  return finalize(seed, hazards);
}

/** 플레이어 기지: 주인이 놓은 방어물로 맵을 만든다 */
export function playerBaseLayout(defenses: DefensePlacement[], seed: string): RaidLayout {
  const r = seeded(seed, "base");
  const hazards: Hazard[] = defenses.map((d) => {
    switch (d.type) {
      case "guardBot":
        return { type: d.type, x: d.x + 0.5, y: d.y + 0.5, span: 3, speed: 1.8, phase: r() };
      case "laser":
        return { type: d.type, x: 0, y: d.y + 0.5, period: 1400, phase: (d.x / MAP.cols + r()) % 1 };
      default:
        return { type: d.type, x: d.x, y: d.y };
    }
  });
  return finalize(seed, hazards);
}

function finalize(seed: string, hazards: Hazard[]): RaidLayout {
  const alarm = hazards.some((h) => h.type === "alarm");
  const lock = hazards.some((h) => h.type === "lockDoor");
  return { seed, hazards, timeLimitMs: RAID.timeLimitMs - (alarm ? 3000 : 0), lockMs: lock ? 5000 : 0 };
}

/** 입구 → 받침대 → 출구를 가장 빠르게 뛰어도 걸리는 시간(ms). 서버는 이보다 빠른 종료 요청을 거절한다. */
export function minRunMs(pedestal: number, rarity: Rarity, lockMs = 0): number {
  const p = PEDESTALS[pedestal] ?? PEDESTALS[0];
  const d = Math.hypot(p.x - MAP.entrance.x, p.y - MAP.entrance.y);
  const go = d / MAP.speed;
  const back = d / (MAP.speed * (1 - RARITY[rarity].carrySlow));
  // 대각선 지름길·판정 여유를 감안해 75%만 요구
  return Math.max(RAID.minDurationMs, Math.round(Math.max(go * 1000 + back * 1000, lockMs + go * 1000) * 0.75));
}

export function validateDefenses(list: DefensePlacement[], maxSlots: number): string | null {
  if (list.length > maxSlots) return `방어물은 ${maxSlots}개까지 놓을 수 있어요`;
  const seen = new Set<string>();
  for (const d of list) {
    if (!(d.type in DEFENSE)) return "알 수 없는 방어물이에요";
    if (!Number.isInteger(d.x) || d.x < 0 || d.x >= MAP.cols) return "기지 밖에는 놓을 수 없어요";
    if (!MAP.defenseRows.includes(d.y)) return "방어물은 가운데 4줄에만 놓을 수 있어요";
    const k = `${d.x},${d.y}`;
    if (seen.has(k)) return "같은 칸에 두 개를 놓을 수 없어요";
    seen.add(k);
  }
  return null;
}
