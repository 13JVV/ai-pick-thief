"use client";
// 떠보기 방: 받을 사람에게는 진열장, 보낸 사람에게는 기다리는 화면과 결과를 보여 준다.
import Link from "next/link";
import { useEffect, useState } from "react";
import { GenRankLink } from "@/app/_components/Site";
import { SourceLine } from "@/app/_components/Source";
import { Thief } from "@/app/_components/Thief";
import { findUrl } from "@/lib/bag";
import { josa } from "@/lib/client/format";
import { api, shareText } from "@/lib/client/party";
import { genrankQuestionUrl } from "@/lib/genrank/config";
import { reportOf, type KeepItem, type KeepView, type Who } from "@/lib/keep";
import { GiftArt } from "../GiftArt";
import s from "../keep.module.css";
import { Shelf } from "../Shelf";

type Owner = Extract<KeepView, { role: "owner" }>;
type Guest = Extract<KeepView, { role: "guest" }>;

export function Room({ first, demo, head }: { first: KeepView; demo: boolean; head: React.ReactNode }) {
  return (
    <section className={s.hero} aria-label="하나만 지켜">
      <div className={s.top}>{head}</div>
      {first.role === "guest" ? <GuestRoom keep={first} /> : <OwnerRoom first={first} />}
      <SourceLine weekLabel={first.week} demo={demo} className={s.source} />
    </section>
  );
}

function Title({ title, lead }: { title: string; lead: string }) {
  return (
    <div className={s.top}>
      <h1 className={`title ${s.title}`}>{title}</h1>
      <p className={s.lead}>{lead}</p>
    </div>
  );
}

function GuestRoom({ keep }: { keep: Guest }) {
  const [state, setState] = useState<"play" | "busy" | "sent">(keep.done ? "sent" : "play");
  const [mine, setMine] = useState<string | null>(null);
  const [warn, setWarn] = useState("");
  const send = async (order: number[]) => {
    setState("busy");
    setWarn("");
    try {
      await api(`/api/keep/${keep.id}`, { order });
      setMine(keep.items[order[order.length - 1]].name);
      setState("sent");
    } catch (e) {
      setWarn((e as Error).message);
      setState("play");
    }
  };
  if (state === "sent")
    return (
      <>
        <Title title="도둑이 도망갔어요" lead={mine ? `${josa(mine, ["은", "는"])} 무사해요` : "이미 다 고른 진열장이에요"} />
        <div className={s.quiet}>
          <Thief size={120} carrying />
          <p>고른 순서를 보낸 사람에게 전했어요.</p>
          <Link href="/keep" className="gbtn mt-4 h-14 w-full text-[19px]" data-testid="mine-too">
            나도 누구 떠보기
          </Link>
        </div>
      </>
    );
  return (
    <>
      <Title title="하나만 지켜!" lead="선물 도둑이 왔어요. 하나는 지킬 수 있어요" />
      <Shelf
        items={keep.items}
        end={(order, again) => (
          <>
            <p className="title text-[23px] leading-tight" data-testid="kept">
              {josa(keep.items[order[order.length - 1]].name, ["을", "를"])} 지켰어요
            </p>
            <p className="mt-1 text-[15px] leading-snug text-fg/85">AI가 추천한 선물과 보낸 사람이 고른 선물이 섞여 있어요. 내준 순서는 보낸 사람만 봐요.</p>
            <button className="gbtn mt-3 h-14 w-full text-[19px]" disabled={state === "busy"} onClick={() => send(order)} data-testid="send">
              {state === "busy" ? "알려 주는 중" : "이대로 알려 주기"}
            </button>
            {warn && (
              <p className="mt-1 text-center text-[14px] font-bold text-bad" role="alert">
                {warn}
              </p>
            )}
            <button className={s.text} onClick={again} disabled={state === "busy"}>
              다시 고르기
            </button>
          </>
        )}
      />
    </>
  );
}

