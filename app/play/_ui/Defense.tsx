"use client";
import { useState } from "react";
import { BASE_GRID, DEFENSE, type DefenseType } from "@/lib/economy/constants";
import { MAP, PEDESTALS } from "@/lib/economy/raid";
import * as fmt from "@/lib/client/format";
import { CoinIcon } from "@/app/_components/CoinIcon";
import { useGame } from "./store";
import { useLiveCoins } from "./hooks";

export function DefenseTab() {
  const state = useGame((s) => s.state)!;
  const act = useGame((s) => s.act);
  const startRaid = useGame((s) => s.startRaid);
  const coins = useLiveCoins(500);
  const [pick, setPick] = useState<DefenseType | null>(null);
  const [moving, setMoving] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const p = state.player;
  const at = new Map(p.defenses.map((d, i) => [`${d.x},${d.y}`, i]));
  const full = p.defenses.length >= p.defenseSlotCount;

  async function onCell(x: number, y: number) {
    if (!MAP.defenseRows.includes(y)) return;
    const existing = at.get(`${x},${y}`);
    if (moving !== null) {
      if (existing === undefined) await act({ type: "defense", action: "move", index: moving, x, y }, "옮겼어요");
      setMoving(null);
      return;
    }
    if (existing !== undefined) {
      setSelected(selected === existing ? null : existing);
      return;
    }
    setSelected(null);
    if (!pick) return useGame.getState().toast("위에서 방어물을 먼저 고르세요");
    if (await act({ type: "defense", action: "buy", defense: pick, x, y }, `${DEFENSE[pick].label}를 놓았어요`)) setPick(null);
  }

  return (
    <section className="px-3 pt-3 text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-black">🛡️ 방어 배치</h2>
        <span className="text-[13px]">
          슬롯 {p.defenses.length}/{p.defenseSlotCount}
        </span>
      </div>
      <p className="mt-1 text-[13px] text-white/70">방어물을 고른 뒤 맵의 밝은 칸을 누르세요. 털러 온 사람은 이 맵에서 뛰어요.</p>

      <ul className="mt-2 grid grid-cols-5 gap-1.5" aria-label="방어물 고르기">
        {(Object.keys(DEFENSE) as DefenseType[]).map((t) => {
          const info = DEFENSE[t];
          const afford = coins >= info.price;
          return (
            <li key={t}>
              <button
                onClick={() => setPick(pick === t ? null : t)}
                disabled={full}
                aria-pressed={pick === t}
                className={`flex h-[76px] w-full flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-center ${pick === t ? "bg-amber-400 text-ink" : "bg-white/10"} disabled:opacity-40`}
              >
                <span className="text-xl leading-6">{info.icon}</span>
                <b className="text-[12px] leading-4">{info.label}</b>
                <span className={`flex items-center gap-0.5 text-[12px] font-black leading-4 ${afford || pick === t ? "" : "text-rose-300"}`}>
                  <CoinIcon size={12} />
                  {fmt.coins(info.price)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-1.5 min-h-5 text-center text-[13px] text-amber-200" aria-live="polite">
        {full ? "슬롯이 가득 찼어요. 환생하면 1개 늘어요." : pick ? `${DEFENSE[pick].label}: ${DEFENSE[pick].desc}` : ""}
      </p>

      <div className="mx-auto mt-1 grid max-w-[296px] grid-cols-6 overflow-hidden rounded-xl border-4 border-[#1b1630]" style={{ aspectRatio: `${BASE_GRID.cols}/${BASE_GRID.rows}` }} data-testid="defense-grid">
        {Array.from({ length: MAP.rows }, (_, y) =>
          Array.from({ length: MAP.cols }, (_, x) => {
            const i = at.get(`${x},${y}`);
            const d = i !== undefined ? p.defenses[i] : null;
            const ok = MAP.defenseRows.includes(y);
            const ped = PEDESTALS.some((q) => Math.floor(q.x) === x && Math.floor(q.y) === y);
            return (
              <button
                key={`${x},${y}`}
                onClick={() => onCell(x, y)}
                disabled={!ok}
                className={`relative flex aspect-square items-center justify-center text-xl ${(x + y) % 2 ? "bg-[#3b3355]" : "bg-[#433a60]"} ${ok ? (pick || moving !== null ? "ring-1 ring-inset ring-amber-300/60" : "ring-1 ring-inset ring-white/10") : "opacity-60"} ${moving === i || selected === i ? "ring-2 ring-amber-300" : ""}`}
                aria-label={d ? DEFENSE[d.type].label : ok ? `빈 칸 ${x + 1},${y + 1}` : "놓을 수 없는 칸"}
              >
                {d ? DEFENSE[d.type].icon : ped ? <span className="text-[11px] text-white/60">받침대</span> : y === MAP.rows - 1 && x === 3 ? <span className="text-[11px] text-emerald-300">출구</span> : ""}
              </button>
            );
          }),
        )}
      </div>
      {moving !== null && <p className="mt-2 text-center text-[13px] text-amber-300">옮길 빈 칸을 누르세요</p>}
      {selected !== null && p.defenses[selected] && (
        <div className="mt-2 flex items-center gap-2 rounded-xl bg-white/10 p-2 text-[13px]">
          <span className="flex-1">
            {DEFENSE[p.defenses[selected].type].icon} {DEFENSE[p.defenses[selected].type].label}
          </span>
          <button
            className="h-11 rounded-lg bg-white/20 px-3 font-bold"
            onClick={() => {
              setMoving(selected);
              setSelected(null);
            }}
          >
            옮기기
          </button>
          <button
            className="h-11 rounded-lg bg-rose-500 px-3 font-bold"
            onClick={async () => {
              await act({ type: "defense", action: "remove", index: selected }, "치웠어요(50% 환불)");
              setSelected(null);
            }}
          >
            치우기
          </button>
        </div>
      )}

      <button onClick={() => startRaid("self:me")} className="mt-4 h-12 w-full rounded-xl bg-white/15 font-bold">
        🧪 내 기지 시험 주행 (티켓 안 씀)
      </button>
    </section>
  );
}
