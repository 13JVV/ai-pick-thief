import { displayName } from "@/lib/genrank/names";
import { decodeSlug } from "@/lib/server/lookup";
import { OG_SIZE, ogCard } from "@/lib/server/og-card";
import { gatheringCard } from "@/lib/server/og-gathering";
import { loadAnswers } from "@/lib/server/snapshot-service";

export const alt = "AI 6곳에 같은 질문을 여러 번 물은 결과";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function OG({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeSlug((await params).slug);
  const { now } = await loadAnswers().catch(() => ({ now: null }));
  const q = now?.questions.find((x) => x.slug === slug);
  if (!now || !q) return gatheringCard();
  return ogCard({
    title: q.text,
    sub: `AI에 ${q.asks}번 물었더니 ${q.distinct}가지가 나왔어요`,
    goods: q.items.slice(0, 4).map((i) => ({ cat: q.cat, name: displayName(i.name), label: `${i.n}번 나옴` })),
    cta: "전부 보기",
    weekLabel: now.weekLabel,
  });
}
