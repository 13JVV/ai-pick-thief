"use client";
// 실제 크기 맞추기: 카드나 동전을 화면에 대고 그림이 꼭 맞을 때까지 막대를 민다.
import { useEffect, useRef, useState } from "react";
import { RULERS, okScale, rulerRange, scaleFrom, toPx, type Ruler } from "@/lib/hole";
import s from "./hole.module.css";

export function Fit({ start, onDone, onCancel }: { start: number; onDone: (scale: number) => void; onCancel: () => void }) {
  const [ruler, setRuler] = useState<Ruler>("card");
  const [scale, setScale] = useState(start);
  const [room, setRoom] = useState(360);
  const pad = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = pad.current;
    if (!el) return;
    const see = new ResizeObserver(() => setRoom(el.clientWidth));
    see.observe(el);
    el.scrollIntoView({ block: "start" });
    return () => see.disconnect();
  }, []);

  const { min, max } = rulerRange(ruler, room);
  const px = Math.min(max, Math.max(min, toPx(RULERS[ruler].mm, scale)));
  const set = (to: number) => {
    const next = scaleFrom(ruler, Math.min(max, Math.max(min, to)));
    if (okScale(next)) setScale(next);
  };

  return (
    <div data-testid="fit">
      <div ref={pad} className={s.pad}>
        {ruler === "card" ? (
          <div className={s.card} style={{ width: px }} data-testid="ruler">
            <span>카드를 세워서 여기에 대세요</span>
            <small>위쪽은 휴대폰 밖으로 나가도 돼요</small>
          </div>
        ) : (
          <div className={s.coin} style={{ width: px, height: px, background: "#d3d6d8" }} data-testid="ruler">
            500
          </div>
        )}
      </div>
      <p className="mt-3 text-[16px] font-bold leading-snug">{RULERS[ruler].label} 양쪽 끝이 그림과 꼭 맞을 때까지 미세요.</p>
      <div className="mt-1 flex items-center gap-2">
        <button className="gbtn gbtn-plain h-12 w-12 shrink-0 text-[22px]" onClick={() => set(px - 1)} aria-label="조금 작게">
          −
        </button>
        <input type="range" min={min} max={max} step={0.5} value={px} onChange={(e) => set(Number(e.target.value))} aria-label="그림 크기" className={s.range} data-testid="size" />
        <button className="gbtn gbtn-plain h-12 w-12 shrink-0 text-[22px]" onClick={() => set(px + 1)} aria-label="조금 크게">
          +
        </button>
      </div>
      <button className="gbtn mt-2 h-14 w-full text-[19px]" onClick={() => onDone(scaleFrom(ruler, px))} data-testid="fitted">
        꼭 맞아요
      </button>
      <div className="flex justify-between text-[14px] font-bold">
        <button className="min-h-11 underline underline-offset-4" onClick={() => setRuler(ruler === "card" ? "coin" : "card")} data-testid="swap">
          {ruler === "card" ? "500원 동전으로 맞추기" : "카드로 맞추기"}
        </button>
        <button className="min-h-11 underline underline-offset-4" onClick={onCancel}>
          나중에 하기
        </button>
      </div>
    </div>
  );
}
