import Link from "next/link";
import { BrandCharacter, RarityBadge } from "./_components/BrandCharacter";
import { DISCLAIMER, SourceLine } from "./_components/Source";
import { AI_SERVICES } from "@/lib/genrank/config";
import { TRAIT } from "@/lib/economy/constants";
import { dataStatus, loadSnapshot } from "@/lib/server/snapshot-service";

export const dynamic = "force-dynamic";

export default async function Home() {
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
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-10 pt-8 text-white">
      <p className="text-sm font-semibold text-amber-300">브랜드 훔치기 타이쿤</p>
      <h1 className="mt-1 text-[40px] font-black leading-tight tracking-tight">
        AI 픽 도둑
      </h1>
      <p className="mt-3 text-lg leading-relaxed text-white/90">
        <b className="text-amber-300">AI 6곳이 이번 주 추천한 브랜드</b>를 훔쳐 내 가게를 키우는 게임
      </p>
      <p className="mt-2 text-sm leading-relaxed text-white/70">
        {AI_SERVICES.map((a) => a.label).join(" · ")}에 매주 물어본 실제 추천 결과(GenRank.com)로 캐릭터의 등급과 수입이 정해져요. 데이터가 바뀌면 게임 판도도 바뀌어요.
      </p>

      <div className="mt-6 rounded-3xl bg-white/10 p-4">
        {status.source === "none" ? (
          <p className="text-sm text-white/80">이번 주 AI 추천 데이터를 불러오는 중이에요. 잠시 후 다시 열어 주세요.</p>
        ) : (
          <>
            <p className="text-sm font-bold text-white/90">이번 주 카테고리 1위 = 신화 등급</p>
            <ul className="mt-3 grid grid-cols-3 gap-2">
              {(show.length ? show : mythics.slice(0, 3)).map(({ c, b }, i) => (
                <li key={b.key} className="flex flex-col items-center rounded-2xl bg-white/10 px-1 py-2 text-center">
                  <BrandCharacter category={c.key} name={b.name} color={c.color} rarity="mythic" size={60} seed={i} animate />
                  <span className="mt-1 line-clamp-1 text-[13px] font-bold">{b.name}</span>
                  <span className="text-[11px] text-white/60">{c.label}</span>
                  <span className="mt-0.5 text-[11px]">{b.traits.map((t) => TRAIT[t].badge).join(" ")}</span>
                </li>
              ))}
            </ul>
            {rising && (
              <p className="mt-3 text-[13px] text-white/80">
                🔥 급상승: <b>{rising.b.name}</b>({rising.c.label}) 지난주 {rising.b.previousRank}위 → 이번 주 {rising.b.rank}위 <RarityBadge rarity={rising.b.rarity} />
              </p>
            )}
          </>
        )}
      </div>

      <Link
        href="/play"
        className="mt-6 flex h-16 items-center justify-center rounded-2xl bg-amber-400 text-xl font-black text-ink shadow-[0_6px_0_#b45309] active:translate-y-1 active:shadow-[0_2px_0_#b45309]"
      >
        바로 시작 (가입 없음)
      </Link>
      <p className="mt-2 text-center text-xs text-white/60">설치·결제·광고·채팅 없음 · 휴대폰과 PC 모두</p>

      <ol className="mt-8 space-y-3 text-[15px] text-white/85">
        <li>① 컨베이어에 흐르는 브랜드를 코인으로 사서 기지에 둬요. 1초마다 코인이 쌓여요.</li>
        <li>② AI 창고 6곳과 친구 기지를 털어 비싼 브랜드를 훔쳐 와요. 들고 뛰면 느려져요!</li>
        <li>③ 방어물을 놓아 내 기지를 지키고, 100만 코인이 되면 환생해서 더 강해져요.</li>
        <li>④ 매주 GenRank 순위가 바뀌는 날, 내 브랜드 등급도 실제 순위대로 바뀌어요.</li>
      </ol>

      <footer className="mt-auto space-y-1 pt-10 text-white/60">
        <SourceLine weekLabel={status.weekLabel} demo={status.source === "demo"} />
        <p className="text-xs">{DISCLAIMER}</p>
        <p className="text-xs">
          <Link href="/about" className="underline underline-offset-2">
            데이터 사용·AI 도구 공개·출처 안내
          </Link>
        </p>
      </footer>
    </main>
  );
}
