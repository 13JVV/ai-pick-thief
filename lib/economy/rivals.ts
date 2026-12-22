// AI 경쟁자(리서치 문서 U12): 사람이 아직 적어도 순위표에 넘을 상대가 있게 한다.
// 점수는 게임이 정한 고정 목표값이다. 실제 AI 서비스가 플레이하는 것처럼 보이지 않게 화면에 "AI" 표시와 설명을 붙인다.
import type { Snapshot } from "../genrank/snapshot.ts";

export interface Rival {
  id: string;
  aiId: string;
  name: string;
  color: string;
  difficulty: number;
  netWorth: number;
  raids: number;
  collection: number;
}

/** 창고 난이도(1~6) 순서의 목표값. 첫 10분 안에 1번을 넘고, 마지막은 환생 뒤에 넘는 간격 */
const GOALS = [
  { netWorth: 3_000, raids: 1, collection: 5 },
  { netWorth: 15_000, raids: 3, collection: 12 },
  { netWorth: 60_000, raids: 6, collection: 25 },
  { netWorth: 250_000, raids: 10, collection: 45 },
  { netWorth: 1_000_000, raids: 15, collection: 70 },
  { netWorth: 3_000_000, raids: 25, collection: 110 },
];

export function rivals(s: Pick<Snapshot, "vaults">): Rival[] {
  return s.vaults.map((v) => {
    const g = GOALS[Math.min(GOALS.length, Math.max(1, v.difficulty)) - 1];
    return { id: `ai:${v.aiId}`, aiId: v.aiId, name: `${v.label} 창고지기`, color: v.color, difficulty: v.difficulty, ...g };
  });
}

/** 아직 못 넘은 경쟁자 중 가장 가까운 상대 */
export function nextRival(list: Rival[], netWorth: number): Rival | null {
  return list.filter((r) => r.netWorth > netWorth).sort((a, b) => a.netWorth - b.netWorth)[0] ?? null;
}
