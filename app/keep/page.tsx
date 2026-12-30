// 몰래 떠보기 시험판. 정식 첫 화면이 될 때까지 검색에는 내놓지 않는다.
import type { Metadata } from "next";
import { DISCLAIMER } from "@/app/_components/Source";
import { NoData, SiteHead } from "@/app/_components/Site";
import { SIZE, aiPicks } from "@/lib/keep";
import { loadAnswers } from "@/lib/server/snapshot-service";
import { Keep } from "./Keep";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "하나만 지켜! 선물 몰래 떠보기 | AI 픽 도둑",
  description: "살 선물을 AI 추천 속에 몰래 섞어 보내면, 받을 사람이 무엇을 끝까지 지키는지 나만 알 수 있어요.",
  robots: { index: false },
};

export default async function KeepHome() {
  const { now } = await loadAnswers();
  const picks = aiPicks(now?.gifts ?? [], "엄마", SIZE);
  return (
    <main className="flex min-h-dvh flex-col text-fg">
      {now && picks.length === SIZE ? (
        <Keep picks={picks} weekLabel={now.weekLabel} demo={now.source === "demo"} head={<SiteHead />} />
      ) : (
        <div className="mx-auto w-full max-w-md px-4 pt-1">
          <SiteHead />
          <NoData />
        </div>
      )}
      <p className="mx-auto w-full max-w-md px-5 py-6 text-xs text-fg/80">{DISCLAIMER}</p>
    </main>
  );
}
