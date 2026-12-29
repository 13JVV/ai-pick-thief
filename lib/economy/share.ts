// 공유 글(리서치 문서 U11): 내 가게를 등급별 개수 한 줄로 요약한다. 링크만 있어도 무슨 게임인지 보이게.
import { RARITIES, RARITY, type Rarity } from "./constants.ts";

/** 비싼 등급부터: "신화 1개, 레어 3개". 비어 있으면 "아직 빈 가게" */
export function raritySummary(units: Rarity[]): string {
  const parts = [...RARITIES].reverse().flatMap((r) => {
    const n = units.filter((u) => u === r).length;
    return n ? [`${RARITY[r].label} ${n}개`] : [];
  });
  return parts.length ? parts.join(", ") : "아직 빈 가게";
}

export interface ShareInput {
  weekLabel: string;
  units: Rarity[];
  slots: number;
  worth: string;
  set: { got: number; total: number };
  raids: number;
  url: string;
  /** 털이 성공 문구처럼 첫 줄에 넣을 말 */
  headline?: string;
}

export function shareText(i: ShareInput): string {
  return [
    `AI 픽 도둑 ${i.weekLabel} 내 가게`,
    ...(i.headline ? [i.headline] : []),
    `진열 ${i.units.length}/${i.slots}칸: ${raritySummary(i.units)}`,
    `순자산 ${i.worth}, 세트 ${i.set.got}/${i.set.total}, 털이 ${i.raids}회`,
    `털 수 있으면 털어 봐: ${i.url}`,
    "데이터 출처: GenRank.com",
  ].join("\n");
}
