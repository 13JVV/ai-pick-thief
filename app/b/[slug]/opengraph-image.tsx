import { brandPage, decodeSlug } from "@/lib/server/lookup";
import { OG_SIZE, ogCard } from "@/lib/server/og-card";
import { gatheringCard } from "@/lib/server/og-gathering";
import { loadAnswers, loadSnapshot } from "@/lib/server/snapshot-service";

export const alt = "이 브랜드를 AI가 몇 번 추천했는지";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function OG({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeSlug((await params).slug);
  const [{ snap }, { now }] = await Promise.all([loadSnapshot().catch(() => ({ snap: null })), loadAnswers().catch(() => ({ now: null }))]);
  const p = brandPage(slug, snap, now);
  if (!p) return gatheringCard();
  const r = p.ranks[0];
  const a = p.asked[0];
  return ogCard({
    title: `${p.name}, AI가 몇 번 추천했을까?`,
    sub: a ? a.q.text : `${r.c.label} AI 추천 순위`,
    goods: [{ cat: r?.c.key ?? a.q.cat, name: p.name, label: a ? `${a.q.asks}번 중 ${a.i.n}번 추천` : `AI 추천 ${r.b.rank}위`, rarity: r?.b.rarity }],
    cta: "근거 보기",
    weekLabel: now?.weekLabel ?? snap?.weekLabel ?? null,
  });
}
