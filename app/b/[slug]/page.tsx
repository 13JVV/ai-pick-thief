// 브랜드 화면: 어떤 질문에서 몇 번 나왔고, 순위가 어떻게 움직였는지
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandCharacter } from "@/app/_components/BrandCharacter";
import { GenRankLink, SiteFoot, SiteHead } from "@/app/_components/Site";
import { findUrl } from "@/lib/bag";
import { josa } from "@/lib/client/format";
import { AI_SERVICES, GAME_CATEGORIES, genrankBrandUrl } from "@/lib/genrank/config";
import { TOP_N, brandPage, decodeSlug } from "@/lib/server/lookup";
import { TOY_CATS } from "@/lib/hole";
import { loadAnswers, loadSnapshot } from "@/lib/server/snapshot-service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

const load = async (raw: string) => {
  const [{ snap }, { now }] = await Promise.all([loadSnapshot(), loadAnswers()]);
  const p = brandPage(decodeSlug(raw), snap, now);
  return p ? { p, snap, now } : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load((await params).slug);
  if (!d) return {};
  const { p } = d;
  const r = p.ranks[0];
  const title = `${p.name}, AI가 몇 번 추천했을까? | AI 픽 도둑`;
  const description = [r && `${d.snap!.weekLabel} AI 추천 ${r.c.label} ${r.b.rank}위.`, p.asked[0] && `"${p.asked[0].q.text}"라고 ${p.asked[0].q.asks}번 물었을 때 ${p.asked[0].i.n}번 나왔어요.`, "데이터 출처: GenRank.com"].filter(Boolean).join(" ");
  // 순위 상위가 아닌 이름은 화면은 보여 주되 검색 결과에는 올리지 않는다(지수 전체를 다시 배포하지 않기 위해)
  const listed = p.ranks.some((x) => x.b.rank <= TOP_N);
  return { title, description, openGraph: { title, description }, alternates: { canonical: `/b/${encodeURIComponent(p.slug)}` }, ...(listed ? {} : { robots: { index: false, follow: true } }) };
}

export default async function BrandPage({ params }: Props) {
  const d = await load((await params).slug);
  if (!d) notFound();
  const { p, snap, now } = d;
  const cat = p.ranks[0]?.c.key ?? p.asked[0].q.cat;
  const config = GAME_CATEGORIES.find((c) => c.key === cat)!;
  const demo = snap?.source === "demo";
  const find = findUrl(cat, p.name);
  const ment = p.ranks[0]?.b.mentions;
  const most = Math.max(1, ...Object.values(ment ?? {}));
  const toy = TOY_CATS.includes(cat);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-8 pt-1 text-fg">
      <SiteHead />
      <div className="mt-4 flex items-center gap-4">
        <BrandCharacter category={cat} name={p.name} color={config.color} rarity={p.ranks[0]?.b.rarity ?? "common"} size={104} animate />
        <div className="min-w-0">
          <Link href={`/c/${cat}`} className="inline-flex min-h-11 items-center text-[14px] font-bold text-hl underline underline-offset-4">
            {config.label}
          </Link>
          <h1 className="title text-[27px] leading-[1.2]">{p.name}</h1>
        </div>
      </div>
      {p.ranks.map(({ c, b }) => (
        <p key={c.key} className="mt-3 text-[16px] leading-snug">
          {snap!.weekLabel} AI 추천 <b>{c.label} {b.rank}위</b>
          {b.previousRank === null ? ", 이번 주에 새로 들어왔어요." : b.previousRank === b.rank ? ", 지난주와 같아요." : `, 지난주에는 ${b.previousRank}위였어요.`}
        </p>
      ))}
      {ment && (
        <section className="mt-6">
          <h2 className="title text-[21px]">어느 AI가 많이 추천했나</h2>
          <ul className="mt-2 space-y-1.5">
            {AI_SERVICES.map((a) => {
              const n = ment[a.id] ?? 0;
              return (
                <li key={a.id} className="grid grid-cols-[112px_1fr_44px] items-center gap-2 text-[14px]">
                  <span>{a.label}</span>
                  <span className="bar" aria-hidden>
                    <i style={{ width: `${(n / most) * 100}%` }} />
                  </span>
                  <span className="text-right font-bold tabular-nums">{n}번</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <section className="mt-6">
        <h2 className="title text-[21px]">어떤 질문에서 나왔나</h2>
        {p.asked.length ? (
          <ul className="rows mt-1">
            {p.asked.map(({ q, i }) => (
              <li key={q.slug}>
                <Link href={`/q/${q.slug}`} className="flex min-h-12 items-center justify-between gap-3 py-1 text-[15px]">
                  <span className="font-semibold leading-snug underline decoration-line underline-offset-4">{q.text}</span>
                  <span className="shrink-0 text-[13px] tabular-nums">
                    {q.asks}번 중 <b>{i.n}번</b>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-[15px] text-fg/80">{josa(p.name, ["은", "는"])} 순위에는 있지만, 우리가 센 질문에서는 자주 나온 물건에 들지 못했어요.</p>
        )}
      </section>
      <p className="mt-3 flex flex-wrap gap-x-5 text-[14px] font-bold">
        {!demo && <GenRankLink href={genrankBrandUrl(p.slug)}>{`GenRank에서 ${p.name} 보기`}</GenRankLink>}
        <a href={find.url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center underline underline-offset-2">
          {find.label}
        </a>
      </p>
      <Link href={toy ? "/hole" : "/gather/party"} className="gbtn mt-4 h-14 text-[18px]">
        {toy ? "장난감 조각 재 보기" : "모임 털이 하러 가기"}
      </Link>
      <SiteFoot weekLabel={now?.weekLabel ?? snap?.weekLabel ?? null} demo={demo} />
    </main>
  );
}
