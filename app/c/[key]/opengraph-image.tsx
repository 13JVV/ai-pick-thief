import { displayName } from "@/lib/genrank/names";
import { OG_SIZE, ogCard } from "@/lib/server/og-card";
import { gatheringCard } from "@/lib/server/og-gathering";
import { loadSnapshot } from "@/lib/server/snapshot-service";

export const alt = "이번 주 AI 추천 순위";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function OG({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const { snap } = await loadSnapshot().catch(() => ({ snap: null }));
  const c = snap?.categories.find((x) => x.key === key);
  if (!snap || !c) return gatheringCard();
  return ogCard({
    title: `AI가 추천한 ${c.label}`,
    sub: "AI 6곳의 답을 모은 이번 주 순위",
    goods: c.brands.slice(0, 4).map((b) => ({ cat: key, name: displayName(b.name), label: `AI 추천 ${b.rank}위`, rarity: b.rarity })),
    cta: "순위 보기",
    weekLabel: snap.weekLabel,
  });
}
