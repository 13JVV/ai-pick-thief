// 내 가게 링크 미리보기: 이번 주 카테고리 1위 네 개
import { displayName } from "@/lib/genrank/names";
import { OG_SIZE, ogCard } from "@/lib/server/og-card";
import { gatheringCard } from "@/lib/server/og-gathering";
import { loadSnapshot } from "@/lib/server/snapshot-service";

export const alt = "이번 주 AI 추천 1위 브랜드가 놓인 내 가게";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function OG() {
  const { snap } = await loadSnapshot().catch(() => ({ snap: null }));
  const tops = snap?.categories.filter((c) => c.brands[0]).slice(0, 4) ?? [];
  if (!snap || !tops.length) return gatheringCard();
  return ogCard({
    title: "훔쳐서 키우는 내 가게",
    sub: "매주 바뀌는 AI 추천 순위가 브랜드의 등급이 돼요",
    goods: tops.map((c) => ({ cat: c.key, name: displayName(c.brands[0].name), label: `${c.label} 1위`, rarity: c.brands[0].rarity })),
    cta: "가게 열기",
    weekLabel: snap.weekLabel,
  });
}
