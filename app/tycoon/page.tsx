import type { Metadata } from "next";
import Link from "next/link";
import { BrandCharacter } from "@/app/_components/BrandCharacter";
import { GameIcon, type IconName } from "@/app/_components/GameIcon";
import { Logo } from "@/app/_components/Logo";
import { DISCLAIMER, SourceLine } from "@/app/_components/Source";
import { StartButton } from "@/app/_components/StartButton";
import { AI_SERVICES } from "@/lib/genrank/config";
import { dataStatus, loadSnapshot } from "@/lib/server/snapshot-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "내 가게 키우기: 매주 바뀌는 AI 순위 타이쿤 | AI 픽 도둑",
  description: "AI 6곳이 이번 주 추천한 브랜드를 사고 훔쳐 내 가게를 키우는 웹 타이쿤. 순위가 바뀌는 주마다 내 브랜드의 등급과 수입이 바뀌어요.",
  alternates: { canonical: "/tycoon" },
};

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "base", title: "사서 모으고", text: "컨베이어에 흐르는 브랜드를 코인으로 사서 진열해요. 1초마다 코인이 쌓여요." },
  { icon: "raid", title: "털어 오고", text: "AI 창고 6곳과 친구 기지에서 비싼 브랜드를 훔쳐 와요. 들고 뛰면 느려져요!" },
  { icon: "defense", title: "지키고", text: "방어물을 놓아 내 기지를 지켜요. 100만 코인이 되면 환생해서 더 강해져요." },
  { icon: "tv", title: "매주 뒤집혀요", text: "GenRank 순위가 바뀌는 날, 내 브랜드 등급도 실제 순위대로 바뀌어요." },
];

export default async function Tycoon() {
  const [status, { snap }] = await Promise.all([dataStatus(), loadSnapshot()]);
  const mythics = snap ? snap.categories.map((c) => ({ c, b: c.brands[0] })).filter((x) => x.b).slice(0, 16) : [];
  const show = mythics.filter((x) => x.b.traits.length).slice(0, 3);
  const rising = snap
    ? snap.categories
        .flatMap((c) => c.brands.filter((b) => b.rank <= 10 && b.traits.includes("rising")).map((b) => ({ c, b })))
        .sort((a, b) => (b.b.previousRank ?? 0) - b.b.rank - ((a.b.previousRank ?? 0) - a.b.rank))
        .slice(0, 1)[0]
    : null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-10 pt-5 text-fg">
      <h1>
        <Logo className="mx-auto w-[min(270px,72vw)]" />
      </h1>
      <p className="mt-3 text-center text-[19px] font-extrabold leading-snug">
        <b className="text-hl">AI 6곳이 이번 주 추천한 브랜드</b>를 훔쳐
        <br />내 가게를 키우는 게임
      </p>

      {status.source === "none" ? (
        <p className="mt-5 text-center text-sm text-fg/75">이번 주 AI 추천 데이터를 불러오는 중이에요. 잠시 후 다시 열어 주세요.</p>
      ) : (
        <section className="mt-5" aria-label="이번 주 카테고리 1위">
          <div className="shop-wall relative rounded-t-lg rounded-b-[14px] pb-2">
            <div className="awning awning-fit" aria-hidden />
            <p className="mt-1 text-center text-[13px] font-bold text-fg/75">이번 주 카테고리 1위, 신화 등급</p>
            <ul className="mt-2 grid grid-cols-3">
              {(show.length ? show : mythics.slice(0, 3)).map(({ c, b }, i) => (
                <li key={b.key} className="flex flex-col items-center px-1 text-center">
                  <span className="relative z-[1] -mb-2.5">
                    <BrandCharacter category={c.key} name={b.name} color={c.color} rarity="mythic" size={74} seed={i} animate />
                  </span>
                  <span className="pedestal" />
                  <span className="mt-2 line-clamp-1 text-[14px] font-black">{b.name}</span>
                  <span className="text-[12px] text-fg/75">{c.label}</span>
                </li>
              ))}
            </ul>
          </div>
          {rising && (
            <p className="mt-3 flex items-center justify-center gap-1 text-[13px]">
              <GameIcon name="flame" size={20} />
              <span>
                <b>{rising.b.name}</b> {rising.b.previousRank}위에서 {rising.b.rank}위로 급상승
              </span>
            </p>
          )}
        </section>
      )}

      <div className="mt-1">
        <StartButton href="/play" label="바로 시작" tag="가입 없음" />
      </div>
      <p className="mt-5 text-center text-[13px] text-fg/75">설치, 결제, 광고, 채팅이 없고 휴대폰과 PC에서 모두 돼요</p>

      <ol className="mt-9 space-y-5">
        {STEPS.map((s, i) => (
          <li key={s.icon} className={`flex items-center gap-4 ${i % 2 ? "flex-row-reverse text-right" : ""}`}>
            <GameIcon name={s.icon} size={62} className={i % 2 ? "rotate-6" : "-rotate-6"} />
            <span>
              <b className="block text-[18px] font-black text-hl">{s.title}</b>
              <span className="text-[14px] leading-relaxed text-fg/75">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>

      <footer className="mt-auto space-y-1 pt-10 text-fg/75">
        <p className="pb-3 text-[13px] leading-relaxed">
          캐릭터의 등급과 수입은 {AI_SERVICES.map((a) => a.label).join(", ")}에 매주 물어본 실제 추천 결과(GenRank.com)로 정해져요.
        </p>
        <SourceLine weekLabel={status.weekLabel} demo={status.source === "demo"} />
        <p className="text-xs">{DISCLAIMER}</p>
        <p className="text-xs">
          <Link href="/about" className="inline-flex min-h-11 items-center underline underline-offset-2">
            데이터 사용, AI 도구 공개, 출처 안내
          </Link>
          <Link href="/gather/party" className="ml-4 inline-flex min-h-11 items-center underline underline-offset-2">
            모임 털이로 가기
          </Link>
        </p>
      </footer>
    </main>
  );
}
