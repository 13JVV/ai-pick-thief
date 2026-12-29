"use client";
// 실제 크기 맞추기: 카드나 동전을 화면에 대고 그림이 꼭 맞을 때까지 막대를 민다. 다른 것이 눈에 걸리지 않게 화면을 통째로 쓴다.
import { useEffect, useRef, useState } from "react";
import { COINS, RULERS, okScale, rulerRange, scaleFrom, toPx, type Ruler } from "@/lib/hole";
import { Coin } from "./Coin";
import s from "./hole.module.css";

export function Fit({ start, onDone, onCancel }: { start: number; onDone: (scale: number) => void; onCancel: () => void }) {
  const [ruler, setRuler] = useState<Ruler>("card");
  const [scale, setScale] = useState(start);
  const [room, setRoom] = useState(360);
  const pad = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = pad.current;
    const dialog = box.current;
    if (!el || !dialog) return;
    if (!dialog.open) dialog.showModal();
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    const see = new ResizeObserver(() => setRoom(el.clientWidth));
    see.observe(el);
    return () => {
      see.disconnect();
      root.style.overflow = before;
    };
  }, []);

  const { min, max } = rulerRange(ruler, room);
  const px = Math.min(max, Math.max(min, toPx(RULERS[ruler].mm, scale)));
  const set = (to: number) => {
    const next = scaleFrom(ruler, Math.min(max, Math.max(min, to)));
    if (okScale(next)) setScale(next);
  };

  return (
    <dialog
      ref={box}
      className={s.fit}
      aria-label="실제 크기로 맞추기"
      data-testid="fit"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
    >
      <div ref={pad} className={s.pad}>
        {/* 카드를 대면 그림이 가려져서, 양쪽 끝을 알려 주는 선을 아래까지 긋는다 */}
        <i className={s.edges} style={{ width: px }} aria-hidden />
        {ruler === "card" ? (
          <div className={s.card} style={{ width: px, borderRadius: `0 0 ${(px * 3.18) / RULERS.card.mm}px ${(px * 3.18) / RULERS.card.mm}px` }} data-testid="ruler">
            <svg width="46" height="58" viewBox="0 0 46 58" aria-hidden>
              <rect x="2" y="2" width="42" height="54" rx="8" fill="#ffe6ae" stroke="#33231f" strokeWidth="3" />
              <path d="M2 20h13v18H2M44 20H31v18h13M15 20Q23 12 23 2M31 38Q23 46 23 56" fill="none" stroke="#33231f" strokeWidth="2.5" />
            </svg>
            <b>카드를 세워서 여기에 대세요</b>
            <span>위쪽은 휴대폰 밖으로 나가도 돼요</span>
          </div>
        ) : (
          <div data-testid="ruler">
            <Coin coin={COINS[0]} px={px} />
          </div>
        )}
      </div>
      <div className={s.fitDock}>
        <div className={s.tabs} role="group" aria-label="무엇으로 맞출까요">
          {(["card", "coin"] as const).map((r) => (
            <button key={r} aria-pressed={ruler === r} onClick={() => setRuler(r)} data-testid={`by-${r}`}>
              {r === "card" ? "카드" : "500원"}
            </button>
          ))}
        </div>
        <p className="mt-3 text-center text-[16px] font-bold">양쪽 끝이 선에 꼭 맞을 때까지 미세요</p>
        <div className="mt-2 flex items-center gap-3">
          <button className={s.step} onClick={() => set(px - 1)} aria-label="조금 작게">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
              <path d="M3 9h12" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
          </button>
          <input type="range" min={min} max={max} step={0.5} value={px} onChange={(e) => set(Number(e.target.value))} aria-label="그림 크기" className={s.range} data-testid="size" />
          <button className={s.step} onClick={() => set(px + 1)} aria-label="조금 크게">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
              <path d="M3 9h12M9 3v12" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <button className="gbtn mt-3 h-14 w-full text-[19px]" onClick={() => onDone(scaleFrom(ruler, px))} data-testid="fitted">
          꼭 맞아요
        </button>
        <button className="mx-auto mt-1 block min-h-11 px-4 text-[14px] font-bold text-fg/80" onClick={onCancel}>
          나중에 하기
        </button>
      </div>
    </dialog>
  );
}
