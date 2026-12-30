// 첫 화면과 종류별 화면의 틀: 위는 놀이, 아래는 방법과 근거
import Link from "next/link";
import { GenRankLink, NoData, SiteFoot, SiteHead } from "@/app/_components/Site";
import { genrankQuestionUrl } from "@/lib/genrank/config";
import { askFact, sureFact } from "@/lib/gift";
import { KIND, SIZE, aiPicks, isLate, kindPicks, type Who } from "@/lib/keep";
import { loadAnswers } from "@/lib/server/snapshot-service";
import { AskList } from "./AskList";
import { Birthday } from "./Birthday";
import { Example } from "./Example";
import { GiftArt, tones } from "./GiftArt";
import { Keep } from "./Keep";
import s from "./keep.module.css";
import { Mine } from "./Mine";
import { Sure, sureTitle } from "./Sure";

export async function KeepHome({ kind, start }: { kind?: string; start?: Who }) {
  const { now } = await loadAnswers();
  const gifts = now?.gifts ?? [];
  const ask = kind ? gifts.find((g) => g.slug === kind) : undefined;
  const picks = kind ? (ask ? kindPicks(ask, SIZE) : []) : aiPicks(gifts, "엄마", SIZE);
  const demo = now?.source === "demo";
  const f = askFact(gifts);
  const sure = sureFact(gifts);
  const more = kind ? (ask ? kindPicks(ask, SIZE + 1) : []) : aiPicks(gifts, "엄마", SIZE + 1);
  const tone = tones(picks);
  const kinds = gifts.filter((g) => KIND[g.slug] && g.slug !== kind && kindPicks(g, SIZE).length === SIZE);
  return (
    <main className="flex min-h-dvh flex-col text-fg">
      {now && picks.length === SIZE ? (
        <Keep key={start ?? ""} start={start} picks={picks} weekLabel={now.weekLabel} demo={demo} head={<SiteHead />} kind={kind} />
      ) : (
        <div className="mx-auto w-full max-w-md px-4 pt-1">
          <SiteHead />
          <NoData />
        </div>
      )}
      <div className="mx-auto w-full max-w-md px-5 pb-8 min-[900px]:max-w-[50rem]">
        {now && !demo && isLate(now.syncedAt) && (
          <p className="mt-6 text-[15px] font-bold leading-relaxed" role="status" data-testid="late">
            GenRank에서 새 주 답을 받지 못해 {now.weekLabel} 추천을 그대로 쓰고 있어요.
          </p>
        )}
        <Mine />
        {now && (sure.best || f.all > 0) && (
          <section className="pt-9" id="why">
            <h2 className="title text-[26px] leading-tight">{sure.best ? sureTitle(sure.best) : "AI는 받을 사람 말고 나한테 물어요"}</h2>
            <Sure fact={sure} weekLabel={now.weekLabel} demo={demo} />
            <div className="mt-5 flex items-end gap-3">
              <span className="big-n big-n-lg" aria-hidden>
                {f.askThem}
                <small>/{f.all}</small>
              </span>
              <p className="pb-1 text-[16px] font-bold leading-snug">
                그런데 받을 사람에게 직접 물어보거나 고르게 하라고 한 답은 {f.askThem === 0 ? "하나도 없었어요" : `${f.askThem}개뿐이었어요`}
              </p>
            </div>
            <p className="mt-3 text-[15.5px] leading-relaxed">
              거꾸로 {f.askedMe}개는 주는 나에게 예산이나 취향을 더 알려 달라고 했어요. 그래서 받을 사람 마음을 안 묻고 알아내는 길을 만들었어요.{" "}
              <Link href="/facts" className="-my-3 inline-block py-3 font-bold underline underline-offset-4">
                다른 발견 보기
              </Link>
            </p>
            <AskList asks={f.asks} demo={demo} />
          </section>
        )}
        {now && picks.length === SIZE && <Example picks={more} kind={kind} weekLabel={now.weekLabel} />}
        <section className="pt-10" id="birthday">
          <h2 className="title text-[26px] leading-tight">생신 2주 전에 알려 드려요</h2>
          <p className="mb-4 mt-1 text-[15.5px] leading-relaxed text-fg/85">음력 생신도 해마다 양력 날짜를 찾아 휴대폰 달력에 담아요. AI 추천은 매주 새로 받으니 그때 가장 최근 추천 사이에 숨기게 돼요.</p>
          <Birthday />
        </section>
        {picks.length > 0 && now && (
          <section className="pt-9" id="picks">
            <h2 className="title text-[26px]">진열장에 놓인 것</h2>
            <p className="mt-1 text-[15px] leading-relaxed text-fg/85">
              {now.weekLabel}에 AI가 {kind ? "답에서 많이 말한" : "맨 앞에 가장 많이 추천한"} 상품이에요. 품질이나 판매 순위는 아니에요.
            </p>
            <ul className="rows mt-1 min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:gap-x-12">
              {picks.map((p, i) => (
                <li key={p.slug} className="flex min-h-[64px] items-center gap-3 py-2">
                  <GiftArt art={p.art} tone={tone[i]} size={44} className={s.tile} />
                  <span className="min-w-0 flex-1 leading-snug">
                    <b className="text-[16px]">{p.name}</b>
                    <br />
                    <span className="text-[14px] text-fg/85">
                      AI {p.of}곳 중 {p.n}곳
                    </span>
                  </span>
                  {!demo && (
                    <GenRankLink href={genrankQuestionUrl(p.ask!)} className="shrink-0 text-[14px]">
                      GenRank 답 보기
                    </GenRankLink>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        {kinds.length > 0 && (
          <section className="pt-9" id="kinds">
            <h2 className="title text-[26px]">살 물건을 정했다면</h2>
            <p className="mt-1 text-[15px] leading-relaxed text-fg/85">같은 종류 여섯 개 중에서 고르게 할 수 있어요.</p>
            <ul className="mt-3 grid grid-cols-3 gap-2 min-[900px]:grid-cols-6">
              {kinds.map((g) => (
                <li key={g.slug}>
                  <Link href={`/gift/${g.slug}`} className="flex h-[92px] flex-col items-center justify-center gap-1.5 rounded-[10px] border-[2.5px] border-line text-[15px] font-bold">
                    <GiftArt art={KIND[g.slug].art} size={44} className={s.tile} />
                    {KIND[g.slug].noun}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="pt-9">
          <h2 className="title text-[26px]">도둑이 하는 다른 일</h2>
          <ul className="rows mt-1">
            {[
              ...(kind ? [["/", "선물 몰래 떠보기", "종류가 다른 선물 여섯 개 중에서 골라요"]] : []),
              ["/hole", "장난감 조각 재기", "집에 있는 조각이 아기 목에 걸릴 크기인지 화면에 대 봐요"],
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
