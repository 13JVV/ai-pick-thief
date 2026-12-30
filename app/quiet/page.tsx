// 시험판: 식구가 자는 밤에 과자 봉지를 소리 안 나게 뜯기. 정식 화면으로 정하기 전이라 검색과 첫 화면에는 내놓지 않는다.
import type { Metadata } from "next";
import Link from "next/link";
import { GenRankLink, NoData, SiteFoot, SiteHead } from "@/app/_components/Site";
import { genrankQuestionUrl } from "@/lib/genrank/config";
import { SOUND_FACT as F, snacksToOpen } from "@/lib/quiet";
import { loadAnswers } from "@/lib/server/snapshot-service";
import { Quiet } from "./Quiet";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "식구 깨우지 말고 과자 뜯기 | AI 픽 도둑",
  description: "휴대폰을 옆에 두고 과자 봉지를 뜯어 보세요. 자는 식구가 깰 만큼 시끄러웠는지 바로 알려 줘요.",
  alternates: { canonical: "/quiet" },
  robots: { index: false },
};

export default async function QuietPage() {
  const { now } = await loadAnswers();
  const snacks = now ? snacksToOpen(now) : [];
  const demo = now?.source === "demo";
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-8 pt-1 text-fg">
      <SiteHead />
      <h1 className="title mt-4 text-[31px] leading-[1.15]">식구 깨우지 말고 과자 뜯기</h1>
      <p className="mt-1.5 text-[15px] leading-snug text-fg/80">휴대폰을 봉지 옆에 두고 뜯어 보세요. 자는 사람이 깰 만큼 시끄러웠는지 바로 보여 줘요.</p>
      {now && snacks.length ? <Quiet snacks={snacks} weekLabel={now.weekLabel} demo={demo} /> : <NoData />}

      <section className="mt-10">
        <h2 className="title text-[23px]">AI는 바삭하다고만 했어요</h2>
        <div className="mt-3 flex gap-8">
          <p className="text-[14px] font-bold">
            <span className="big-n block">
              {F.crispy}
              <small>/{F.answers}</small>
            </span>
            바삭함을 말한 답
          </p>
          <p className="text-[14px] font-bold">
            <span className="big-n block">
              {F.sound}
              <small>/{F.answers}</small>
            </span>
            소리를 말한 답
          </p>
        </div>
        <p className="mt-3 text-[14px] leading-relaxed text-fg/80">
          {F.weekLabel} 과자 질문 {F.questions}개에 AI 6곳이 한 답 {F.answers}개를 세었어요. 사무실에서 먹을 과자를 물어도 소리를 말한 답은 {F.office.answers}개 중 0개였어요.
        </p>
        <GenRankLink href={genrankQuestionUrl(F.office.slug)} className="text-[14px] font-bold">
          GenRank: {F.office.text}
        </GenRankLink>
      </section>

      <section className="mt-8 text-[14px] leading-relaxed text-fg/80">
        <h2 className="title text-[23px] text-fg">재는 방법</h2>
        <p className="mt-2">뜯기 전 2초 동안 방의 평소 소리를 듣고, 그보다 얼마나 커졌는지만 재요. 휴대폰마다 마이크가 달라서 같은 휴대폰으로 잰 기록끼리만 견줄 수 있고, 소음 측정기를 대신하지는 못해요.</p>
        <p className="mt-2">소리는 이 휴대폰 안에서 크기만 계산하고 녹음하거나 보내지 않아요.</p>
        <Link href="/gather/party" className="gbtn gbtn-plain mt-4 h-12 px-5">
          뜯을 과자부터 고르러 가기
        </Link>
      </section>
      <SiteFoot weekLabel={now?.weekLabel ?? null} demo={demo} />
    </main>
  );
}
