// 첫 화면과 종류별 화면의 틀: 위는 놀이, 아래는 방법과 근거
import Link from "next/link";
import { GenRankLink, NoData, SiteFoot, SiteHead } from "@/app/_components/Site";
import { genrankQuestionUrl } from "@/lib/genrank/config";
import { askFact } from "@/lib/gift";
import { KIND, SIZE, aiPicks, kindPicks } from "@/lib/keep";
import { loadAnswers } from "@/lib/server/snapshot-service";
import { GiftArt, tones } from "./GiftArt";
import { Keep } from "./Keep";
import { Mine } from "./Mine";

const STEPS = [
  ["숨겨요", "살까 말까 하는 선물을 적으면 이번 주 AI 추천 다섯 개 사이에 섞여요."],
  ["보내요", "받을 사람은 도둑에게 덜 아까운 것부터 내주고 하나만 지켜요."],
  ["나만 봐요", "내 선물이 몇 번째까지 남았는지는 숨긴 사람에게만 보여요."],
];

export async function KeepHome({ kind }: { kind?: string }) {
  const { now } = await loadAnswers();
  const gifts = now?.gifts ?? [];
  const ask = kind ? gifts.find((g) => g.slug === kind) : undefined;
  const picks = kind ? (ask ? kindPicks(ask, SIZE) : []) : aiPicks(gifts, "엄마", SIZE);
  const demo = now?.source === "demo";
  const f = askFact(gifts);
  const tone = tones(picks);
  const kinds = gifts.filter((g) => KIND[g.slug] && g.slug !== kind && kindPicks(g, SIZE).length === SIZE);
  return (
    <main className="flex min-h-dvh flex-col text-fg">
      {now && picks.length === SIZE ? (
        <Keep picks={picks} weekLabel={now.weekLabel} demo={demo} head={<SiteHead />} kind={kind} />
      ) : (
        <div className="mx-auto w-full max-w-md px-4 pt-1">
          <SiteHead />
          <NoData />
        </div>
      )}
      <div className="mx-auto w-full max-w-md px-5 pb-8">
        <Mine />
        {f.all > 0 && (
          <section className="pt-9" id="why">
            <h2 className="title text-[26px] leading-tight">AI는 엄마 말고 나한테 물어요</h2>
            <div className="mt-3 flex items-end gap-3">
              <span className="big-n big-n-lg" aria-hidden>
                {f.askedMe}
                <small>/{f.all}</small>
              </span>
              <p className="pb-1 text-[16px] font-bold leading-snug">
                선물 추천 답 {f.all}개 중 {f.askedMe}개가 주는 사람에게 예산이나 취향을 더 알려 달라고 했어요
              </p>
            </div>
            <p className="mt-3 text-[15.5px] leading-relaxed">
              {f.askThem === 0 ? "받을 사람에게 직접 물어보거나 고르게 하라는 답은 하나도 없었어요." : `받을 사람에게 직접 물어보거나 고르게 하라는 답은 ${f.askThem}개뿐이었어요.`} 그래서 대놓고 묻지 않고 알아내는 길을 만들었어요.{" "}
              <Link href="/facts#ask" className="-my-3 inline-block py-3 font-bold underline underline-offset-4">
                어느 답인지 보기
              </Link>
            </p>
          </section>
        )}
        <section className="pt-9">
          <h2 className="title text-[26px]">이렇게 떠봐요</h2>
          <ol className="rows mt-1">
            {STEPS.map(([name, text]) => (
              <li key={name} className="py-3 text-[15.5px] leading-relaxed">
                <b className="text-[17px]">{name}</b>
                <br />
                {text}
              </li>
            ))}
          </ol>
          <p className="mt-2 text-[15px] leading-relaxed text-fg/85">형제가 있으면 불러서 같이 숨길 수 있어요. 서로 뭘 숨겼는지는 안 보이고, 똑같은 선물일 때만 알려 줘요.</p>
        </section>
        {picks.length > 0 && now && (
          <section className="pt-9" id="picks">
            <h2 className="title text-[26px]">진열장에 놓인 것</h2>
            <p className="mt-1 text-[15px] leading-relaxed text-fg/85">
              {now.weekLabel}에 AI가 {kind ? "답에서 많이 말한" : "맨 앞에 가장 많이 추천한"} 상품이에요. 품질이나 판매 순위는 아니에요.
            </p>
            <ul className="rows mt-1">
              {picks.map((p, i) => (
                <li key={p.slug} className="flex min-h-[64px] items-center gap-3 py-2">
                  <GiftArt art={p.art} tone={tone[i]} size={40} />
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
            <ul className="mt-3 grid grid-cols-3 gap-2">
              {kinds.map((g) => (
                <li key={g.slug}>
                  <Link href={`/gift/${g.slug}`} className="flex h-[92px] flex-col items-center justify-center gap-1.5 rounded-[10px] border-[2.5px] border-line text-[15px] font-bold">
                    <GiftArt art={KIND[g.slug].art} size={40} />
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
