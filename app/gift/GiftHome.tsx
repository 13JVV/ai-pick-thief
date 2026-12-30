// 첫 화면과 선물 종류별 화면이 함께 쓰는 본문. 상자 열기, 겹치는 비율, 파티 안내를 서버에서 그린다.
import Link from "next/link";
import { GenRankLink, NoData, SiteFoot, SiteHead } from "@/app/_components/Site";
import { Thief } from "@/app/_components/Thief";
import { genrankBrandUrl, genrankQuestionUrl } from "@/lib/genrank/config";
import { clashOdds, giftDef, topBox } from "@/lib/gift";
import { loadAnswers } from "@/lib/server/snapshot-service";
import { Gift } from "./Gift";

export async function GiftHome({ slug }: { slug?: string }) {
  const { now } = await loadAnswers();
  const asks = now?.gifts ?? [];
  const demo = now?.source === "demo";
  const rows = asks.map((ask) => ({ ask, top: topBox(ask), odds: clashOdds(ask) })).sort((a, b) => b.odds.clash - a.odds.clash || (b.top?.n ?? 0) - (a.top?.n ?? 0));
  const clash = rows.reduce((n, r) => n + r.odds.clash, 0);
  const all = rows.reduce((n, r) => n + r.odds.all, 0);
  return (
    <main className="flex min-h-dvh flex-col text-fg">
      {now && asks.length ? (
        <Gift asks={asks} weekLabel={now.weekLabel} demo={demo} head={<SiteHead />} start={Math.max(0, asks.findIndex((x) => x.slug === slug))} />
      ) : (
        <div className="mx-auto w-full max-w-md px-4 pt-1">
          <SiteHead />
          <NoData />
        </div>
      )}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-8">
        {rows.length > 0 && (
          <section id="odds" className="scroll-mt-2 pt-12" data-testid="odds">
            <h2 className="title text-[29px] leading-[1.25]">
              셋이 따로 AI한테 물어도
              <br />
              <span className="text-hl">100번 중 {Math.round((clash / all) * 100)}번</span>은 겹쳐요
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-fg/80">
              세 사람이 저마다 다른 AI에게 묻고 맨 앞에 추천한 상품을 산다고 해 봤어요. AI 6곳 중 3곳을 고르는 경우를 선물 {rows.length}가지에서 모두 따지면 {all}가지이고, 그중 {clash}가지에서 두 사람 이상이 같은 선물을 들고 와요.
            </p>
            <ol className="lines mt-2">
              {rows.map(({ ask, top, odds }) => (
                <li key={ask.slug} className="flex items-center gap-4" data-tight>
                  <span className="big-n w-[82px] shrink-0 whitespace-nowrap">
                    {Math.round((odds.clash / odds.all) * 100)}
                    <small>%</small>
                  </span>
                  <span className="min-w-0 flex-1">
                    <Link href={`/gift/${ask.slug}`} className="inline-flex min-h-11 items-center text-[17px] font-bold underline decoration-line underline-offset-4">
                      {giftDef(ask.slug).label}
                    </Link>
                    <span className="flex flex-wrap items-center gap-x-3 text-[13.5px] leading-snug text-fg/85">
                      {top && top.n > 1 ? (
                        <>
                          <span>
                            {top.of}곳 중 {top.n}곳이
                          </span>
                          {demo ? <b>{top.item.name}</b> : <GenRankLink href={genrankBrandUrl(top.item.slug)}>{top.item.name}</GenRankLink>}
                        </>
                      ) : (
                        <span>맨 앞 추천이 모두 달라요</span>
                      )}
                      <GenRankLink href={genrankQuestionUrl(ask.slug)}>질문 보기</GenRankLink>
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-[13.5px] leading-relaxed text-fg/80">
              {now?.weekLabel} 답 기준이에요. 선물로 자주 찾는 질문 {rows.length}개를 골라 센 값이라, 모든 선물이 이만큼 겹친다는 뜻은 아니에요. 실제로는 맨 앞 추천을 사지 않는 사람도 많아요.
            </p>
          </section>
        )}

        <section className="pt-12">
          <div className="flex items-end justify-between gap-3">
            <h2 className="title pb-1 text-[27px] leading-tight">
              진짜 손님이 오면
              <br />더 재밌어요
            </h2>
            <Thief size={78} carrying />
          </div>
          <ol className="lines mt-2 text-[15px] leading-relaxed">
            <li>
              <b>자리 이름을 정하고 링크를 보내요</b>
              <br />
              엄마 생신을 앞둔 형제끼리, 집들이에 가는 친구끼리 써요.
            </li>
            <li>
              <b>저마다 이름과 선물을 적어요</b>
              <br />뭘 샀는지는 아무에게도 안 보여요.
            </li>
            <li>
              <b>겹치면 나중에 적은 사람만 알아요</b>
              <br />
              선물이 두 개 되기 전에 한 사람만 바꾸면 돼요.
            </li>
          </ol>
          <Link href="/party" className="gbtn mt-4 h-14 w-full text-[19px]">
            파티 열기
          </Link>
        </section>

        <section className="pt-12">
          <h2 className="title text-[24px]">어떻게 견주나요?</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-fg/80">
            상자에는 AI가 답에서 맨 앞에 추천한 상품이 들어 있어요. 앞의 세 자리에 상품 이름이 없으면 이름표 없는 상자로 둬요. 적은 이름과 표기가 많이 다르면 못 찾을 수 있어요. 안 겹친다고 더 좋은 선물이라는 뜻은 아니에요.
          </p>
        </section>

        <section className="pt-12">
          <h2 className="title text-[24px]">도둑이 하는 다른 일</h2>
          <ul className="lines mt-1">
            {[
              ["/hole", "장난감 조각 재기", "휴대폰 화면에 실제 크기 구멍을 띄워, 아기가 삼킬 크기인지 재요"],
              ["/gather/party", "모임 장보기", "과자와 음료를 훔쳐 장보기 목록을 만들어요"],
              ["/facts", "이번 주 발견", "AI 답이 빠뜨린 것을 세어 봤어요"],
              ["/tycoon", "내 가게 키우기", "훔친 물건을 진열하고 매주 바뀌는 순위로 키워요"],
            ].map(([href, name, text]) => (
              <li key={href} data-tight>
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
