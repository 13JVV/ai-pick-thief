// 모임 털이 화면(/gather/[id])
import Link from "next/link";
import { CategoryIcon, GameIcon } from "@/app/_components/GameIcon";
import { GenRankLink, NoData, SiteFoot, SiteHead } from "@/app/_components/Site";
import { SourceLine } from "@/app/_components/Source";
import { GATHERINGS, buildShelves, weekCode, type Gathering } from "@/lib/bag";
import { GAME_CATEGORIES, genrankBrandUrl, genrankQuestionUrl } from "@/lib/genrank/config";
import { buildFacts } from "@/lib/facts";
import { loadAnswers } from "@/lib/server/snapshot-service";
import { Heist } from "./Heist";
import { LastBag } from "./LastBag";

export async function HeistPage({ gathering: g }: { gathering: Gathering }) {
  const { now } = await loadAnswers();
  const shelves = now ? buildShelves(g, now) : [];
  const facts = now ? buildFacts(now) : null;
  const sum = facts?.total;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-8 pt-1 text-fg">
      <SiteHead />
      <nav aria-label="모임 고르기" className="gather-tabs">
        {GATHERINGS.map((x) => (
          <Link key={x.id} href={`/gather/${x.id}`} aria-current={x.id === g.id ? "page" : undefined} scroll={false}>
            {x.label}
          </Link>
        ))}
      </nav>
      <h1 className="title mt-4 text-[31px] leading-[1.15]">{g.title}</h1>
      <p className="mt-1.5 text-[15px] leading-snug text-fg/80">AI 6곳이 추천한 물건을 매대마다 하나씩 훔치세요. 네 개면 장보기 목록이 완성돼요.</p>
      <LastBag />

      {now && shelves.length ? <Heist key={g.id} gathering={g.id} shelves={shelves} week={weekCode(now.weekLabel)} weekLabel={now.weekLabel} demo={now.source === "demo"} /> : <NoData />}
      {now && <SourceLine weekLabel={now.weekLabel} demo={now.source === "demo"} className="mt-3 text-center text-fg/75" />}

      {g.id === "gift" && (
        <Link href="/hole" className="gbtn gbtn-plain mt-3 h-12 px-5">
          사기 전에 조각 크기 재 보기
        </Link>
      )}

      {now?.source === "genrank" && (
        <details className="mt-2">
          <summary className="flex min-h-11 cursor-pointer items-center justify-center text-[14px] font-bold text-hl underline underline-offset-4">매대 물건을 GenRank에서 보기</summary>
          <ul className="rows">
            {shelves.map((s) => (
              <li key={s.label} className="flex gap-3 text-[14px]">
                <b className="flex min-h-11 w-[72px] shrink-0 items-center">{s.label}</b>
                <span className="flex flex-wrap gap-x-4">
                  {s.asks[0].front.slice(0, 3).map((x) => (
                    <GenRankLink key={x.id} href={genrankBrandUrl(x.slug)}>
                      {x.name} {x.n}/{x.asks}
                    </GenRankLink>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {facts && sum && (
        <section className="mt-10">
          <h2 className="title text-[23px]">훔치기 전에 알아 둘 것</h2>
          <p className="mt-1 text-[13px] text-fg/75">{now?.weekLabel} 답을 하나씩 세었어요.</p>
          <ul className="mt-3 space-y-3">
            {facts.topics.slice(0, 3).map((f) => (
              <li key={f.id}>
                <Link href={`/facts#${f.id}`} className="flex min-h-12 items-center gap-3">
                  <span className="big-n" aria-hidden>
                    {f.said}
                    <small>/{f.total}</small>
                  </span>
                  <span className="text-[15px] font-semibold leading-snug underline decoration-line underline-offset-4">{f.sentence}</span>
                </Link>
                {now?.source === "genrank" && (
                  <GenRankLink href={genrankQuestionUrl(f.questions[0].slug)} className="ml-[88px] text-[13px]">
                    근거 {f.questions.length}개 중 하나: {f.questions[0].text}
                  </GenRankLink>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[14px] leading-relaxed text-fg/80">
            질문 {sum.questions}개를 AI에 {sum.asked.toLocaleString()}번 물었더니 물건 {sum.goods.toLocaleString()}개가 나왔고, 그중 {sum.once.toLocaleString()}개는 딱 한 번만 나왔어요. 매대 구석에 있는 물건이 바로 그것들이에요.
          </p>
          <Link href="/facts" className="gbtn gbtn-plain mt-3 h-12 px-5">
            근거 질문까지 보기
          </Link>
        </section>
      )}

      <section className="mt-10">
        <h2 className="title text-[23px]">보따리로 할 수 있는 일</h2>
        <ol className="mt-3 space-y-3 text-[15px] leading-snug">
          <li className="flex items-center gap-3">
            <GameIcon name="stamp" size={44} />
            <span>가게에서 하나씩 표시하며 담는 장보기 목록으로 쓰기</span>
          </li>
          <li className="flex items-center gap-3">
            <GameIcon name="party" size={44} />
            <span>친구에게 보내면 친구가 하나를 훔치고 다른 물건을 넣어 돌려주기</span>
          </li>
          <li className="flex items-center gap-3">
            <GameIcon name="base" size={44} />
            <span>훔친 물건을 내 가게에 진열하고 매주 바뀌는 AI 순위로 키우기</span>
          </li>
        </ol>
      </section>

      {now && (
        <section className="mt-10">
          <h2 className="title text-[23px]">다른 매대 구경하기</h2>
          <ul className="mt-2 grid grid-cols-2 gap-x-3">
            {[...new Map(shelves.flatMap((s) => s.asks).map((a) => [a.slug, a])).values()].map((a) => (
              <li key={a.slug}>
                <Link href={`/q/${a.slug}`} className="flex min-h-13 items-center gap-1.5 text-[13px] font-semibold leading-tight underline decoration-line underline-offset-4">
                  <CategoryIcon category={a.cat} color={GAME_CATEGORIES.find((c) => c.key === a.cat)?.color} size={32} />
                  {a.text}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <SiteFoot weekLabel={now?.weekLabel ?? null} demo={now?.source === "demo"} />
    </main>
  );
}