function OwnerRoom({ first }: { first: Owner }) {
  const [keep, setKeep] = useState(first);
  const [trying, setTrying] = useState(false);
  /** 내가 미리 해 본 순서. 저장하지 않는다 */
  const [tried, setTried] = useState<number[] | null>(null);
  const [sent, setSent] = useState("");
  const { id, who, items, order } = keep;

  useEffect(() => {
    if (order) return;
    const look = () => {
      if (document.visibilityState === "visible") api<KeepView>(`/api/keep/${id}`).then((k) => k.role === "owner" && setKeep(k), () => {});
    };
    const t = setInterval(look, 10_000);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", look);
    };
  }, [id, order]);

  if (order) return <Report items={items} order={order} who={who} />;
  if (tried)
    return (
      <Report items={items} order={tried} who={who} sample>
        <button className="gbtn h-14 w-full text-[19px]" onClick={() => (setTried(null), setTrying(false))} data-testid="back">
          이제 {who}한테 보내기
        </button>
      </Report>
    );
  if (trying)
    return (
      <>
        <Title title="하나만 지켜!" lead={`${who}에게 보일 화면이에요. ${who}처럼 골라 보세요`} />
        <Shelf
          items={items}
          end={(o, again) => (
            <>
              <p className="title text-[23px] leading-tight">{josa(items[o[o.length - 1]].name, ["을", "를"])} 지켰어요</p>
              <p className="mt-1 text-[15px] leading-snug text-fg/85">{who}도 이렇게 골랐다면 나한테만 어떤 결과가 오는지 볼까요?</p>
              <button className="gbtn mt-3 h-14 w-full text-[19px]" onClick={() => setTried(o)} data-testid="see">
                결과 미리 보기
              </button>
              <button className={s.text} onClick={again}>
                다시 고르기
              </button>
            </>
          )}
        />
      </>
    );
  return (
    <>
      <Title title="감쪽같이 숨겼어요" lead={`이제 ${who}한테 보내면 돼요`} />
      <div className={s.scene}>
        <ul className={`${s.shelf} ${s.small}`} data-testid="hidden">
          {items.map((it) => (
            <li key={it.name} data-mine={it.from === "me" || undefined}>
              <span>
                <GiftArt art={it.art} size={46} className={s.art} />
                <b>{it.name}</b>
              </span>
              {it.from === "me" && <em>내 것</em>}
            </li>
          ))}
        </ul>
      </div>
      <div className={s.floor} data-over>
        <div className={s.dock}>
          <p className="text-[15px] leading-snug">‘내 것’ 표시는 나한테만 보여요. {who}에게는 AI 추천과 내가 고른 선물이 섞여 있다고만 알려요.</p>
          <button
            className="gbtn mt-3 h-14 w-full text-[19px]"
            onClick={async () => setSent((await shareText("도둑이 와서 하나만 남기고 다 가져간대. 뭐 지킬래?", `${location.origin}/keep/${id}`)) || "답이 오면 이 화면이 결과로 바뀌어요.")}
            data-testid="share"
          >
            {who}한테 보내기
          </button>
          <button className="gbtn gbtn-plain mt-2.5 h-[52px] w-full text-[17px]" onClick={() => setTrying(true)} data-testid="try">
            {who} 화면 미리 해 보기
          </button>
          <p className="mt-2 min-h-[20px] text-center text-[13.5px] leading-snug text-fg/80" role="status">
            {sent || "결과는 이 휴대폰에서만 보이고 2주 뒤에 지워져요."}
          </p>
        </div>
      </div>
    </>
  );
}

function Report({ items, order, who, sample, children }: { items: KeepItem[]; order: number[]; who: Who; sample?: boolean; children?: React.ReactNode }) {
  const r = reportOf(items, order, who);
  const line = [...order].reverse();
  const old = who !== "친구";
  const buy = items[r.buy];
  return (
    <>
      <Title title={r.title} lead={sample ? "미리 해 본 결과예요. 진짜 답은 아직이에요" : `${josa(who, ["이", "가"])} 직접 고른 순서예요`} />
      <div className={s.report} data-testid="report">
        <p className="text-center text-[15.5px] leading-snug">{r.text}</p>
        <ol className={s.line}>
          {line.map((i, k) => {
            const it = items[i];
            return (
              <li key={i} data-mine={it.from === "me" || undefined} data-first={k === 0 || undefined}>
                <GiftArt art={it.art} size={k === 0 ? 64 : 40} />
                <span className="min-w-0 flex-1">
                  <b>{it.name}</b>
                  <small>
                    {it.from === "me" ? (
                      "내가 숨긴 선물"
                    ) : it.from === "cash" ? (
                      "내가 섞은 봉투"
                    ) : (
                      <GenRankLink href={genrankQuestionUrl(it.ask!)} className="!min-h-0">
                        AI {it.of}곳 중 {it.n}곳이 맨 앞에 추천
                      </GenRankLink>
                    )}
                  </small>
                </span>
                <i>{k === 0 ? "지킴" : k === line.length - 1 ? "맨 처음" : `${order.length - k}번째`}</i>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-[13.5px] leading-snug text-fg/80">오른쪽은 {old ? "내주신" : "내준"} 순서예요. 이 여섯 가지 안에서 비교한 것이라, 다른 선물과 섞으면 달라질 수 있어요.</p>
        <div className="mt-4">
          {children ?? (
            <>
              <a className="gbtn h-14 w-full text-[18px]" href={findUrl("products", buy.name).url} target="_blank" rel="noopener" data-testid="buy">
                {buy.name} 가격 찾기
              </a>
              <Link href="/keep" className={s.text}>
                다른 후보로 다시 떠보기
              </Link>
            </>
          )}
        </div>
      </div>
    </>
  );
}
