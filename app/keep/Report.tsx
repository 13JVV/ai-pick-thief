"use client";
// 숨긴 사람만 보는 결과: 내준 순서, 그다음에 할 일(가격 찾기, 알리기, 쪽지, 생일 달력)
import Link from "next/link";
import { useState } from "react";
import { GenRankLink } from "@/app/_components/Site";
import { findUrl } from "@/lib/bag";
import { birthdayWord } from "@/lib/birthday";
import { josa } from "@/lib/client/format";
import { shareText } from "@/lib/client/share";
import { genrankQuestionUrl } from "@/lib/genrank/config";
import { cardText, mateOf, reportOf, tellText, type GiverItem, type Who } from "@/lib/keep";
import { Birthday } from "./Birthday";
import { GiftArt, tones } from "./GiftArt";
import s from "./keep.module.css";
import n from "./next.module.css";

/** 내준 순서. 지킨 것이 맨 위. top 을 주면 위에서 그만큼만 */
export function Order({ items, order, top }: { items: GiverItem[]; order: number[]; top?: number }) {
  const line = [...order].reverse();
  const tone = tones(items);
  return (
    <ol className={s.line}>
      {line.slice(0, top).map((i, k) => {
        const it = items[i];
        return (
          <li key={i} data-mine={it.from === "me" || undefined} data-first={k === 0 || undefined}>
            <GiftArt art={it.art} tone={tone[i]} size={k === 0 ? 64 : 40} />
            <span className="min-w-0 flex-1">
              <b>{it.name}</b>
              <small>
                {it.from === "me" ? (
                  "내가 숨긴 선물"
                ) : it.from === "other" ? (
                  "무엇인지는 숨긴 사람만 알아요"
                ) : it.from === "cash" ? (
                  "같이 섞은 봉투"
                ) : (
                  <GenRankLink href={genrankQuestionUrl(it.ask!)} className="-my-3.5 !min-h-0 py-3.5">
                    AI {it.of}곳 중 {it.n}곳이 {it.front ? "맨 앞에 " : ""}추천
                  </GenRankLink>
                )}
              </small>
            </span>
            <i>{k === 0 ? "지킴" : k === line.length - 1 ? "맨 처음" : `${order.length - k}번째`}</i>
          </li>
        );
      })}
    </ol>
  );
}

/** sample: 보내기 전에 미리 해 본 결과. 그때는 children 만 아래에 놓는다 */
export function Report({ items, order, who, sample, children }: { items: GiverItem[]; order: number[]; who: Who; sample?: boolean; children?: React.ReactNode }) {
  const r = reportOf(items, order, who);
  const old = who !== "친구";
  const twins = items[r.mine].twins ?? 0;
  const others = items.some((i) => i.from === "other");
  return (
    <>
      <div className={s.top}>
        <h1 className={`title ${s.title}`}>{r.title}</h1>
        <p className={s.lead}>{sample ? "미리 해 본 결과예요. 진짜 답은 아직이에요" : `${josa(who, ["이", "가"])} 직접 고른 순서예요`}</p>
      </div>
      <div className={s.report} data-testid="report">
        <p className="text-center text-[15.5px] leading-snug">
          {r.text}
          {twins > 0 && ` 이 선물은 다른 사람도 숨겼어요.`}
        </p>
        <Order items={items} order={order} />
        <p className="mt-2 text-[13.5px] leading-snug text-fg/80">
          오른쪽은 {old ? "내주신" : "내준"} 순서예요. {others && "같이 숨긴 사람에게도 자기 선물의 결과만 보여요. "}이 여섯 가지 안에서 비교한 것이라, 다른 선물과 섞으면 달라질 수 있어요.
        </p>
        <div className="mt-4">{children ?? <Next items={items} order={order} who={who} />}</div>
      </div>
    </>
  );
}

/** 결과를 본 자리에서 이어서 할 일 */
function Next({ items, order, who }: { items: GiverItem[]; order: number[]; who: Who }) {
  const r = reportOf(items, order, who);
  const buy = r.buy === null ? null : items[r.buy];
  const card = cardText(items, order, who);
  const [said, setSaid] = useState("");
  const send = async (text: string, ok: string) => setSaid(await shareText(text, ok));
  const again = `/?who=${encodeURIComponent(who)}`;
  return (
    <>
      {buy && (
        <a className="gbtn h-14 w-full text-[18px]" href={findUrl("products", buy.name).url} target="_blank" rel="noopener" data-testid="buy">
          {buy.name} 가격 찾기
        </a>
      )}
      <Link href={again} className={buy ? s.text : "gbtn h-14 w-full text-[18px]"} data-testid="again">
        다른 후보로 다시 떠보기
      </Link>
      <h2 className="title mt-5 text-[23px]">이어서 할 일</h2>
      <ul className={n.todo}>
        <li>
          <div>
            <b>{mateOf(who)}에게 알리기</b>
            <p>{tellText(items, order, who)}</p>
          </div>
          <button type="button" onClick={() => send(tellText(items, order, who), "알렸어요.")} data-testid="tell">
            보내기
          </button>
        </li>
        {card && (
          <li>
            <div>
              <b>선물에 끼울 쪽지</b>
              <p>{card}</p>
            </div>
            <button type="button" onClick={() => send(card, "쪽지를 보냈어요.")} data-testid="card">
              가져가기
            </button>
          </li>
        )}
      </ul>
      <p className="min-h-[22px] text-center text-[14px] font-bold" role="status">
        {said}
      </p>
      <h2 className="title mt-2 text-[23px]">
        다음 {who} {birthdayWord(who)}도 챙기기
      </h2>
      <p className="mb-3 mt-1 text-[14.5px] leading-snug text-fg/85">2주 전에 휴대폰 달력이 알려 줘요. AI 추천은 매주 바뀌어서 그때는 다른 상품이 놓일 수 있어요.</p>
      <Birthday who={who} />
    </>
  );
}
