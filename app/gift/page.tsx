// 시험판: 내 선물이 AI 6곳의 맨 앞 추천과 겹치는지 상자를 열어 본다. 정식 화면으로 정하기 전이라 검색과 첫 화면에는 내놓지 않는다.
import type { Metadata } from "next";
import { GenRankLink, NoData, SiteFoot, SiteHead } from "@/app/_components/Site";
import { genrankQuestionUrl } from "@/lib/genrank/config";
import { giftDef, topBox } from "@/lib/gift";
import { loadAnswers } from "@/lib/server/snapshot-service";
import { Gift } from "./Gift";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "이 선물, AI가 골랐지? | AI 픽 도둑",
  description: "내가 고른 선물을 적고 초인종을 누르세요. AI에게 물어보고 온 손님 6명과 겹쳤는지 상자를 열어 보여 줘요.",
  alternates: { canonical: "/gift" },
  robots: { index: false },
};

export default async function GiftPage({ searchParams }: { searchParams: Promise<{ a?: string | string[] }> }) {
  const [{ now }, { a }] = await Promise.all([loadAnswers(), searchParams]);
  const asks = now?.gifts ?? [];
  const demo = now?.source === "demo";
  const tops = asks
    .map((x) => ({ ask: x, top: topBox(x) }))
    .filter((x) => x.top && x.top.n > 1)
    .sort((x, y) => y.top!.n - x.top!.n);
  return (
    <main className="flex min-h-dvh flex-col text-fg">
      {now && asks.length ? (
        <Gift asks={asks} weekLabel={now.weekLabel} demo={demo} head={<SiteHead />} start={Math.max(0, asks.findIndex((x) => x.slug === a))} />
      ) : (
        <div className="mx-auto w-full max-w-md px-4 pt-1">
          <SiteHead />
          <NoData />
        </div>
      )}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-8">
        {tops.length > 0 && (
          <section className="pt-12">
            <h2 className="title text-[28px] leading-tight">이번 주 제일 뻔한 선물</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-fg/80">같은 질문에 AI 6곳이 맨 앞에 추천한 상품을 세었어요. {now?.weekLabel} 답이에요.</p>
            <ol className="mt-3">
              {tops.map(({ ask, top }) => (
                <li key={ask.slug} className="flex items-center gap-4 border-b-[1.5px] border-line py-2">
                  <span className="big-n w-[62px] shrink-0">
                    {top!.n}
                    <small>/{top!.of}</small>
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block text-[17px] leading-snug">{top!.item.name}</b>
                    <GenRankLink href={genrankQuestionUrl(ask.slug)} className="text-[13.5px]">
                      {ask.text}
                    </GenRankLink>
                  </span>
                  <span className="sr-only">{giftDef(ask.slug).label}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
        <section className="pt-10">
          <h2 className="title text-[24px]">어떻게 견주나요?</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-fg/80">
            상자에는 AI가 답에서 맨 앞에 추천한 상품이 들어 있어요. 앞의 세 자리에 상품 이름이 없으면 이름표 없는 상자로 둬요. 적은 이름과 표기가 다르면 못 찾을 수 있어요. 안 겹친다고 더 좋은 선물이라는 뜻은 아니에요.
          </p>
        </section>
        <SiteFoot weekLabel={now?.weekLabel ?? null} demo={demo} />
      </div>
    </main>
  );
}
