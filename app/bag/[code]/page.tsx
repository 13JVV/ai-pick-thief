// 보따리 화면: 주소에 담긴 물건을 이번 주 집계와 맞춰 보여 준다.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GameIcon } from "@/app/_components/GameIcon";
import { NoData, SiteFoot, SiteHead } from "@/app/_components/Site";
import { BagView } from "@/app/_heist/BagView";
import { CHECKS, buildShelves, resolveBag } from "@/lib/bag";
import { topicSentence } from "@/lib/facts";
import { TOPICS } from "@/lib/genrank/answers";
import { loadAnswers } from "@/lib/server/snapshot-service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { now, prev } = await loadAnswers();
  const bag = now && resolveBag((await params).code, now, prev);
  if (!bag) return { title: "보따리 | AI 픽 도둑" };
  const names = bag.items.map((i) => i.goods.name).join(", ");
  return {
    title: `${bag.gathering.label} 보따리: ${names} | AI 픽 도둑`,
    description: `AI 6곳의 답에서 훔친 ${names}. 마음에 안 드는 물건은 하나 훔치고 바꿔 놓을 수 있어요. 데이터 출처: GenRank.com`,
    // 사람마다 다른 주소라 검색 결과에는 올리지 않는다
    robots: { index: false, follow: true },
  };
}

export default async function BagPage({ params }: Props) {
  const { code } = await params;
  const { now, prev } = await loadAnswers();
  if (!now)
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-8 pt-1 text-fg">
        <SiteHead />
        <NoData />
        <SiteFoot weekLabel={null} />
      </main>
    );
  const bag = resolveBag(code, now, prev);
  if (!bag) notFound();
  const cats = new Set(bag.items.map((i) => i.q.cat));
  const checks = TOPICS.filter((t) => t.cats.some((c) => cats.has(c))).flatMap((t) => {
    const f = now.facts.find((x) => x.id === t.id);
    return f ? [{ id: t.id, sentence: topicSentence(f), ...CHECKS[t.id] }] : [];
  });
  const gone = bag.items.filter((i) => i.gone).length;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-8 pt-1 text-fg">
      <SiteHead />
      <p className="mt-3 text-[14px] font-bold text-hl">{bag.gathering.label}</p>
      <h1 className="title text-[31px] leading-[1.15]">{bag.verdict.title}</h1>
      <p className="mt-1.5 text-[15px] leading-snug text-fg/80">{bag.verdict.text}</p>
      {bag.old && (
        <p className="mt-2 text-[14px] font-bold">
          {bag.madeWeek}에 만든 보따리예요. {bag.nowWeek} 답과 비교하니 {gone ? `${gone}개가 자리를 뺏겼어요.` : "모두 살아남았어요."}
        </p>
      )}
      <BagView bag={bag} shelves={buildShelves(bag.gathering, now)} weekLabel={now.weekLabel} demo={now.source === "demo"} />

      {checks.length > 0 && (
        <section className="mt-9">
          <h2 className="title text-[22px]">계산하기 전에 볼 것</h2>
          <ul className="mt-2 space-y-3">
            {checks.map((c) => (
              <li key={c.id} className="flex gap-2.5 text-[15px] leading-snug" data-testid="check">
                <GameIcon name="warn" size={34} />
                <span className="min-w-0">
                <b>{c.sentence}뿐이에요.</b> {c.todo}
                <span className="flex flex-wrap gap-x-4 text-[14px]">
                <a href={c.url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center underline underline-offset-4">
                  {c.site}
                </a>
                <Link href={`/facts#${c.id}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
                  어떻게 셌나요?
                </Link>
                </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-9">
        <h2 className="title text-[22px]">다음 주에 다시 열어 보세요</h2>
        <p className="mt-1 text-[15px] leading-snug text-fg/80">AI에는 매주 새로 물어봐요. 이 주소를 다시 열면 자리를 뺏긴 물건을 알려 드려요.</p>
        <Link href={bag.gathering.id === "party" ? "/" : `/gather/${bag.gathering.id}`} className="gbtn gbtn-plain mt-3 h-12 px-5">
          새 보따리 털기
        </Link>
      </section>
      <SiteFoot weekLabel={now.weekLabel} demo={now.source === "demo"} />
    </main>
  );
}
