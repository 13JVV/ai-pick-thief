// 이번 주 발견: AI 답을 직접 세어 얻은 사실과 근거 질문
import type { Metadata } from "next";
import Link from "next/link";
import { GenRankLink, NoData, SiteFoot, SiteHead } from "@/app/_components/Site";
import { CHECKS } from "@/lib/bag";
import { buildFacts, type FactRow } from "@/lib/facts";
import { genrankQuestionUrl } from "@/lib/genrank/config";
import { clashOdds } from "@/lib/gift";
import { sizeFact } from "@/lib/hole";
import { loadAnswers } from "@/lib/server/snapshot-service";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { now } = await loadAnswers();
  const a = now?.facts[0];
  return {
    title: "이번 주 발견: AI 답이 빠뜨린 것 | AI 픽 도둑",
    description: a && now ? `${now.weekLabel}, ${buildFacts(now).topics[0].sentence}. AI 6곳의 답을 직접 세어 찾은 사실과 근거 질문.` : "AI 6곳의 답을 직접 세어 찾은 사실과 근거 질문.",
    alternates: { canonical: "/facts" },
  };
}

function Rows({ rows, demo }: { rows: FactRow[]; demo: boolean }) {
  return (
    <ul className="sheet rows mt-3 px-3">
      {rows.map((r, i) => (
        <li key={i} className="py-2.5">
          <p className="text-[16px] font-bold leading-snug">{r.text}</p>
          <p className="flex flex-wrap gap-x-4 text-[13px]">
            <Link href={`/q/${r.q.slug}`} className="inline-flex min-h-11 items-center underline underline-offset-2">
              {r.q.text}
            </Link>
            {!demo && <GenRankLink href={genrankQuestionUrl(r.q.slug)}>GenRank 질문</GenRankLink>}
          </p>
        </li>
      ))}
    </ul>
  );
}

