"use client";
import { RAID } from "@/lib/economy/constants";
import * as fmt from "@/lib/client/format";
import { SourceLine } from "@/app/_components/Source";
import { useGame } from "./store";
import { useCategory, useLiveCoins, useNow } from "./hooks";

export function Hud() {
  const state = useGame((s) => s.state)!;
  const snap = useGame((s) => s.snap)!;
  const setTab = useGame((s) => s.setTab);
  const coins = useLiveCoins();
  const now = useNow(1000);
  const cat = useCategory();
  const p = state.player;
  const boost = state.boost && state.boost.until > now ? state.boost : null;
  const boostCat = boost ? cat(boost.category) : undefined;

  return (
    <header className="sticky top-0 z-30 bg-[#2a2340]/95 px-3 pb-2 pt-[max(env(safe-area-inset-top),8px)] text-white backdrop-blur">
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-black/30 px-3 py-1.5" aria-label="코인">
          <span className="text-2xl" aria-hidden>
            🪙
          </span>
          <div className="min-w-0">
            <div className="truncate text-[22px] font-black leading-6 tabular-nums" data-testid="coins">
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
