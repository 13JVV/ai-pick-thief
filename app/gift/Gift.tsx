"use client";
// 선물을 적고 초인종을 누르면 문이 열리고, AI 손님 6명이 상자를 하나씩 연다.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GenRankLink } from "@/app/_components/Site";
import { RivalFace } from "@/app/_components/RivalFace";
import { SourceLine } from "@/app/_components/Source";
import { Thief } from "@/app/_components/Thief";
import { Modal } from "@/app/play/_ui/Modal";
import { findUrl } from "@/lib/bag";
import { haptic, reducedMotion } from "@/lib/client/fx";
import { josa } from "@/lib/client/format";
import { carryGift, shareText } from "@/lib/client/party";
import { sfx } from "@/lib/client/sound";
import { AI_SERVICES, genrankBrandUrl, genrankQuestionUrl } from "@/lib/genrank/config";
import { cleanGift, fullName, giftDef, judge, lessCommon, type GiftAsk } from "@/lib/gift";
import { Box } from "./Box";
import { Bunting } from "./Bunting";
import s from "./gift.module.css";

const soundOn = () => localStorage.getItem("apt_sound") !== "off";
const SHORT: Record<string, string> = { "naver-briefing": "네이버 브리핑", "naver-tab": "네이버 AI탭", "google-overview": "구글 AI 개요" };
const ai = (id: string) => AI_SERVICES.find((x) => x.id === id)!;
const aiName = (id: string) => SHORT[id] ?? ai(id).label;

const LAST = "apt_last_gift";
interface LastGift {
  slug: string;
  gift: string;
  week: string;
}

