// 질문 화면: 같은 질문을 4주 동안 물었을 때 무엇이 몇 번 나왔는지
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandCharacter } from "@/app/_components/BrandCharacter";
import { JsonLd } from "@/app/_components/JsonLd";
import { GenRankLink, SiteFoot, SiteHead } from "@/app/_components/Site";
import { CHECKS, GATHERINGS } from "@/lib/bag";
import { HOLE_ASKS } from "@/lib/hole";
import { GAME_CATEGORIES, genrankQuestionUrl } from "@/lib/genrank/config";
import { displayName, shelfReady } from "@/lib/genrank/names";
import { TOP_N, decodeSlug } from "@/lib/server/lookup";
import { loadAnswers } from "@/lib/server/snapshot-service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

const load = async (raw: string) => {
  const { now } = await loadAnswers();
  const q = now?.questions.find((x) => x.slug === decodeSlug(raw));
  return now && q ? { now, q } : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load((await params).slug);
  if (!d) return {};
  const { q } = d;
  const title = `${q.text} AI에 ${q.asks}번 물은 결과 | AI 픽 도둑`;
  const description = `가장 많이 나온 답은 ${q.items.slice(0, 3).map((i) => `${displayName(i.name)}(${i.n}번)`).join(", ")}. 나온 ${q.distinct}가지 중 ${q.once}가지는 한 번만 나왔어요. 데이터 출처: GenRank.com`;
  return { title, description, openGraph: { title, description }, alternates: { canonical: `/q/${q.slug}` } };
}

export default async function QuestionPage({ params }: Props) {
  const d = await load((await params).slug);
  if (!d) notFound();
  const { now, q } = d;
  const cat = GAME_CATEGORIES.find((c) => c.key === q.cat)!;
  const top = q.items.filter((i) => i.n > 1).slice(0, TOP_N);
  const rare = q.items.filter((i) => i.n === 1 && shelfReady(i.name)).slice(0, 6);
  const topic = now.facts.flatMap((f) => f.questions.filter((x) => x.slug === q.slug).map((x) => ({ f, x })))[0];
  const g = GATHERINGS.find((x) => x.shelves.some((s) => s.asks.some((a) => a.slug === q.slug)));
  const demo = now.source === "demo";
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-8 pt-1 text-fg">
      <SiteHead />
      <p className="mt-3 text-[14px] font-bold">
        <Link href={`/c/${cat.key}`} className="inline-flex min-h-11 items-center text-hl underline underline-offset-4">
          {cat.label}
        </Link>
      </p>
      <h1 className="title text-[28px] leading-[1.2]">{q.text}</h1>
      <p className="mt-2 text-[15px] leading-snug text-fg/80">
        4주 동안 AI 6곳에 이 질문을 {q.asks}번 했더니 {q.distinct}가지가 나왔고, 그중 {q.once}가지는 한 번만 나왔어요.
      </p>
      {top.length > 0 && (
        <ol className="mt-4 space-y-2.5">
          {top.map((i) => (
            <li key={i.id}>
              <Link href={`/b/${encodeURIComponent(i.slug)}`} className="flex min-h-12 items-center gap-2.5">
                <BrandCharacter category={q.cat} name={i.name} color={cat.color} rarity="common" size={42} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2 text-[15px] font-bold leading-tight">
                    {displayName(i.name)}
                    <span className="shrink-0 text-[13px] tabular-nums">
                      {i.n}번{i.w === 0 && <span className="text-bad">, 이번 주엔 없음</span>}
                    </span>
                  </span>
                  <span className="bar mt-1 block" aria-hidden>
                    <i style={{ width: `${(i.n / q.asks) * 100}%` }} />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      {rare.length > 0 && (
        <section className="mt-7">
          <h2 className="title text-[21px]">딱 한 번 나온 물건</h2>
          <p className="mt-1 text-[15px] leading-relaxed">{rare.map((i) => displayName(i.name)).join(", ")}</p>
        </section>
      )}
      {topic && (
        <p className="mt-6 text-[15px] leading-snug">
          <b>
            이번 주 답 {topic.x.total}개 중 {CHECKS[topic.f.id].ask} 답은 {topic.x.said}개예요.
          </b>{" "}
          {CHECKS[topic.f.id].todo}{" "}
          <Link href={`/facts#${topic.f.id}`} className="-my-3 inline-block px-1 py-3 underline underline-offset-4">
            자세히
          </Link>
        </p>
      )}
      {!demo && (
        <GenRankLink href={genrankQuestionUrl(q.slug)} className="mt-3 text-[14px] font-bold">
          GenRank에서 AI 6곳의 답 원문 읽기
        </GenRankLink>
      )}
      {HOLE_ASKS.includes(q.slug) && (
        <Link href={`/hole?q=${q.slug}`} className="gbtn mt-4 h-14 text-[18px]">
          이 장난감 조각 재 보기
        </Link>
      )}
      <Link href={`/gather/${g?.id ?? "party"}`} className={`gbtn mt-4 h-14 text-[18px] ${HOLE_ASKS.includes(q.slug) ? "gbtn-plain" : ""}`}>
        {g ? "이 매대 털러 가기" : "모임 털이 하러 가기"}
      </Link>
      <JsonLd data={{ "@type": "ItemList", name: q.text, itemListElement: top.map((i, k) => ({ "@type": "ListItem", position: k + 1, name: displayName(i.name) })) }} />
      <SiteFoot weekLabel={now.weekLabel} demo={demo} />
    </main>
  );
}
