"use client";
// 잴 장난감과 조각 고르기. 장난감은 이번 주 GenRank 답에 많이 나온 차례로 보여 준다.
import Link from "next/link";
import { useState } from "react";
import { Modal } from "@/app/play/_ui/Modal";
import { PARTS, type ToyAsk } from "@/lib/hole";
import s from "./hole.module.css";

/** toy 가 null 이면 목록에 없는 장난감 */
export interface Pick {
  ask: number;
  toy: number | null;
  part: string;
}

export function Picker({ asks, start, weekLabel, demo, onPick, onClose }: { asks: ToyAsk[]; start: Pick; weekLabel: string; demo: boolean; onPick: (p: Pick) => void; onClose: () => void }) {
  const [pick, setPick] = useState(start);
  const ask = asks[pick.ask];
  const row = (toy: number | null, name: string, n?: number) => (
    <li key={toy ?? "other"}>
      <button className={s.toy} aria-pressed={pick.toy === toy} onClick={() => setPick({ ...pick, toy })}>
        <span className="min-w-0 flex-1">{name}</span>
        {n !== undefined && (
          <small>
            {ask.asks}번 중 <b>{n}번</b>
          </small>
        )}
      </button>
    </li>
  );
  return (
    <Modal label="잴 장난감 고르기" onClose={onClose}>
      <h2 className="title pr-12 text-[24px] leading-[44px]">무엇을 재 볼까요?</h2>
      <div className={s.chips} role="group" aria-label="장난감 종류">
        {asks.map((a, i) => (
          <button key={a.slug} aria-pressed={pick.ask === i} onClick={() => setPick({ ask: i, toy: 0, part: PARTS[a.kind][0] })} data-testid="kind">
            {a.label}
          </button>
        ))}
      </div>
      <ul className={s.toys} data-testid="toys">
        {ask.toys.map((t, i) => row(i, t.name, t.n))}
        {row(null, "목록에 없는 장난감")}
      </ul>
      <p className="text-[13px] text-fg/80">
        {weekLabel} {demo ? "데모 데이터" : "GenRank"} 기준,{" "}
        <Link href={`/q/${ask.slug}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
          {ask.text}
        </Link>
      </p>
      <h3 className="text-[15px] font-extrabold">어느 조각인가요?</h3>
      <div className={s.chips} role="group" aria-label="조각">
        {PARTS[ask.kind].map((p) => (
          <button key={p} aria-pressed={pick.part === p} onClick={() => setPick({ ...pick, part: p })} data-testid="part">
            {p}
          </button>
        ))}
      </div>
      <div className={s.go}>
        <button className="gbtn h-14 w-full text-[19px]" onClick={() => onPick(pick)} data-testid="picked">
          이걸로 재기
        </button>
      </div>
    </Modal>
  );
}
