"use client";
// 떠보기 방: 받을 사람에게는 진열장, 숨긴 사람에게는 기다리는 화면과 결과, 초대받은 형제에게는 숨기는 칸을 보여 준다.
import Link from "next/link";
import { useEffect, useState } from "react";
import { GenRankLink } from "@/app/_components/Site";
import { SourceLine } from "@/app/_components/Source";
import { Thief } from "@/app/_components/Thief";
import { findUrl } from "@/lib/bag";
import { josa } from "@/lib/client/format";
import { api, markRead, rememberKeep, shareText } from "@/lib/client/share";
import { genrankQuestionUrl } from "@/lib/genrank/config";
import { MAX_GIVERS, reportOf, type GiverItem, type GiverView, type GuestView, type JoinView, type KeepView, type Who } from "@/lib/keep";
import { GiftArt, tones } from "../GiftArt";
import { Hide } from "../Hide";
import s from "../keep.module.css";
import { Shelf } from "../Shelf";

export function Room({ first, demo, head }: { first: KeepView; demo: boolean; head: React.ReactNode }) {
  const [view, setView] = useState(first);
  return (
    <section className={s.hero} aria-label="하나만 지켜">
      <div className={s.top}>{head}</div>
      {view.role === "guest" ? <GuestRoom first={view} /> : view.role === "join" ? <JoinRoom keep={view} joined={setView} /> : <GiverRoom first={view} />}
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

/** 형제에게는 진열장 속을 보여 주지 않으므로 흔한 그림만 세워 둔다 */
const BESIDE = (["wallet", "tumbler", "scarf", "bread"] as const).map((art) => ({ name: art, art }));

function JoinRoom({ keep, joined }: { keep: JoinView; joined: (k: KeepView) => void }) {
  const { id, who, join, givers } = keep;
  const full = givers >= MAX_GIVERS;
  if (keep.done || full)
    return (
      <>
        <Title title={keep.done ? "벌써 다 골랐어요" : "자리가 다 찼어요"} lead={keep.done ? "답이 온 뒤에는 더 숨길 수 없어요" : "세 사람까지만 함께 숨길 수 있어요"} />
        <div className={s.quiet}>
          <Thief size={120} carrying />
          <Link href="/" className="gbtn mt-6 h-14 w-full text-[19px]">
            내가 새로 떠보기
          </Link>
        </div>
      </>
    );
  return (
    <>
      <Title title="같이 숨길래요?" lead={`${who} 선물, 벌써 ${givers}명이 숨겼어요. 서로 뭔지는 안 보여요`} />
      <Hide
        who={who}
        choose={false}
        near={BESIDE}
        label="나도 숨기기"
        send={async (h) => {
          const { until } = await api<{ until: number }>(`/api/keep/${id}`, { join, gift: h.gift, art: h.art });
          rememberKeep({ id, who, gift: h.gift, until });
          // 초대 말이 붙은 주소를 받을 사람에게 잘못 보내지 않게 지운다
          history.replaceState(null, "", `/keep/${id}`);
          joined(await api<KeepView>(`/api/keep/${id}`));
        }}
      />
    </>
  );
}

function GuestRoom({ first }: { first: GuestView }) {
  const [keep, setKeep] = useState(first);
  const [state, setState] = useState<"play" | "busy" | "sent">(keep.done ? "sent" : "play");
  const [mine, setMine] = useState<string | null>(null);
  const [warn, setWarn] = useState("");
  const send = async (order: number[]) => {
    setState("busy");
    setWarn("");
    try {
      await api(`/api/keep/${keep.id}`, { order, v: keep.v });
      setMine(keep.items[order[order.length - 1]].name);
      setState("sent");
    } catch (e) {
      setWarn((e as Error).message);
      // 고르는 사이 누가 선물을 더 숨겼으면 바뀐 진열장을 다시 받는다
      if ((e as { code?: string }).code === "changed") {
        const now = await api<KeepView>(`/api/keep/${keep.id}`).catch(() => null);
        if (now?.role === "guest") {
          setKeep(now);
          if (now.done) return setState("sent");
        }
      }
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
          <Link href="/" className="gbtn mt-4 h-14 w-full text-[19px]" data-testid="mine-too">
            나도 누구 떠보기
          </Link>
        </div>
      </>
    );
  return (
    <>
      <Title title="하나만 지켜!" lead={warn && state === "play" ? warn : "선물 도둑이 왔어요. 하나는 지킬 수 있어요"} />
      <Shelf
        key={keep.v}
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

function GiverRoom({ first }: { first: GiverView }) {
  const [keep, setKeep] = useState(first);
  const [trying, setTrying] = useState(false);
  /** 내가 미리 해 본 순서. 저장하지 않는다 */
  const [tried, setTried] = useState<number[] | null>(null);
  const [sent, setSent] = useState("");
  const { id, who, items, order, givers, join } = keep;
  const mine = items.find((i) => i.from === "me");
  const tone = tones(items);
  const family = who === "친구" ? "같이 살 친구" : "형제";
  // 형제에게 보낸 주소로 다시 들어와도 주소에서 초대 말을 지운다
  useEffect(() => history.replaceState(null, "", `/keep/${id}`), [id]);
  useEffect(() => {
    if (order) markRead(id);
  }, [id, order]);

  useEffect(() => {
    if (order) return;
    const look = () => {
      if (document.visibilityState === "visible") api<KeepView>(`/api/keep/${id}`).then((k) => k.role === "giver" && setKeep(k), () => {});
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
      <Title title="감쪽같이 숨겼어요" lead={givers > 1 ? `${givers}명이 숨겼어요. ${who}한테는 한 사람만 보내면 돼요` : `이제 ${who}한테 보내면 돼요`} />
      <div className={s.scene}>
        <ul className={`${s.shelf} ${s.small}`} data-testid="hidden">
          {items.map((it, i) => (
            <li key={i} data-mine={it.from === "me" || undefined}>
              <span>
                <GiftArt art={it.art} tone={tone[i]} size={46} className={s.art} />
                <b>{it.name}</b>
              </span>
              {it.from === "me" && <em>내 것</em>}
            </li>
          ))}
        </ul>
      </div>
      <div className={s.floor} data-over>
        <div className={s.dock}>
          <p className="text-[15px] leading-snug" data-testid="note">
            {mine?.twins ? (
              <b>같은 걸 숨긴 사람이 있어요. 상자 하나로 합쳤으니 누가 살지 정해 보세요.</b>
            ) : (
              <>‘내 것’ 표시는 나한테만 보여요. {who}에게는 AI 추천과 보낸 사람이 고른 선물이 섞여 있다고만 알려요.</>
            )}
          </p>
          <button
            className="gbtn mt-3 h-14 w-full text-[19px]"
            onClick={async () => setSent((await shareText("도둑이 와서 하나만 남기고 다 가져간대. 뭐 지킬래?", `${location.origin}/keep/${id}`)) || "답이 오면 이 화면이 결과로 바뀌어요.")}
            data-testid="share"
          >
            {who}한테 보내기
          </button>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button className="gbtn gbtn-plain h-[52px] text-[16px]" onClick={() => setTrying(true)} data-testid="try">
              미리 해 보기
            </button>
            <button
              className="gbtn gbtn-plain h-[52px] text-[16px]"
              disabled={givers >= MAX_GIVERS}
              onClick={async () => setSent((await shareText(`${who} 선물 뭐 살 거야? 여기다 몰래 숨겨 봐. ${who}한테는 비밀`, `${location.origin}/keep/${id}?join=${join}`)) || `${josa(family, ["이", "가"])} 숨기면 위에 표시돼요. 그다음 ${who}한테 보내세요.`)}
              data-testid="invite"
            >
              {givers >= MAX_GIVERS ? "세 명이 다 숨김" : `${family} 부르기`}
            </button>
          </div>
          <p className="mt-2 min-h-[20px] text-center text-[13.5px] leading-snug text-fg/80" role="status">
            {sent || "결과는 이 휴대폰에서만 보이고 2주 뒤에 지워져요."}
          </p>
        </div>
      </div>
    </>
  );
}

function Report({ items, order, who, sample, children }: { items: GiverItem[]; order: number[]; who: Who; sample?: boolean; children?: React.ReactNode }) {
  const r = reportOf(items, order, who);
  const line = [...order].reverse();
  const old = who !== "친구";
  const buy = items[r.buy];
  const tone = tones(items);
  const twins = items[r.mine].twins ?? 0;
  const others = items.some((i) => i.from === "other");
  return (
    <>
      <Title title={r.title} lead={sample ? "미리 해 본 결과예요. 진짜 답은 아직이에요" : `${josa(who, ["이", "가"])} 직접 고른 순서예요`} />
      <div className={s.report} data-testid="report">
        <p className="text-center text-[15.5px] leading-snug">
          {r.text}
          {twins > 0 && ` 이 선물은 다른 사람도 숨겼어요.`}
        </p>
        <ol className={s.line}>
          {line.map((i, k) => {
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
                      <GenRankLink href={genrankQuestionUrl(it.ask!)} className="!min-h-0">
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
        <p className="mt-2 text-[13.5px] leading-snug text-fg/80">오른쪽은 {old ? "내주신" : "내준"} 순서예요. {others && "같이 숨긴 사람에게도 자기 선물의 결과만 보여요. "}이 여섯 가지 안에서 비교한 것이라, 다른 선물과 섞으면 달라질 수 있어요.</p>
        <div className="mt-4">
          {children ?? (
            <>
              <a className="gbtn h-14 w-full text-[18px]" href={findUrl("products", buy.name).url} target="_blank" rel="noopener" data-testid="buy">
                {buy.name} 가격 찾기
              </a>
              <Link href="/" className={s.text}>
                다른 후보로 다시 떠보기
              </Link>
            </>
          )}
        </div>
      </div>
    </>
  );
}
