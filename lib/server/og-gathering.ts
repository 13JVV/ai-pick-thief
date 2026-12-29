import { GATHERINGS, buildShelves, type Gathering } from "../bag.ts";
import { ogCard } from "./og-card";
import { loadAnswers } from "./snapshot-service";

/** 모임 털이 미리보기: 매대마다 가장 많이 나온 물건 하나 */
export async function gatheringCard(g: Gathering = GATHERINGS[0]) {
  // DB 를 못 읽어도 제목 카드는 나오게 한다
  const { now } = await loadAnswers().catch(() => ({ now: null }));
  const goods = now ? buildShelves(g, now).map((s) => ({ cat: s.asks[0].cat, ...s.asks[0].front[0] })) : [];
  return ogCard({
    title: g.title,
    sub: "AI 6곳이 추천한 물건을 하나씩 훔쳐 만드는 목록",
    goods: goods.map((x) => ({ cat: x.cat, name: x.name, label: `${x.asks}번 중 ${x.n}번 추천` })),
    cta: "설치 없이 바로 털기",
    weekLabel: now?.weekLabel ?? null,
  });
}
