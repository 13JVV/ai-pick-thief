"use client";
// 도둑이 온 진열장. 덜 아까운 것을 누르면 도둑 자루로 날아가고, 하나가 남으면 끝난다.
import { useEffect, useRef, useState } from "react";
import { Thief } from "@/app/_components/Thief";
import { flyClone, haptic, squash } from "@/lib/client/fx";
import { sfx } from "@/lib/client/sound";
import type { Art } from "@/lib/keep";
import { GiftArt, tones } from "./GiftArt";
import s from "./keep.module.css";

const soundOn = () => localStorage.getItem("apt_sound") !== "off";
const SAYS = ["", "쳇, 이건 못 가져가겠네", "마지막이야. 둘 중 하나!", "셋 남았네. 슬슬 아깝지?", "좋아, 하나 더", "그것부터? 다음!", "하나만 남기고 다 내놔!"];

/** onMove: 내주거나 돌려받을 때마다 지금까지 내준 자리(처음 열었을 때는 빈 목록). end: 하나만 남았을 때 아래 판에 넣을 것. 내준 순서(남은 것이 맨 뒤)를 받는다. onOver: 하나만 남은 순간 한 번 */
export function Shelf({ items, onMove, onOver, end }: { items: { name: string; art: Art | null }[]; onMove?: (gone: number[]) => void; onOver?: (order: number[]) => void; end: (order: number[], again: () => void) => React.ReactNode }) {
  const [gone, setGone] = useState<number[]>([]);
  const tone = tones(items);
  const move = useRef(onMove);
  useEffect(() => void move.current?.(gone), [gone]);
  const sack = useRef<HTMLSpanElement>(null);
  const left = items.length - gone.length;
  const over = left === 1;
  const kept = over ? items.findIndex((_, i) => !gone.includes(i)) : -1;

  const give = (i: number, e: React.MouseEvent<HTMLButtonElement>) => {
    if (over || gone.includes(i)) return;
    const art = e.currentTarget.querySelector("svg");
    setGone([...gone, i]);
    haptic(18);
    const last = left === 2;
    if (last) onOver?.([...gone, i, items.findIndex((_, j) => j !== i && !gone.includes(j))]);
    if (soundOn()) sfx.pickup();
    if (art && sack.current)
      flyClone(art, sack.current, 480).then(() => {
        squash(sack.current, 1.3);
        if (last && soundOn()) sfx.win();
      });
  };

  return (
    <>
      <div className={s.scene}>
        {!over && <p className={s.hint}>덜 아까운 것부터 눌러서 내주세요</p>}
        <ul className={s.shelf} data-over={over || undefined} data-testid="shelf">
          {items.map((it, i) => (
            <li key={i} data-gone={gone.includes(i) || undefined} data-kept={i === kept || undefined}>
              <button type="button" onClick={(e) => give(i, e)} disabled={over || gone.includes(i)} aria-label={gone.includes(i) ? `${it.name}, 내줬어요` : `${it.name} 내주기`}>
                <GiftArt art={it.art} tone={tone[i]} size={76} className={s.art} />
                <b>{it.name}</b>
              </button>
            </li>
          ))}
        </ul>
        {over && (
          <span className={s.run} aria-hidden>
            <Thief size={64} />
          </span>
        )}
      </div>
      <div className={s.floor} data-over={over || undefined}>
        {over ? (
          <div className={s.dock}>{end([...gone, kept], () => setGone([]))}</div>
        ) : (
          <>
            <div className={s.thief} aria-hidden>
              <Thief size={96} />
              <span ref={sack} className={s.sack} style={{ "--n": gone.length } as React.CSSProperties}>
                <svg viewBox="0 0 64 64" width="100%" height="100%">
                  <path d="M24 16q-22 14-19 34 1 10 27 10t27-10q3-20-19-34l6-10H18z" fill="#fff1dc" stroke="#33231f" strokeWidth="3" strokeLinejoin="round" />
                  <path d="M22 17h20" stroke="#e3603f" strokeWidth="5" strokeLinecap="round" />
                </svg>
              </span>
            </div>
            <div className={s.side}>
              <p className={s.say} role="status" data-testid="say">
                {SAYS[left]}
              </p>
              <button type="button" className={s.undo} onClick={() => setGone(gone.slice(0, -1))} disabled={!gone.length} data-testid="undo">
                방금 것 돌려받기
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
