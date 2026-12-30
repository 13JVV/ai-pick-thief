// 조각 재기: 휴대폰 화면의 실제 크기 구멍으로 장난감 조각이 아기 입에 들어가는지 재 본다.
import type { Metadata } from "next";
import Link from "next/link";
import { Thief } from "@/app/_components/Thief";
import { GenRankLink, NoData, SiteFoot, SiteHead } from "@/app/_components/Site";
import { genrankCategoryUrl, genrankQuestionUrl } from "@/lib/genrank/config";
import { DUPLO, HOLE_MM, sizeFact, toysToCheck } from "@/lib/hole";
import { loadAnswers } from "@/lib/server/snapshot-service";
import { Hole } from "@/app/_hole/Hole";
import s from "@/app/_hole/hole.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "이 장난감, 아기 입에 들어갈까? | AI 픽 도둑",
  description: "휴대폰 화면에 아기가 삼킬 수 있는 크기의 구멍을 실제 크기로 띄워요. AI가 추천한 장난감 조각이나 500원 동전을 올려 보세요. 설치와 가입이 없어요.",
  alternates: { canonical: "/hole" },
};

export default async function HolePage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const [{ now }, { q }] = await Promise.all([loadAnswers(), searchParams]);
  const F = sizeFact(now);
  const asks = now ? toysToCheck(now) : [];
  const demo = now?.source === "demo";
  return (
    <main className="flex min-h-dvh flex-col text-fg">
      {now && asks.length ? (
        <Hole asks={asks} weekLabel={now.weekLabel} demo={demo} head={<SiteHead />} start={Math.max(0, asks.findIndex((a) => a.slug === q))} />
      ) : (
        <div className="mx-auto w-full max-w-md px-4 pt-1">
          <SiteHead />
          <NoData />
        </div>
      )}

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-8">
        <section className="pt-12">
          <h2 className="title text-[30px] leading-[1.25]">
            조심하라는 답은 <span className="text-hl">{F.warned}개</span>,
            <br />
            크기를 알려 준 답은 <span className="text-hl">{F.sized}개</span>
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-fg/80">
            {F.weekLabel} 장난감, 교육용 완구, 인형, 보드게임 질문 {F.questions}개에 여러 AI가 한 답 {F.answers}개를 세었어요. 삼킴이나 작은 부품을 말한 답이 {F.warned}개였고, 그중 몇 cm부터 위험한지 {F.sized ? `말한 답은 ${F.sized}개였어요.` : "말한 답은 없었어요."}
          </p>
          <GenRankLink href={genrankCategoryUrl("products-baby-toys")} className="text-[14px] font-bold">
            GenRank: 장난감 카테고리
          </GenRankLink>
        </section>

        <section className="pt-10">
          <h2 className="title text-[26px]">돌 아기한테 듀플로, 줘도 될까?</h2>
          <div className="mt-4 space-y-3">
            <div>
              <p className="mb-1 text-[13px] font-bold">Gemini</p>
              <p className={s.say}>돌부터 두 돌 아기에게 권했어요</p>
            </div>
            <div>
              <p className="mb-1 text-right text-[13px] font-bold">ChatGPT</p>
              <p className={s.say} data-right>
                18개월부터 쓰는 제품이니 기다리라고 했어요
              </p>
            </div>
          </div>
          <p className="mt-4 text-[15px] leading-relaxed text-fg/80">레고 공식 화면의 듀플로 상자에는 한 살 반부터라고 적혀 있어요. {DUPLO.weekLabel} 답을 줄여 적었어요.</p>
          <p className="flex flex-wrap gap-x-4 text-[14px] font-bold">
            <GenRankLink href={genrankQuestionUrl(DUPLO.slug)}>GenRank: {DUPLO.text}</GenRankLink>
            <GenRankLink href="https://www.lego.com/ko-kr/product/deluxe-brick-box-10914">레고 공식 제품 화면</GenRankLink>
          </p>
        </section>

        {asks.length > 0 && (
          <section className="pt-10">
            <h2 className="title text-[26px]">AI가 추천한 장난감</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-fg/80">
              4주 동안 같은 질문을 여러 번 했을 때 가장 많이 나온 답이에요. {now?.weekLabel} {demo ? "데모 데이터" : "GenRank"} 기준이에요.
            </p>
            <ul className={`mt-1 ${s.lines}`} data-testid="asks">
              {asks.map((a) => (
                <li key={a.slug}>
                  <Link href={`/q/${a.slug}`} className="flex min-h-[64px] items-center gap-3 py-2">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] text-fg/80 underline decoration-line underline-offset-4">{a.text}</span>
                      <b className="text-[16px]">{a.toys[0].name}</b>
                    </span>
                    <span className="shrink-0 text-[13px]">
                      {a.asks}번 중 <b>{a.toys[0].n}번</b>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="pt-10">
          <h2 className="title text-[26px]">이렇게 재요</h2>
          <ul className={`mt-2 text-[15px] leading-relaxed ${s.lines}`}>
            <li className="py-3">
              <b>조각은 {HOLE_MM.part}mm</b>
              <br />세 살 미만 장난감의 작은 부품을 거르는 미국 시험 원통의 지름이에요.
            </li>
            <li className="py-3">
              <b>둥근 공은 {HOLE_MM.ball}mm</b>
              <br />공은 더 큰 구멍으로 봐요. 미국 공 시험의 구멍 지름이에요.
            </li>
            <li className="py-3">
              <b>화면은 납작해요</b>
              <br />진짜 시험 원통을 대신하지 못하니 치울 조각을 찾는 데만 쓰세요. 연필처럼 길쭉한 조각은 진짜 시험보다 엄하게 나올 수 있어요. 제품에 적힌 사용 연령을 꼭 함께 확인하세요.
            </li>
          </ul>
          <p className="flex flex-wrap gap-x-4 text-[14px] font-bold">
            <GenRankLink href="https://www.law.cornell.edu/cfr/text/16/1501.4">작은 부품 시험 원문</GenRankLink>
            <GenRankLink href="https://www.law.cornell.edu/cfr/text/16/1500.18">공 시험 원문</GenRankLink>
          </p>
        </section>

        <section className="pt-10">
          <div className="flex items-end justify-between gap-3">
            <h2 className="title pb-2 text-[26px]">도둑이 하는 다른 일</h2>
            <Thief size={64} />
          </div>
          <ul className={s.lines}>
            {[
              ["/", "이 선물, AI가 골랐지?", "내 선물이 다른 사람과 겹치는지 상자를 열어 봐요"],
              ["/gather/gift", "조카 선물 고르기", "AI 답에서 장난감, 인형, 책을 하나씩 훔쳐 후보를 만들어요"],
              ["/gather/party", "모임 장보기", "과자와 음료를 훔쳐 장보기 목록을 만들어요"],
              ["/facts", "이번 주 발견", "AI 답이 빠뜨린 것을 세어 봤어요"],
              ["/tycoon", "내 가게 키우기", "훔친 물건을 진열하고 매주 바뀌는 순위로 키워요"],
            ].map(([href, name, text]) => (
              <li key={href}>
                <Link href={href} className="flex min-h-[64px] flex-col justify-center py-2">
                  <b className="text-[16px] underline decoration-line underline-offset-4">{name}</b>
                  <span className="text-[14px] text-fg/80">{text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <SiteFoot weekLabel={now?.weekLabel ?? null} demo={demo} />
      </div>
    </main>
  );
}
