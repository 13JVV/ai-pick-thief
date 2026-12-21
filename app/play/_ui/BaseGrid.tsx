"use client";
import { ECONOMY, TRAIT } from "@/lib/economy/constants";
import * as fmt from "@/lib/client/format";
import { BrandCharacter, RarityBadge } from "@/app/_components/BrandCharacter";
import { useGame } from "./store";
import { useCategory, useLiveCoins } from "./hooks";

export function BaseGrid() {
  const state = useGame((s) => s.state)!;
  const openCard = useGame((s) => s.openCard);
  const cat = useCategory();
  const p = state.player;
  const bySlot = new Map(p.units.map((u) => [u.slot, u]));

  return (
    <section aria-label="내 기지" className="px-3 pt-3">
      <div className="mb-1.5 flex items-center justify-between text-white">
        <h2 className="text-[15px] font-black">
          🏠 {p.nickname}의 가게 <span className="text-[12px] font-semibold text-white/60">({p.units.length}/{p.slotCount}칸)</span>
        </h2>
        <span className="text-[12px] text-white/70">순자산 🪙{fmt.coins(p.netWorth)}</span>
      </div>
      <div className="grid grid-cols-5 gap-1.5" data-testid="base-grid">
        {Array.from({ length: p.slotCount }, (_, i) => {
          const u = bySlot.get(i);
          if (!u)
            return (
              <div key={i} className="flex aspect-[4/5] items-center justify-center rounded-xl border-2 border-dashed border-white/15 text-[11px] text-white/30">
                빈 칸
              </div>
            );
          const c = cat(u.category);
          return (
            <button
              key={u.id}
              onClick={() => openCard(u.brandKey, u.id)}
              className="pop relative flex aspect-[4/5] flex-col items-center justify-start rounded-xl bg-paper px-0.5 pt-0.5 text-center shadow-[0_3px_0_rgba(0,0,0,0.35)]"
              aria-label={`${u.name} 정보 보기`}
              data-testid="base-unit"
            >
              {u.vault && <span className="absolute right-0.5 top-0.5 text-[12px]" title="금고">🔐</span>}
              <BrandCharacter color={c?.color ?? "#999"} icon={c?.icon ?? "❓"} rarity={u.rarity} cosmetic={u.cosmetic} size={42} seed={i} sleepy={!u.inSnapshot} />
              <span className="line-clamp-1 w-full text-[11px] font-bold leading-4">{u.name}</span>
              <span className="flex items-center gap-0.5">
                <RarityBadge rarity={u.rarity} className="!text-[10px] !leading-4" />
                <span className="text-[10px]">{u.traits.map((t) => TRAIT[t].badge).join("")}</span>
              </span>
              <span className="text-[10px] font-bold text-emerald-700 tabular-nums">+{fmt.rate(u.income)}/초</span>
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-[11px] text-white/50">브랜드를 누르면 AI 6곳의 추천 수·8주 순위·금고·판매를 볼 수 있어요. 금고 {ECONOMY.vaultSlots}칸은 털리지 않아요.</p>
    </section>
  );
}

export function RebirthPanel() {
  const state = useGame((s) => s.state)!;
  const act = useGame((s) => s.act);
  const coins = useLiveCoins(500);
  const p = state.player;
  const pct = Math.min(1, coins / p.rebirth.cost);
  const ready = coins >= p.rebirth.cost && p.rebirth.hasMythic;
  return (
    <section className="mx-3 mt-3 rounded-2xl bg-black/25 p-3 text-white">
      <div className="flex items-center justify-between text-[13px]">
        <b>🔁 환생 {p.rebirths + 1}회차</b>
        <span className="text-white/70">
          🪙{fmt.coins(p.rebirth.cost)} + 신화 1개 {p.rebirth.hasMythic ? "✅" : "❌"}
        </span>
      </div>
      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/15">
        <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-rose-400 transition-[width]" style={{ width: `${pct * 100}%` }} />
      </div>
      <p className="mt-1 text-[11px] text-white/60">
        환생하면 수입 배수 +1, 칸 +{ECONOMY.slotsPerRebirth}, 방어 슬롯 +1. 코인과 브랜드는 초기화되고 금고 {ECONOMY.vaultSlots}칸만 남아요. 신화는 AI 창고 0번 받침대에 있어요!
      </p>
      {ready && (
        <button
          onClick={() => {
            if (confirm("환생할까요? 코인과 금고 밖 브랜드가 초기화돼요.")) void act({ type: "rebirth" }, "환생 성공! 수입 배수가 올랐어요");
          }}
          className="mt-2 h-11 w-full rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 font-black"
        >
          지금 환생하기
        </button>
      )}
    </section>
  );
}
