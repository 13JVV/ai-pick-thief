"use client";
// 파티 방: 먼저 온 손님은 닫힌 상자를 들고 있고, 내가 초인종을 누르면 겹쳤는지만 나온다.
import { useEffect, useRef, useState } from "react";
import { SourceLine } from "@/app/_components/Source";
import { Thief } from "@/app/_components/Thief";
import { Box } from "@/app/gift/Box";
import { Bunting } from "@/app/gift/Bunting";
import s from "@/app/gift/gift.module.css";
import { Modal } from "@/app/play/_ui/Modal";
import { haptic } from "@/lib/client/fx";
import { api, calendarFile, carriedGift, dday, keepParty, koDate, myParties, readParty, shareText } from "@/lib/client/party";
import { sfx } from "@/lib/client/sound";
import { genrankQuestionUrl } from "@/lib/genrank/config";
import { fullName, giftDef, judge, lessCommon, type GiftAsk } from "@/lib/gift";
import { MAX_GUESTS, inferDef, type PartyView } from "@/lib/party";
import { GuestFace } from "../Guest";

const soundOn = () => localStorage.getItem("apt_sound") !== "off";

export function Party({ first, asks, weekLabel, demo, head }: { first: PartyView; asks: GiftAsk[]; weekLabel: string | null; demo: boolean; head: React.ReactNode }) {
  const [party, setParty] = useState(first);
  const [name, setName] = useState("");
  const [gift, setGift] = useState("");
  const [edit, setEdit] = useState(!first.mine);
  const [busy, setBusy] = useState(false);
  const [warn, setWarn] = useState("");
  const [sent, setSent] = useState("");
  const [list, setList] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { id, title, date, mine } = party;

  useEffect(() => {
    const old = myParties().find((p) => p.id === id);
    // 이 기기에 남긴 내 이름과 선물은 화면이 뜬 뒤에만 읽을 수 있다
    /* eslint-disable react-hooks/set-state-in-effect */
    setName(old?.name ?? myParties().find((p) => p.name)?.name ?? "");
    setGift(old?.gift ?? carriedGift());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [id]);

  // 화면을 보고 있는 동안만 새 손님이 왔는지 확인한다
  useEffect(() => {
    const look = () => {
      if (document.visibilityState === "visible" && !busy) readParty(id).then(setParty, () => {});
    };
    const t = setInterval(look, 12_000);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", look);
    };
  }, [id, busy]);

  const ring = async (g = gift) => {
    if (busy) return;
    if (name.trim().length < 2) return setWarn("부를 이름을 두 글자 이상 적어 주세요");
    if (g.trim().length < 2) return setWarn("들고 갈 선물을 적어 주세요");
    setBusy(true);
    setWarn("");
    setSent("");
    setGift(g);
    input.current?.blur();
    if (soundOn()) sfx.bell();
    haptic(20);
    try {
      const [p] = await Promise.all([api<PartyView>(`/api/party/${id}`, { name: name.trim(), gift: g }), new Promise((r) => setTimeout(r, 700))]);
      keepParty({ id, title, date, name: name.trim(), gift: g.trim() });
      setParty(p);
      setEdit(false);
      if (soundOn()) (p.mine?.clash === "same" ? sfx.caught : sfx.win)();
      haptic(p.mine?.clash === "same" ? 90 : 15);
    } catch (e) {
      setWarn((e as Error).message);
    }
    setBusy(false);
  };

  const def = inferDef(gift);
  const ask = def && asks.find((a) => a.slug === def.slug);
  const seen = def && ask ? judge(ask, def, gift).same.length : 0;
  const clash = !edit && mine ? mine.clash : null;
  const others = party.guests.map((g, i) => ({ ...g, i })).filter((g) => !g.me);
  const [line, more] =
    clash === "same"
      ? ["똑같은 선물이 먼저 와 있어요", "누가 들고 왔는지는 비밀이에요. 먼저 온 사람은 그대로 두고 내 선물을 바꾸면 돼요."]
      : clash === "kind"
        ? ["종류가 같은 선물이 있어요", "먼저 온 선물과 종류가 같아요. 그대로 가도 되고, 바꿔도 돼요."]
        : party.clashes
          ? ["그대로 들고 가면 돼요", "겹친 사람이 있지만 내 선물은 바꾸지 않아도 돼요. 나중에 온 사람에게 알려 뒀어요."]
          : [others.length ? "똑같은 선물은 없어요" : "첫 번째로 왔어요", seen > 1 ? `그런데 AI ${seen}곳이 맨 앞에 추천한 선물이에요. 아직 안 온 사람이 같은 걸 고르기 쉬우니 링크를 먼저 보내 두세요.` : "뒤에 온 사람이 같은 걸 적으면 그 사람에게 알려 줄게요."];

  const send = async () => setSent(await shareText(`${title} 선물, 뭐 샀는지는 말 안 해도 돼. 적으면 겹쳤는지만 알려 줘.`, `${location.origin}/party/${id}`));
  const calendar = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([calendarFile({ id, title, date: date! }, `${location.origin}/party/${id}`)], { type: "text/calendar" }));
    a.download = "gift-party.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  const link = "min-h-11 px-2 underline underline-offset-4";

  return (
    <>
      <section className={s.hero} data-mood={clash === "same" ? "caught" : clash === "clear" ? "fresh" : undefined} aria-label="선물 파티">
        <div className={s.top}>
          {head}
          <h1 className={`title ${s.title}`}>{title}</h1>
          <p className={s.lead} data-testid="state">
            {date && `${koDate(date)}(${dday(date)}), `}
            {party.guests.length === 1 && mine ? "나 말고는 아직 안 왔어요" : party.guests.length ? `${party.guests.length}명이 왔고 ${party.clashes ? `${party.clashes}명이 겹쳤어요` : "겹친 선물은 없어요"}` : "아직 아무도 안 왔어요"}
          </p>
        </div>
        <div className={s.stage}>
          <div className={`${s.room} ${s.party}`} data-open data-size={others.length > 6 ? "many" : others.length > 3 ? "some" : "few"}>
            <Bunting />
            {others.length ? (
              <ul className={s.guests} data-testid="party-guests">
                {others.map((g) => (
                  <li key={g.i}>
                    <span className={s.body}>
                      <GuestFace n={g.i} size={50} />
                      <Box className={s.box} open={false} tone={g.i} />
                    </span>
                    <small>{g.name}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={s.empty}>{mine ? "링크를 보내고 손님을 기다려요" : "이름과 선물을 적고 초인종을 누르세요"}</p>
            )}
          </div>
          <div className={s.me} data-caught={clash === "same" || undefined}>
            <Box className={s.mine} open={false} tone={6} />
            <Thief size={66} carrying />
            {gift.trim() && <b className={s.mytag}>{gift.trim()}</b>}
          </div>
          {clash === "same" && (
            <p className={`title ${s.stamp}`} aria-hidden>
              겹쳤다!
            </p>
          )}
        </div>
        <div className={s.dock}>
          {edit ? (
            <form
              className={s.form}
              onSubmit={(e) => {
                e.preventDefault();
                ring();
              }}
            >
              <div className="flex gap-2">
                <label className="w-[108px] shrink-0">
                  <span className={s.cap}>내 이름</span>
                  <input className={s.field} value={name} onChange={(e) => (setName(e.target.value), setWarn(""))} placeholder="막내" maxLength={10} autoComplete="off" data-testid="name" />
                </label>
                <label className="min-w-0 flex-1">
                  <span className={s.cap}>내 선물, 남에게는 안 보여요</span>
                  <input ref={input} className={s.field} value={gift} onChange={(e) => (setGift(e.target.value), setWarn(""))} placeholder="예: 정관장 홍삼" maxLength={24} autoComplete="off" enterKeyHint="done" data-testid="gift" />
                </label>
              </div>
              <button className="gbtn mt-2.5 h-14 w-full text-[20px]" disabled={busy} data-testid="ring">
                {busy ? "초인종 울리는 중" : "초인종 누르기"}
              </button>
              <div className="flex min-h-11 items-center justify-center text-center text-[14px] font-bold" role="status">
                {warn ? (
                  <span className="text-bad">{warn}</span>
                ) : asks.length && (!mine || ask) ? (
                  <button type="button" className={`${link} text-fg/80`} onClick={() => setList(true)} data-testid="any">
                    덜 뻔한 선물 보기
                  </button>
                ) : null}
              </div>
            </form>
          ) : (
            <>
              <div role="status" className={s.words}>
                <p className="title text-[25px] leading-tight" data-testid="line">
                  {line}
                </p>
                <p className="mt-1 text-[14.5px] leading-snug text-fg/85">{more}</p>
              </div>
              {clash === "same" ? (
                <button className="gbtn h-14 w-full text-[19px]" disabled={!mine?.ringsLeft} onClick={() => (setGift(""), setEdit(true), setTimeout(() => input.current?.focus(), 0))} data-testid="change">
                  {mine?.ringsLeft ? `선물 바꾸기 (${mine.ringsLeft}번 남음)` : "초인종을 다 썼어요"}
                </button>
              ) : (
                <button className="gbtn h-14 w-full text-[19px]" onClick={send} data-testid="send">
                  {party.guests.length < MAX_GUESTS ? "같이 갈 사람에게 보내기" : "파티 링크 보내기"}
                </button>
              )}
              <div className="mt-1 flex min-h-11 items-center justify-center gap-3 text-[14px] font-bold text-fg/80">
                {sent ? (
                  <span role="status">{sent}</span>
                ) : (
                  <>
                    {clash === "same" ? (
                      <button className={link} onClick={send}>
                        링크 보내기
                      </button>
                    ) : (
                      !!mine?.ringsLeft && (
                        <button className={link} onClick={() => setEdit(true)} data-testid="change">
                          선물 바꾸기
                        </button>
                      )
                    )}
                    {date && (
                      <button className={link} onClick={calendar} data-testid="calendar">
                        달력에 넣기
                      </button>
                    )}
                  </>
                )}
              </div>
            </>
          )}
          <SourceLine weekLabel={weekLabel} demo={demo} href={ask ? genrankQuestionUrl(ask.slug) : undefined} className="mt-1 text-center text-fg/80" />
        </div>
      </section>
      {list && <LessList asks={ask ? [ask] : asks} onPick={(g) => (setList(false), setGift(g), setWarn(""))} onClose={() => setList(false)} />}
    </>
  );
}

/** AI 한 곳만 말한 선물. 파티에서는 종류까지 붙여 넣는다 */
function LessList({ asks, onPick, onClose }: { asks: GiftAsk[]; onPick: (g: string) => void; onClose: () => void }) {
  const rows = asks.flatMap((a) => {
    const def = giftDef(a.slug);
    return lessCommon(a, asks.length > 1 ? 2 : 8).map((i) => fullName(i.name, def));
  });
  return (
    <Modal label="덜 뻔한 선물" onClose={onClose}>
      <h2 className="title pr-14 text-[24px] leading-tight">AI 한 곳만 말한 선물</h2>
      <p className="mt-1 pr-14 text-[14.5px] leading-snug text-fg/80">덜 흔한 것이지 더 좋다는 뜻은 아니에요.</p>
      <ul className="mt-3 max-h-[52dvh] overflow-y-auto overscroll-contain" data-testid="picks">
        {rows.map((g) => (
          <li key={g} className="border-t-[1.5px] border-line">
            <button className="min-h-[52px] w-full py-2 text-left text-[17px] font-bold" onClick={() => onPick(g)}>
              {g}
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
