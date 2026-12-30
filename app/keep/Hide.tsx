"use client";
// 내 후보를 적어 숨기는 칸. 떠보기를 만들 때와 형제가 함께 숨길 때 같이 쓴다.
import { useRef, useState } from "react";
import { ART_NAME, PEOPLE, artOf, type Art, type KeepItem, type Who } from "@/lib/keep";
import { GiftArt, tones } from "./GiftArt";
import s from "./keep.module.css";
import { Trouble } from "./Trouble";

const HINT: Record<Who, string> = { 엄마: "예: 수면 양말", 아빠: "예: 등산 양말", 친구: "예: 핸드크림" };
export interface Hidden {
  who: Who;
  gift: string;
  art: Art | null;
  cash: boolean;
}

export function Hide({ who: first, choose, near, only, hint, label, send }: {
  who: Who;
  /** 받을 사람과 용돈 봉투를 고르게 할지. 형제가 함께 숨길 때는 이미 정해져 있다 */
  choose: boolean;
  near: Pick<KeepItem, "name" | "art">[];
  /** 한 종류만 있는 진열장이면 그 그림 */
  only?: Art;
  hint?: string;
  label: string;
  send: (h: Hidden) => Promise<void>;
}) {
  const [who, setWho] = useState(first);
  const [gift, setGift] = useState("");
  const [art, setArt] = useState<Art | null>(null);
  const [ask, setAsk] = useState(false);
  const [cash, setCash] = useState(false);
  const [warn, setWarn] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const known = only ?? artOf(gift);
  const drawn = known ?? art;
  const tone = tones(near);
  const beside = (from: number) => near.slice(from, from + 2).map((p, i) => <GiftArt key={p.name} art={p.art} tone={tone[from + i]} size={52} />);

  const submit = async () => {
    if (busy) return;
    if (gift.trim().length < 2) {
      setWarn("살까 말까 하는 선물을 적어 주세요");
      return input.current?.focus();
    }
    if (!drawn && !ask) {
      input.current?.blur();
      return setAsk(true);
    }
    setBusy(true);
    setWarn("");
    try {
      await send({ who, gift: gift.trim(), art: drawn, cash });
    } catch (e) {
      if ((e as { code?: string }).code === "art") setAsk(true);
      setWarn((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <>
      <div className={s.scene}>
        <div className={s.row} aria-hidden>
          {beside(0)}
          <span className={s.slot}>
            <GiftArt art={drawn} size={72} />
          </span>
          {beside(2)}
        </div>
        <p className={s.name}>{gift.trim() || "내 선물"}</p>
      </div>
      <div className={s.floor} data-over>
        <form
          className={s.dock}
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          {choose && (
            <div className={`${s.who} mb-3`} role="group" aria-label="누구에게 줄 선물인가요">
              {PEOPLE.map((p) => (
                <button key={p} type="button" aria-pressed={p === who} onClick={() => setWho(p)}>
                  {p}
                </button>
              ))}
            </div>
          )}
          <label className="block">
            <span className="text-[14.5px] font-bold">살까 말까 하는 선물</span>
            <input
              ref={input}
              className={`${s.field} mt-1`}
              value={gift}
              onChange={(e) => {
                setGift(e.target.value);
                setWarn("");
              }}
              placeholder={hint ?? HINT[who]}
              maxLength={16}
              autoComplete="off"
              enterKeyHint="done"
              data-testid="gift"
            />
          </label>
          {ask && !known && (
            <>
              <p className="mt-2 text-[14.5px] font-bold" role="status">
                비슷한 그림을 골라 주세요. 혼자 다르면 들켜요
              </p>
              <div className={s.arts} role="group" aria-label="비슷한 그림">
                {(Object.keys(ART_NAME) as Art[]).map((a) => (
                  <button key={a} type="button" aria-pressed={a === art} aria-label={ART_NAME[a]} onClick={() => (setArt(a), setWarn(""))}>
                    <GiftArt art={a} size={40} />
                  </button>
                ))}
              </div>
            </>
          )}
          {choose && (
            <label className="mt-1 flex min-h-11 items-center gap-2.5 text-[15px]">
              <input type="checkbox" className="size-5 accent-[#e3603f]" checked={cash} onChange={(e) => setCash(e.target.checked)} data-testid="cash" />
              용돈 봉투도 같이 섞기
            </label>
          )}
          <p className="min-h-[22px] text-[14px] font-bold text-bad" role="status">
            {warn}
          </p>
          <Trouble busy={busy} keep="적은 선물은 그대로 있어요." />
          <button className="gbtn h-14 w-full text-[19px]" disabled={busy} data-testid="make">
            {busy ? "섞는 중" : label}
          </button>
        </form>
      </div>
    </>
  );
}
