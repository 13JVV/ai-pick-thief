"use client";
// 첫 화면과 종류별 화면: 내가 먼저 하나를 지켜 보고, 이어서 내 후보를 섞어 받을 사람에게 보낸다.
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GenRankLink } from "@/app/_components/Site";
import { SourceLine } from "@/app/_components/Source";
import { josa } from "@/lib/client/format";
import { api, myKeeps, rememberKeep, type MyKeep } from "@/lib/client/share";
import { genrankQuestionUrl } from "@/lib/genrank/config";
import { KIND, type KeepItem, type KeepView, type Who } from "@/lib/keep";
import { Hide } from "./Hide";
import s from "./keep.module.css";
import { Shelf } from "./Shelf";

/** 지킨 사람 비율은 이만큼 모인 뒤에만 보여 준다. 몇 명뿐이면 우연과 구분되지 않는다 */
const ENOUGH = 20;

export function Keep({ picks, weekLabel, demo, head, kind, start }: { picks: KeepItem[]; weekLabel: string; demo: boolean; head: React.ReactNode; /** 종류별 화면이면 질문 */ kind?: string; /** 놀이를 건너뛰고 바로 숨기기부터 */ start?: Who }) {
  const [mixing, setMixing] = useState(!!start);
  const [crowd, setCrowd] = useState<{ rounds: number; same: number } | null>(null);
  const router = useRouter();
  const def = kind ? KIND[kind] : null;
  const who = start ?? def?.who ?? "엄마";
  const count = (order: number[]) => {
    if (!kind) api<{ rounds: number; same: number }>("/api/keep/play", { order, week: weekLabel }).then(setCrowd, () => {});
  };
  return (
    <section className={s.hero} aria-label="하나만 지켜">
      <div className={s.top}>
        {head}
        <h1 className={`title ${s.title}`}>{mixing ? "내 선물 몰래 섞기" : def ? `${def.noun}, 하나만 지켜!` : "하나만 지켜!"}</h1>
        {mixing ? <p className={s.lead}>받는 사람은 어느 게 내 것인지 몰라요</p> : <Lead text={def ? `이번 주 AI가 많이 말한 ${def.noun} 여섯 가지` : "살 선물을 몰래 섞어 엄마 마음을 떠보는 게임"} />}
      </div>
      {mixing ? (
        <Hide
          who={who}
          choose
          near={picks}
          only={def?.art}
          hint={def ? `예: 사려던 ${def.noun} 이름` : undefined}
          label="AI 추천 속에 숨기기"
          send={async (h) => {
            const { id, until } = await api<{ id: string; until: number }>("/api/keep", { ...h, kind });
            rememberKeep({ id, who: h.who, gift: h.gift, until });
            router.push(`/keep/${id}`);
          }}
        />
      ) : (
        <Shelf
          items={picks}
          onOver={count}
          end={(order, again) => {
            const it = picks[order[order.length - 1]];
            return (
              <>
                <p className="title text-[23px] leading-tight" data-testid="kept">
                  {josa(it.name, ["을", "를"])} 지켰어요
                </p>
                <p className="mt-1 text-[14.5px] leading-snug text-fg/85">
                  {def ? "" : "여섯 개 모두 이번 주 AI 추천이에요. 이건 "}
                  <GenRankLink href={genrankQuestionUrl(it.ask!)} className="-my-3.5 !min-h-0 py-3.5 font-bold">
                    AI {it.of}곳 중 {it.n}곳
                  </GenRankLink>
                  이 {it.front ? "맨 앞에 추천했어요" : "추천한 상품이에요"}.{" "}
                  {crowd && crowd.rounds >= ENOUGH ? `지금까지 ${crowd.rounds}명 중 ${crowd.same}명이 같은 걸 지켰어요.` : `${who}라면 뭘 지킬까요?`}
                </p>
                <button className="gbtn mt-3 h-14 w-full text-[19px]" onClick={() => setMixing(true)} data-testid="mix">
                  {who} 마음 몰래 떠보기
                </button>
                <button className={s.text} onClick={again}>
                  다시 하기
                </button>
              </>
            );
          }}
        />
      )}
      <SourceLine weekLabel={weekLabel} demo={demo} className={s.source} />
    </section>
  );
}

/** 보낸 떠보기에 답이 왔으면 설명 대신 그 소식을 먼저 보여 준다 */
function Lead({ text }: { text: string }) {
  const [news, setNews] = useState<MyKeep | null>(null);
  useEffect(() => {
    let on = true;
    for (const k of myKeeps().filter((x) => !x.read)) api<KeepView>(`/api/keep/${k.id}`).then((v) => on && v.done && setNews(k), () => {});
    return () => {
      on = false;
    };
  }, []);
  if (!news) return <p className={s.lead}>{text}</p>;
  return (
    <p className={s.lead}>
      <a href={`/keep/${news.id}`} className={s.news} data-testid="news">
        {news.who} 답이 왔어요. 결과 보기
      </a>
    </p>
  );
}