export function Gift({ asks, weekLabel, demo, head, start }: { asks: GiftAsk[]; weekLabel: string; demo: boolean; head: React.ReactNode; start: number }) {
  const [at, setAt] = useState(start);
  const [gift, setGift] = useState("");
  /** null: 문 닫힘, 0~: 연 상자 수 */
  const [opened, setOpened] = useState<number | null>(null);
  const [warn, setWarn] = useState("");
  const [list, setList] = useState<"any" | "less" | null>(null);
  const [sent, setSent] = useState("");
  const [last, setLast] = useState<(LastGift & { n: number }) | null>(null);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);

  const ask = asks[at];
  const def = giftDef(ask.slug);
  const boxes = ask.boxes;
  const r = judge(ask, def, gift);
  const done = opened === boxes.length;
  const hits = boxes.slice(0, opened ?? 0).filter((b) => r.same.includes(b.ai)).length;
  const name = (slug: string | null) => ask.items.find((i) => i.slug === slug)?.name ?? null;

  useEffect(() => {
    if (opened === null || opened >= boxes.length) return;
    const t = setTimeout(() => {
      const hit = r.same.includes(boxes[opened].ai);
      if (hit) {
        if (soundOn()) sfx.caught();
        haptic(70);
      } else if (soundOn()) (opened + 1 === boxes.length && !r.same.length ? sfx.win : sfx.coin)();
      setOpened(opened + 1);
    }, opened === 0 ? 1050 : 520);
    return () => clearTimeout(t);
  }, [opened, boxes, r.same]);

  // 새 주에 다시 열면 지난번에 넣은 선물을 이번 주 상자와 견줘서 문 앞에 적어 둔다
  useEffect(() => {
    try {
      const l = JSON.parse(localStorage.getItem(LAST) ?? "null") as LastGift | null;
      const a = l && l.week !== weekLabel && asks.find((x) => x.slug === l.slug);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (l && a) setLast({ ...l, n: judge(a, giftDef(a.slug), l.gift).same.length });
    } catch {}
  }, [asks, weekLabel]);

  const close = () => {
    setOpened(null);
    setSent("");
    setWarn("");
  };
  const ring = (g = gift) => {
    if (!cleanGift(g, def)) {
      setWarn(g.trim() ? "브랜드나 상품 이름까지 적어 주세요" : "들고 갈 선물을 먼저 적어 주세요");
      input.current?.focus();
      return;
    }
    input.current?.blur();
    setWarn("");
    setSent("");
    setGift(g);
    if (soundOn()) sfx.bell();
    haptic(20);
    try {
      localStorage.setItem(LAST, JSON.stringify({ slug: ask.slug, gift: g.trim(), week: weekLabel } satisfies LastGift));
    } catch {}
    setOpened(reducedMotion() ? boxes.length : 0);
  };
  const change = () => {
    close();
    setGift("");
    setTimeout(() => input.current?.focus(), 0);
  };
  /** 무엇을 골랐는지는 적지 않는다. 받는 사람도 스스로 맞혀 보게 한다 */
  const send = async () =>
    setSent(
      await shareText(
        r.same.length ? `${def.label} 선물 골랐다가 AI 손님 ${r.same.length}명한테 들켰어. 너는 안 겹칠 수 있어?` : `${def.label} 선물 골랐는데 AI 손님 ${boxes.length}명 중 아무도 안 겹쳤어. 뭔지는 비밀이고, 너는?`,
        `${location.origin}/gift/${ask.slug}`,
      ),
    );
  const invite = () => {
    carryGift(fullName(gift, def));
    router.push("/party");
  };

  const [line, more] =
    r.verdict === "caught"
      ? [r.same.length > 1 ? `손님 ${r.same.length}명과 겹쳤어요` : `${aiName(r.same[0])} 손님과 겹쳤어요`, `AI ${r.said.length === boxes.length ? `${boxes.length}곳이 모두` : `${boxes.length}곳 중 ${r.said.length}곳이`} ${josa(gift.trim(), ["을", "를"])} 말했어요. AI한테 물어본 사람이면 봤을 선물이에요.`]
      : r.verdict === "known"
        ? ["아슬아슬하게 안 겹쳤어요", `맨 앞 추천은 아니지만 AI ${r.said.length}곳이 답에서 말한 선물이에요.`]
        : ["나만 들고 온 선물이에요", "이번 주 AI 6곳의 답에서 찾지 못했어요. 이름을 다르게 적으면 결과가 달라질 수 있어요."];
  const picks = list === "less" ? lessCommon(ask, 4) : list === "any" ? [...ask.items].filter((i) => i.name.length <= 18).sort((a, b) => a.name.localeCompare(b.name, "ko")).slice(0, 14) : [];

  return (
    <>
      <section className={s.hero} data-mood={done ? r.verdict : undefined} aria-label="선물 상자 열기">
        <div className={s.top}>
          {head}
          <h1 className={`title ${s.title}`}>이 선물, AI가 골랐지?</h1>
          <p className={s.lead}>내 선물이 다른 사람과 겹치는지 미리 봐요</p>
        </div>

        <div className={s.stage} onClick={() => opened !== null && !done && setOpened(boxes.length)}>
          <div className={s.room} data-open={opened !== null || undefined}>
            <Bunting />
            <ul className={s.guests} data-testid="guests">
              {boxes.map((b, i) => {
                const show = opened !== null && i < opened;
                const hit = show && r.same.includes(b.ai);
                return (
                  <li key={b.ai} data-open={show || undefined} data-hit={hit || undefined}>
                    <span className={s.tag}>{show ? (name(b.item) ?? "이름표 없는 상자") : ""}</span>
                    <span className={s.body}>
                      <RivalFace color={ai(b.ai).color} difficulty={ai(b.ai).difficulty} size={50} />
                      <Box className={s.box} open={show} tone={i} />
                    </span>
                    <small>{aiName(b.ai)}</small>
                  </li>
                );
              })}
            </ul>
            <div className={s.door} aria-hidden>
              {[boxes.slice(0, 3), boxes.slice(3)].map((side, k) => (
                <i key={k}>
                  <span className={s.window}>
                    {side.map((b) => (
                      <RivalFace key={b.ai} color="#33231f" difficulty={ai(b.ai).difficulty} size={40} />
                    ))}
                  </span>
                </i>
              ))}
            </div>
            <p className={s.sign} aria-hidden={opened !== null}>
              {last ? `지난번 ${last.gift},` : "AI한테 물어보고 온"}
              <br />
              {last ? (last.n ? `이번 주엔 ${last.n}명이 들고 왔어요` : "이번 주엔 아무도 안 들고 왔어요") : `손님 ${boxes.length}명이 안에 있어요`}
            </p>
          </div>
          <div className={s.me} data-caught={(done && r.verdict === "caught") || undefined}>
            <Box className={s.mine} open={false} tone={6} />
            <Thief size={66} carrying />
            {gift.trim() && <b className={s.mytag}>{gift.trim()}</b>}
          </div>
          {done && r.verdict === "caught" && (
            <p className={`title ${s.stamp}`} aria-hidden>
              들켰다!
            </p>
          )}
        </div>

        <div className={s.dock}>
          {opened === null ? (
            <form
              className={s.form}
              onSubmit={(e) => {
                e.preventDefault();
                ring();
              }}
            >
              <div className={s.asks} role="group" aria-label="어떤 선물인가요">
                {asks.map((a, i) => (
                  <button
                    key={a.slug}
                    type="button"
                    aria-pressed={i === at}
                    onClick={() => {
                      setAt(i);
                      setGift("");
                      setWarn("");
                    }}
                  >
                    {giftDef(a.slug).label}
                  </button>
                ))}
              </div>
              <label className="mt-2.5 block">
                <span className="sr-only">{def.label} 선물 이름</span>
                <input
                  ref={input}
                  className={s.field}
                  value={gift}
                  onChange={(e) => {
                    setGift(e.target.value);
                    setWarn("");
                  }}
                  placeholder={def.hint}
                  maxLength={20}
                  autoComplete="off"
                  enterKeyHint="done"
                  data-testid="gift"
                />
              </label>
              <button className="gbtn mt-2.5 h-14 w-full text-[20px]" data-testid="ring">
                초인종 누르기
              </button>
              <div className="flex min-h-11 items-center justify-center text-[14px] font-bold" role="status">
                {warn ? (
                  <span className="text-bad">{warn}</span>
                ) : (
                  <>
                    <button type="button" className="min-h-11 px-2.5 text-fg/80 underline underline-offset-4" onClick={() => setList("any")} data-testid="any">
                      떠오르는 게 없어요
                    </button>
                    <button type="button" className="min-h-11 px-2.5 text-fg/80 underline underline-offset-4" onClick={invite} data-testid="invite">
                      진짜 손님 부르기
                    </button>
                  </>
                )}
              </div>
            </form>
          ) : (
            <>
              <div role="status" className={s.words}>
                <p className="title text-[25px] leading-tight" data-testid="line">
                  {done ? line : opened === 0 ? "딩동" : hits ? `벌써 ${hits}명이 같아요` : "아직은 안 겹쳤어요"}
                </p>
                <p className="mt-1 text-[14.5px] leading-snug text-fg/85">{done ? more : "AI 6곳에 물어보고 온 손님들이 상자를 열어요."}</p>
              </div>
              {!done && (
                <button className="gbtn gbtn-plain h-14 w-full text-[18px]" onClick={() => setOpened(boxes.length)} data-testid="skip">
                  한꺼번에 열기
                </button>
              )}
              <div className={s.next} data-ready={done || undefined}>
                {r.verdict === "caught" ? (
                  <button className="gbtn h-14 w-full text-[19px]" onClick={() => setList("less")} disabled={!done} data-testid="less">
                    덜 뻔한 선물로 바꾸기
                  </button>
                ) : (
                  <button className="gbtn h-14 w-full text-[19px]" onClick={invite} disabled={!done} data-testid="invite">
                    진짜 손님 부르기
                  </button>
                )}
                <div className="mt-1 flex min-h-11 items-center justify-center gap-2 text-[14px] font-bold text-fg/80">
                  {sent ? (
                    <span role="status">{sent}</span>
                  ) : (
                    <>
                      <button className="min-h-11 px-2 underline underline-offset-4" onClick={change} disabled={!done} data-testid="again">
                        다른 선물 넣기
                      </button>
                      {r.verdict === "caught" ? (
                        <button className="min-h-11 px-2 underline underline-offset-4" onClick={invite} disabled={!done} data-testid="invite">
                          진짜 손님 부르기
                        </button>
                      ) : (
                        <a className="inline-flex min-h-11 items-center px-2 underline underline-offset-4" href={findUrl("products", fullName(gift, def)).url} target="_blank" rel="noopener">
                          가격 찾기
                        </a>
                      )}
                      <button className="min-h-11 px-2 underline underline-offset-4" onClick={send} disabled={!done} data-testid="send">
                        자랑하기
                      </button>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
          <SourceLine weekLabel={weekLabel} demo={demo} href={genrankQuestionUrl(ask.slug)} className="mt-1 text-center text-fg/80" />
        </div>
      </section>

      {/* 열기 전에는 상자 속이 미리 보이지 않게 한다 */}
      {done && (
      <section className="mx-auto w-full max-w-md px-5 pt-10" data-testid="inside">
        <h2 className="title text-[26px] leading-tight">{def.label} 상자에 든 것</h2>
        <GenRankLink href={genrankQuestionUrl(ask.slug)} className="text-[14.5px]">
          AI가 받은 질문: {ask.text}
        </GenRankLink>
        <ul className="lines text-[16px]">
          {boxes.map((b) => (
            <li key={b.ai} className="flex items-center justify-between gap-3" data-tight>
              <span className="text-[14.5px]">{aiName(b.ai)}</span>
              {b.item && !demo ? (
                <GenRankLink href={genrankBrandUrl(b.item)} className="text-right font-bold">
                  {name(b.item)}
                </GenRankLink>
              ) : (
                <b className="inline-flex min-h-11 items-center">{name(b.item) ?? "이름표 없는 상자"}</b>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[13.5px] text-fg/80">{weekLabel} 답에서 맨 앞에 추천한 상품이에요. 이름을 누르면 GenRank 자료가 열려요.</p>
      </section>
      )}

      {list && (
        <Modal label="선물 고르기" onClose={() => setList(null)}>
          <h2 className="title pr-14 text-[24px] leading-tight">{list === "less" ? "AI 한 곳만 말한 선물" : "안 겹칠 것 같은 걸 골라 보세요"}</h2>
          <p className="mt-1 pr-14 text-[14.5px] leading-snug text-fg/80">
            {list === "less" ? "덜 흔한 것이지 더 좋다는 뜻은 아니에요. 고르면 바로 다시 넣어 봐요." : `이번 주 "${ask.text}"에 AI가 답한 선물이에요.`}
          </p>
          <ul className="mt-3 max-h-[52dvh] overflow-y-auto overscroll-contain" data-testid="picks">
            {picks.map((i) => (
              <li key={i.slug} className="border-t-[1.5px] border-line">
                <button
                  className="flex min-h-[52px] w-full items-center justify-between gap-3 py-2 text-left text-[17px] font-bold"
                  onClick={() => {
                    setList(null);
                    ring(i.name);
                  }}
                >
                  {i.name}
                  {list === "less" && <small className="shrink-0 text-[13px] font-medium text-fg/80">{aiName(i.by[0])}만</small>}
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </>
  );
}
