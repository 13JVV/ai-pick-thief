// 카테고리 화면: 이번 주 상위 10, 이 카테고리의 질문
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandCharacter } from "@/app/_components/BrandCharacter";
import { JsonLd } from "@/app/_components/JsonLd";
import { GenRankLink, NoData, SiteFoot, SiteHead } from "@/app/_components/Site";
import { GAME_CATEGORIES, genrankCategoryUrl } from "@/lib/genrank/config";
import { displayName } from "@/lib/genrank/names";
import { TOP_N } from "@/lib/server/lookup";
import { TOY_CATS } from "@/lib/hole";
import { loadAnswers, loadSnapshot } from "@/lib/server/snapshot-service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ key: string }> };

const load = async (key: string) => {
  const config = GAME_CATEGORIES.find((c) => c.key === key);
  if (!config) return null;
  const [{ snap }, { now }] = await Promise.all([loadSnapshot(), loadAnswers()]);
  return { config, snap, now, cat: snap?.categories.find((c) => c.key === key) ?? null, questions: now?.questions.filter((q) => q.cat === key) ?? [] };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load((await params).key);
  if (!d) return {};
  const top = d.cat?.brands.slice(0, 3).map((b) => displayName(b.name)).join(", ");
  const title = `AI가 추천한 ${d.config.label} ${d.snap?.weekLabel ?? ""} 상위 ${TOP_N} | AI 픽 도둑`;
  const description = top ? `이번 주 AI 6곳이 가장 많이 추천한 ${d.config.label}: ${top}. 지난주와 달라진 순위와 질문 ${d.questions.length}개의 근거까지. 데이터 출처: GenRank.com` : `AI 6곳이 추천한 ${d.config.label}. 데이터 출처: GenRank.com`;
  return { title, description, openGraph: { title, description }, alternates: { canonical: `/c/${d.config.key}` } };
}

export default async function CategoryPage({ params }: Props) {
  const d = await load((await params).key);
  if (!d) notFound();
  const { config, snap, cat, questions } = d;
  const demo = snap?.source === "demo";
  const brands = cat?.brands.slice(0, TOP_N) ?? [];
  const i = GAME_CATEGORIES.indexOf(config);
  const near = [1, 2, 3].map((k) => GAME_CATEGORIES[(i + k) % GAME_CATEGORIES.length]);
  const toy = TOY_CATS.includes(config.key);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-8 pt-1 text-fg">
      <SiteHead />
      <p className="mt-3 text-[14px] font-bold text-hl">{snap?.weekLabel}</p>
      <h1 className="title text-[31px] leading-[1.15]">AI가 추천한 {config.label}</h1>
      {!brands.length ? (
        <NoData />
      ) : (
        <>
          <p className="mt-1.5 text-[15px] leading-snug text-fg/80">
            AI 6곳의 답을 모은 이번 주 상위 {brands.length}개예요. 이름을 누르면 어떤 질문에서 나왔는지 볼 수 있어요.
          </p>
          <ol className="sheet rows mt-4 px-3">
            {brands.map((b) => {
              const move = b.previousRank === null ? "새로 들어옴" : b.previousRank === b.rank ? "그대로" : b.previousRank > b.rank ? `${b.previousRank - b.rank}칸 오름` : `${b.rank - b.previousRank}칸 내림`;
              return (
                <li key={b.key}>
                  <Link href={`/b/${encodeURIComponent(b.slug)}`} className="flex min-h-14 items-center gap-2.5 py-1">
                    <span className="title w-7 shrink-0 text-center text-[20px] text-hl">{b.rank}</span>
                    <BrandCharacter category={config.key} name={b.name} color={config.color} rarity="common" size={42} />
                    <span className="min-w-0 flex-1 text-[16px] font-bold leading-tight">{displayName(b.name)}</span>
                    <span className="shrink-0 text-[13px] text-fg/75">{move}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
          {!demo && <GenRankLink href={genrankCategoryUrl(config.key)} className="mt-1 text-[14px] font-bold">{`GenRank에서 ${config.label} 전체 순위 보기`}</GenRankLink>}
          <JsonLd data={{ "@type": "ItemList", name: `${snap!.weekLabel} AI가 추천한 ${config.label}`, itemListElement: brands.map((b) => ({ "@type": "ListItem", position: b.rank, name: displayName(b.name) })) }} />
        </>
      )}
      {questions.length > 0 && (
        <section className="mt-8">
          <h2 className="title text-[23px]">AI에 이렇게 물었어요</h2>
          <ul className="rows mt-1">
            {questions.map((q) => (
              <li key={q.slug}>
                <Link href={`/q/${q.slug}`} className="flex min-h-12 items-center justify-between gap-3 py-1 text-[15px]">
                  <span className="font-semibold leading-snug underline decoration-line underline-offset-4">{q.text}</span>
                  <span className="shrink-0 text-[12px] text-fg/75">{q.distinct}가지 나옴</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <nav className="mt-8 flex flex-wrap gap-x-4 text-[14px]" aria-label="다른 카테고리">
        {near.map((c) => (
          <Link key={c.key} href={`/c/${c.key}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
            {c.label}
          </Link>
        ))}
      </nav>
      <Link href={toy ? "/hole" : "/gather/party"} className="gbtn mt-4 h-14 text-[18px]">
        {toy ? "장난감 조각 재 보기" : "모임 털이 하러 가기"}
      </Link>
      <SiteFoot weekLabel={snap?.weekLabel ?? null} demo={demo} />
    </main>
  );
}
