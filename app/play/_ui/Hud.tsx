"use client";
import { useEffect, useRef, useState } from "react";
import { RAID } from "@/lib/economy/constants";
import * as fx from "@/lib/client/fx";
import { CoinIcon } from "@/app/_components/CoinIcon";
import * as fmt from "@/lib/client/format";
import { SourceLine } from "@/app/_components/Source";
import { useGame } from "./store";
import { useCategory, useLiveCoins, useNow } from "./hooks";

export function Hud() {
  const state = useGame((s) => s.state)!;
  const snap = useGame((s) => s.snap)!;
  const setTab = useGame((s) => s.setTab);
  const live = useLiveCoins();
  const coins = useRolling(live);
  const numRef = useRef<HTMLDivElement>(null);
  useCoinDelta(state.player.coins, numRef);
  const now = useNow(1000);
  const cat = useCategory();
  const p = state.player;
  const boost = state.boost && state.boost.until > now ? state.boost : null;
  const boostCat = boost ? cat(boost.category) : undefined;

  return (
    <header className="sticky top-0 z-30 bg-[#2a2340]/95 px-3 pb-2 pt-[max(env(safe-area-inset-top),8px)] text-white backdrop-blur">
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-black/30 px-3 py-1.5" aria-label="코인">
          <CoinIcon size={30} id="hud-coin" />
          <div className="min-w-0">
            <div ref={numRef} className="origin-left truncate text-[22px] font-black leading-6 tabular-nums [text-shadow:0_2px_0_#241a38]" data-testid="coins">
              {fmt.coins(coins)}
            </div>
            <div className="text-[12px] font-semibold text-emerald-300 tabular-nums">+{fmt.rate(p.incomeRate)}/초{p.incomeMult > 1 ? ` (×${p.incomeMult})` : ""}</div>
          </div>
        </div>
        <button
          onClick={() => setTab("raid")}
          className="flex h-12 min-w-12 flex-col items-center justify-center rounded-2xl bg-black/30 px-2"
          aria-label={`털이 티켓 ${p.tickets}장`}
        >
          <span className="text-[18px] font-black leading-5">🎟️ {p.tickets}</span>
          <span className="text-[10px] text-white/70">{p.nextTicketAt ? fmt.duration(p.nextTicketAt - now) : `최대 ${RAID.maxTickets}`}</span>
        </button>
        {p.shieldUntil > now && (
          <span className="flex h-12 flex-col items-center justify-center rounded-2xl bg-sky-500/30 px-2 text-[11px]" title="보호막">
            🛡️
            <span>{fmt.duration(p.shieldUntil - now)}</span>
          </span>
        )}
      </div>
      <div className="mt-1 flex items-center justify-between gap-2">
        <SourceLine weekLabel={snap.weekLabel} className="text-white/70" demo={snap.source === "demo"} />
        {boostCat && (
          <span className="truncate rounded-full bg-fuchsia-500/30 px-2 text-[11px]">
            📣 {boostCat.icon}
            {boostCat.label} 소문 ×1.2 · {fmt.duration(boost!.until - now)}
          </span>
        )}
      </div>
    </header>
  );
}

/** 숫자가 크게 바뀌면(구매·털이·수령) 굴러가듯 따라간다. 초당 수입만큼의 작은 변화는 바로 보여 준다 */
function useRolling(target: number): number {
  const [shown, setShown] = useState(target);
  const cur = useRef(target);
  useEffect(() => {
    const from = cur.current;
    const diff = target - from;
    if (Math.abs(diff) < Math.max(3, Math.abs(target) * 0.004) || fx.reducedMotion()) {
      cur.current = target;
      setShown(target);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 480);
      const v = from + diff * (1 - Math.pow(1 - k, 3));
      cur.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return shown;
}

/** 서버가 알려 준 코인이 한 번에 크게 바뀌면 변화량을 띄운다(쓰면 빨강, 벌면 초록) */
function useCoinDelta(serverCoins: number, numRef: React.RefObject<HTMLDivElement | null>) {
  const income = useGame((s) => s.state?.player.incomeRate ?? 0);
  const receivedAt = useGame((s) => s.receivedAt);
  const prev = useRef<{ coins: number; at: number } | null>(null);
  useEffect(() => {
    const p = prev.current;
    prev.current = { coins: serverCoins, at: receivedAt };
    if (!p) return;
    // 그동안 번 초당 수입을 빼고 남은 변화만 본다
    const expected = p.coins + income * ((receivedAt - p.at) / 1000);
    const delta = serverCoins - expected;
    if (Math.abs(delta) < Math.max(10, income * 3)) return;
    const at = fx.centerOf(numRef.current);
    if (!at) return;
    const gain = delta > 0;
    void fx.floatText({ x: at.x + 20, y: at.y + 18 }, `${gain ? "+" : "−"}${fmt.coins(Math.abs(delta))}`, { color: gain ? "#86efac" : "#fda4af", size: 15, rise: gain ? 30 : -18 });
    numRef.current?.animate(
      gain
        ? [{ transform: "scale(1)" }, { transform: "scale(1.18)", color: "#86efac" }, { transform: "scale(1)" }]
        : [{ transform: "scale(1)" }, { transform: "scale(0.9)", color: "#fda4af" }, { transform: "scale(1)" }],
      { duration: 420, easing: "ease-out" },
    );
  }, [serverCoins, receivedAt, income, numRef]);
}
