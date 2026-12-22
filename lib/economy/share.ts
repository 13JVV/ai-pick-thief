// 공유 글(리서치 문서 U11): 내 가게를 등급 색 네모로 요약한다(Wordle 식 결과 격자). 링크만 있어도 무슨 게임인지 보이게.
import { RARITIES, type Rarity } from "./constants.ts";

const BOX: Record<Rarity, string> = { mythic: "🟥", legendary: "🟧", epic: "🟪", rare: "🟦", common: "⬜" };

/** 비싼 등급부터 5칸씩. 빈 칸은 ⬛ */
export function rarityGrid(units: Rarity[], slots: number): string {
  const sorted = [...units].sort((a, b) => RARITIES.indexOf(b) - RARITIES.indexOf(a)).map((r) => BOX[r]);
  const cells = [...sorted, ...Array.from({ length: Math.max(0, slots - sorted.length) }, () => "⬛")];
  const rows: string[] = [];
  for (let i = 0; i < cells.length; i += 5) rows.push(cells.slice(i, i + 5).join(""));
  return rows.join("\n");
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
    `🦝 AI 픽 도둑 ${i.weekLabel} 내 가게`,
    ...(i.headline ? [i.headline] : []),
    rarityGrid(i.units, i.slots),
    `순자산 ${i.worth} · 세트 ${i.set.got}/${i.set.total} · 털이 ${i.raids}회`,
    `털 수 있으면 털어 봐 👉 ${i.url}`,
    "데이터 출처: GenRank.com",
  ].join("\n");
}