export default async function FactsPage() {
  const { now } = await loadAnswers();
  const f = now ? buildFacts(now) : null;
  const demo = now?.source === "demo";
  const size = sizeFact(now);
  const gifts = (now?.gifts ?? []).map((a) => clashOdds(a));
  const clash = gifts.reduce((n, o) => n + o.clash, 0);
  const cases = gifts.reduce((n, o) => n + o.all, 0);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-8 pt-1 text-fg">
      <SiteHead />
      <h1 className="title mt-4 text-[31px] leading-[1.15]">AI 답이 빠뜨린 것</h1>
      {!f || !now ? (
        <NoData />
      ) : (
        <>
          <p className="mt-2 text-[15px] leading-relaxed text-fg/80">
            AI가 물건을 추천할 때 고르는 사람에게 꼭 필요한 말을 함께 했는지, {now.weekLabel} 답을 하나씩 세었어요. 순위표에는 없는 숫자예요.
          </p>
          {cases > 0 && (
            <section id="gift" className="mt-8 scroll-mt-4">
              <div className="flex items-end gap-3">
                <span className="big-n big-n-lg" aria-hidden>
                  {clash}
                  <small>/{cases}</small>
                </span>
                <h2 className="pb-1 text-[18px] font-extrabold leading-snug">
                  AI에게 따로 물은 세 사람의 선물이 겹친 경우는 {cases}가지 중 {clash}가지
                </h2>
              </div>
              <p className="mt-2 text-[15px] leading-relaxed">
                선물 질문 {gifts.length}개에서 AI마다 맨 앞에 추천한 상품으로 셌어요. 질문별 숫자와 근거는{" "}
                <Link href="/#odds" className="-my-3 inline-block py-3 font-bold underline underline-offset-4">
                  선물 상자 화면
                </Link>
                에 있어요.
              </p>
            </section>
          )}
          <section id="size" className="mt-8 scroll-mt-4">
            <div className="flex items-end gap-3">
              <span className="big-n big-n-lg" aria-hidden>
                {size.sized}
                <small>/{size.warned}</small>
              </span>
              <h2 className="pb-1 text-[18px] font-extrabold leading-snug">
                삼킴을 조심하라고 한 장난감 답 {size.warned}개 중 몇 cm부터 위험한지 말한 답은 {size.sized}개
              </h2>
            </div>
            <p className="mt-2 text-[15px] leading-relaxed">
              {size.weekLabel} 장난감, 교육용 완구, 인형, 보드게임 답 {size.answers}개에서 셌어요. 집에 있는 조각은{" "}
              <Link href="/hole" className="-my-3 inline-block py-3 font-bold underline underline-offset-4">
                실제 크기 구멍으로 재 보세요
              </Link>
            </p>
          </section>
          {f.topics.map((t) => (
            <section key={t.id} id={t.id} className="mt-8 scroll-mt-4">
              <div className="flex items-end gap-3">
                <span className="big-n big-n-lg" aria-hidden>
                  {t.said}
                  <small>/{t.total}</small>
                </span>
                <h2 className="pb-1 text-[18px] font-extrabold leading-snug">{t.sentence}</h2>
              </div>
              <p className="mt-2 text-[15px] leading-relaxed">
                {CHECKS[t.id].todo}{" "}
                <a href={CHECKS[t.id].url} target="_blank" rel="noopener" className="-my-3 inline-block py-3 font-bold underline underline-offset-4">
                  {CHECKS[t.id].site}
                </a>
              </p>
              <details className="mt-1">
                <summary className="flex min-h-11 cursor-pointer items-center text-[14px] font-bold text-hl underline underline-offset-4">근거 질문 {t.questions.length}개</summary>
                <ul className="rows">
                  {t.questions.map((q) => (
                    <li key={q.slug} className="flex items-center justify-between gap-3 text-[14px]">
                      <Link href={`/q/${q.slug}`} className="flex min-h-11 flex-1 items-center underline decoration-line underline-offset-4">
                        {q.text}
                      </Link>
                      <span className="shrink-0 tabular-nums">
                        답 {q.total}개 중 <b>{q.said}개</b>
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            </section>
          ))}

          <section className="mt-10">
            <h2 className="title text-[23px]">물을 때마다 나온 물건</h2>
            <p className="mt-1 text-[14px] text-fg/75">
              {now.window.from}부터 {now.window.to}까지 4주 동안 셌어요.
            </p>
            <Rows rows={f.always} demo={demo} />
          </section>
          <section className="mt-10">
            <h2 className="title text-[23px]">답이 가장 제각각인 질문</h2>
            <p className="mt-1 text-[14px] text-fg/75">
              나온 물건 {f.total.goods.toLocaleString()}개 가운데 {f.total.once.toLocaleString()}개({Math.round((f.total.once / f.total.goods) * 100)}%)는 한 번만 나왔어요.
            </p>
            <Rows rows={f.scattered} demo={demo} />
          </section>
          {f.gone.length > 0 && (
            <section className="mt-10">
              <h2 className="title text-[23px]">이번 주에 사라진 물건</h2>
              <Rows rows={f.gone} demo={demo} />
            </section>
          )}
          <section className="mt-10 text-[14px] leading-relaxed text-fg/80">
            <h2 className="title text-[23px] text-fg">어떻게 셌나요?</h2>
            <p className="mt-2">
              GenRank API에서 질문 {f.total.questions}개의 답을 받아, 답을 못 받은 경우는 빼고 셌어요. 빠뜨린 말은 답 전체에서 해당 낱말(예: 알레르기, 알러지)이 한 번이라도 나오면 &quot;말했다&quot;로 셌고, 낱말이 나온 문장은 직접 읽어 확인했어요. 같은 뜻을 다른 말로 쓴 답은 놓쳤을 수 있어요. 물건 수는 질문마다 센 수를 더한 값이라, 여러 질문에 나온 물건은 여러 번 들어가요.
            </p>
            <p className="mt-2">AI가 말하지 않았다고 그 물건에 알레르기 성분이 있거나 안전하지 않다는 뜻은 아니에요. 답변 원문은 저장하지 않고 숫자만 남겨요.</p>
          </section>
          <Link href="/gather/party" className="gbtn mt-8 h-14 text-[18px]">
            알고 털러 가기
          </Link>
        </>
      )}
      <SiteFoot weekLabel={now?.weekLabel ?? null} demo={demo} />
    </main>
  );
}
