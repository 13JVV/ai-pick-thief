// 단톡방에 보따리를 보냈을 때 보이는 그림: 훔친 물건 4개
import { resolveBag, verdict } from "@/lib/bag";
import { OG_SIZE, ogCard } from "@/lib/server/og-card";
import { gatheringCard } from "@/lib/server/og-gathering";
import { loadAnswers } from "@/lib/server/snapshot-service";

export const alt = "AI 답에서 훔친 물건 네 개가 든 보따리";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function OG({ params }: { params: Promise<{ code: string }> }) {
  const { now, prev } = await loadAnswers().catch(() => ({ now: null, prev: null }));
  const bag = now && resolveBag((await params).code, now, prev);
  if (!bag) return gatheringCard();
  return ogCard({
    title: bag.swapped ? "누가 내 보따리에 손댔다" : verdict(bag.items.map((i) => i.goods)).title,
    sub: `${bag.gathering.label}에 들고 갈 네 가지. 마음에 안 드는 건 훔쳐서 바꿔 놓기`,
    goods: bag.items.map((i) => ({ cat: i.q.cat, name: i.goods.name, label: i.gone ? "이번 주에 사라짐" : `${i.goods.asks}번 중 ${i.goods.n}번 추천`, rarity: i.goods.pick === "common" ? ("epic" as const) : ("common" as const) })),
    cta: "열어 보기",
    weekLabel: now.weekLabel,
  });
}
