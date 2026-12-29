// 시험판: 휴대폰 화면의 실제 크기 구멍으로 장난감 조각이 아기 입에 들어가는지 보기.
// 정식 화면으로 정하기 전이라 검색과 첫 화면에는 내놓지 않는다.
import type { Metadata } from "next";
import { GenRankLink, NoData, SiteFoot, SiteHead } from "@/app/_components/Site";
import { genrankCategoryUrl, genrankQuestionUrl } from "@/lib/genrank/config";
import { HOLE_MM, SIZE_FACT as F, toysToCheck } from "@/lib/hole";
import { loadAnswers } from "@/lib/server/snapshot-service";
import { Hole } from "./Hole";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "이 장난감, 아기 입에 들어갈까? | AI 픽 도둑",
  description: "휴대폰 화면에 아기가 삼킬 수 있는 크기의 구멍을 실제 크기로 띄워요. AI가 추천한 장난감 조각을 올려 보세요.",
  alternates: { canonical: "/hole" },
  robots: { index: false },
};

export default async function HolePage() {
  const { now } = await loadAnswers();
  const asks = now ? toysToCheck(now) : [];
  const demo = now?.source === "demo";
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-8 pt-1 text-fg">
      <SiteHead />
      <h1 className="title mt-3 text-[29px] leading-[1.15]">이 장난감, 아기 입에 들어갈까?</h1>
      <p className="mt-1.5 text-[15px] leading-snug text-fg/80">AI가 추천한 장난감의 작은 조각을 휴대폰에 올려 보세요. 카드로 크기를 맞추면 검은 입이 실제 크기가 돼요.</p>
      {now && asks.length ? <Hole asks={asks} weekLabel={now.weekLabel} demo={demo} /> : <NoData />}

      <section className="mt-10">
        <h2 className="title text-[23px]">조심하라면서 크기는 안 알려 줬어요</h2>
        <div className="mt-3 flex gap-8">
          <p className="text-[14px] font-bold">
            <span className="big-n block">
              {F.warned}
              <small>/{F.answers}</small>
            </span>
            삼킴이나 작은 부품을 말한 답
          </p>
          <p className="text-[14px] font-bold">
            <span className="big-n block">
              {F.sized}
              <small>/{F.warned}</small>
            </span>
            몇 cm부터 위험한지 말한 답
          </p>
        </div>
        <p className="mt-3 text-[14px] leading-relaxed text-fg/80">
          {F.weekLabel} 장난감, 교육용 완구, 인형, 보드게임 질문 {F.questions}개에 여러 AI가 한 답 {F.answers}개를 세었어요.
        </p>
        <GenRankLink href={genrankCategoryUrl("products-baby-toys")} className="text-[14px] font-bold">
          GenRank: 장난감 카테고리
        </GenRankLink>
      </section>

      <section className="mt-8">
        <h2 className="title text-[23px]">같은 블록인데 말이 달랐어요</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-fg/80">
          {F.weekLabel}에 돌 아기 블록을 묻자 Gemini는 레고 듀플로를 돌부터 두 돌 아기에게 권했고, ChatGPT는 18개월부터 쓰는 제품이니 기다리라고 했어요. 레고 공식 화면의 듀플로 상자에는 한 살 반부터라고 적혀 있어요.
        </p>
        <p className="flex flex-wrap gap-x-4 text-[14px] font-bold">
          <GenRankLink href={genrankQuestionUrl(F.duplo.slug)}>GenRank: {F.duplo.text}</GenRankLink>
          <GenRankLink href="https://www.lego.com/ko-kr/product/deluxe-brick-box-10914">레고 공식 제품 화면</GenRankLink>
        </p>
      </section>

      <section className="mt-8 text-[14px] leading-relaxed text-fg/80">
        <h2 className="title text-[23px] text-fg">재는 기준</h2>
        <p className="mt-2">
          지름 {HOLE_MM.part}mm는 세 살 미만 장난감의 작은 부품을 거르는 미국 시험 원통의 지름이에요. 둥근 공은 더 큰 {HOLE_MM.ball}mm 구멍으로 봐요.
        </p>
        <p className="mt-2">화면은 납작해서 진짜 시험 원통을 대신하지 못해요. 치울 조각을 찾는 데만 쓰세요. 연필처럼 길쭉한 조각은 진짜 시험보다 엄하게 나올 수 있어요. 제품에 적힌 사용 연령을 꼭 함께 확인하세요.</p>
        <p className="flex flex-wrap gap-x-4 font-bold">
          <GenRankLink href="https://www.law.cornell.edu/cfr/text/16/1501.4">작은 부품 시험 원문</GenRankLink>
          <GenRankLink href="https://www.law.cornell.edu/cfr/text/16/1500.18">공 시험 원문</GenRankLink>
        </p>
      </section>
      <SiteFoot weekLabel={now?.weekLabel ?? null} demo={demo} />
    </main>
  );
}
