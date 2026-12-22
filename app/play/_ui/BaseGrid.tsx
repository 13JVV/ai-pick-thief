"use client";
import { useEffect, useRef } from "react";
import { ECONOMY, RARITY, TRAIT } from "@/lib/economy/constants";
import * as fmt from "@/lib/client/format";
import * as fx from "@/lib/client/fx";
import { BrandCharacter } from "@/app/_components/BrandCharacter";
import { CoinIcon } from "@/app/_components/CoinIcon";
import { useGame } from "./store";
import { useCategory, useLiveCoins } from "./hooks";

/** 환생할수록 간판이 바뀐다: 나무 → 은 → 금 → 네온 */
const SIGNS = ["sign-wood", "sign-silver", "sign-gold", "sign-neon"] as const;

export function BaseGrid() {
  const state = useGame((s) => s.state)!;
  const openCard = useGame((s) => s.openCard);
  const cat = useCategory();
  const p = state.player;
  const bySlot = new Map(p.units.map((u) => [u.slot, u]));
  const firstEmpty = Array.from({ length: p.slotCount }, (_, i) => i).find((i) => !bySlot.has(i));
  useIncomeTicker();

  return (
    <section aria-label="내 기지" className="px-3 pt-3">
      <div className="shop-wall relative overflow-hidden rounded-3xl px-2 pb-2 pt-3">
        <div className="flex justify-center">
          <h2 className={`${SIGNS[Math.min(p.rebirths, SIGNS.length - 1)]} relative rounded-xl px-4 py-1 text-center text-[15px] font-black leading-5`}>
            {p.nickname}의 가게
            {p.rebirths > 0 && <span className="ml-1 text-[11px]">★{p.rebirths}</span>}
          </h2>
        </div>
        <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] font-semibold text-white/75">
          <span>
            진열대 {p.units.length}/{p.slotCount}칸
          </span>
          <span className="inline-flex items-center gap-0.5">
            순자산 <CoinIcon size={12} /> {fmt.coins(p.netWorth)}
          </span>
        </div>
        <div className="mt-1 grid grid-cols-5 gap-x-1 gap-y-2" data-testid="base-grid">
          {Array.from({ length: p.slotCount }, (_, i) => {
            const u = bySlot.get(i);
            if (!u)
              return (
                <div key={i} className="flex aspect-[4/5] flex-col items-center justify-end" aria-label="빈 진열대">
                  <span className={`mb-1 text-[18px] font-black ${i === firstEmpty ? "next-slot text-amber-200" : "text-white/15"}`}>+</span>
                  <span className="pedestal pedestal-empty" />
                </div>
              );
            const c = cat(u.category);
            const rare = u.rarity !== "common";
            return (
              <button
                key={u.id}
                onClick={() => openCard(u.brandKey, u.id)}
                className="relative flex aspect-[4/5] flex-col items-center justify-end text-center"
                aria-label={`${u.name} 정보 보기`}
                data-testid="base-unit"
                data-unit-id={u.id}
              >
                {u.traits.length > 0 && (
                  <span className="absolute left-0 top-0 z-10 text-[10px] leading-none">{u.traits.map((t) => TRAIT[t].badge).join("")}</span>
                )}
                {u.vault && (
                  <span className="vault-dome pointer-events-none absolute inset-x-0.5 bottom-[14px] top-0.5 z-10" title="금고: 털리지 않아요">
                    <span className="absolute right-0.5 top-0 text-[11px]">🔒</span>
                  </span>
                )}
                <span className="relative z-[1] -mb-2">
                  <BrandCharacter category={u.category} name={u.name} color={c?.color} rarity={u.rarity} cosmetic={u.cosmetic} size={50} seed={i} sleepy={!u.inSnapshot} animate={u.inSnapshot} />
                </span>
                <span className="pedestal" style={rare ? { ["--rim" as string]: RARITY[u.rarity].color } : undefined} />
                <span className="name-plate mt-0.5 line-clamp-1 w-full rounded px-0.5 text-[11px] font-bold leading-[14px]">{u.name}</span>
                <span className="text-[11px] font-black leading-3 text-emerald-300 tabular-nums">+{fmt.rate(u.income)}/초</span>
              </button>
            );
          })}
        </div>
      </div>
      {p.units.length <= 2 && (
        <p className="mt-1.5 text-[11px] text-white/50">브랜드를 누르면 AI 6곳의 추천 수와 8주 순위를 볼 수 있어요. 금고 {ECONOMY.vaultSlots}칸은 털리지 않아요.</p>
      )}
    </section>
  );
}

/**
 * 방치형 수입을 눈으로: 진열대 브랜드를 돌아가며 "+N"을 띄운다.
 * N 은 그 브랜드가 지난번 표시 뒤로 실제로 번 코인이라 화면에 뜬 숫자의 합이 실제 수입과 같다.
 */
function useIncomeTicker() {
  const units = useGame((s) => s.state?.player.units ?? []);
  const tab = useGame((s) => s.tab);
  const ref = useRef({ units, i: 0 });
  ref.current.units = units;
  useEffect(() => {
    if (tab !== "base") return;
    const STEP = 650;
    const id = setInterval(() => {
      if (document.visibilityState !== "visible" || fx.reducedMotion() || document.querySelector('[role="dialog"]')) return;
      const list = ref.current.units.filter((u) => u.inSnapshot && u.income > 0);
      if (!list.length) return;
      const u = list[ref.current.i++ % list.length];
      const el = document.querySelector(`[data-unit-id="${u.id}"] svg`);
      const at = fx.centerOf(el);
      // 위쪽 정보 띠나 아래 메뉴에 가려진 진열대에서는 숫자를 띄우지 않는다
      const top = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      if (!at || at.y < top + 20 || at.y > innerHeight - 64) return;
      const earned = (u.income * STEP * list.length) / 1000;
      void fx.floatText({ x: at.x, y: at.y - 6 }, `+${fmt.rate(earned)}`, { size: 12, rise: 22 });
      fx.squash(document.getElementById("hud-coin"), 0.35);
    }, STEP);
    return () => clearInterval(id);
  }, [tab]);
}

export function RebirthPanel() {
  const state = useGame((s) => s.state)!;
  const act = useGame((s) => s.act);
  const coins = useLiveCoins(500);
  const p = state.player;
  const pct = Math.min(1, coins / p.rebirth.cost);
  const ready = coins >= p.rebirth.cost && p.rebirth.hasMythic;
  return (
    <section id="rebirth" className="mx-3 mt-3 rounded-2xl bg-black/25 p-3 text-white">
      <div className="flex items-center justify-between text-[13px]">
        <b>🔁 환생 {p.rebirths + 1}회차</b>
        <span className="flex items-center gap-1 text-white/70">
          <CoinIcon size={14} />
          {fmt.coins(p.rebirth.cost)} + 신화 1개 {p.rebirth.hasMythic ? "✅" : "❌"}
        </span>
      </div>
      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/15">
        <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-rose-400 transition-[width]" style={{ width: `${pct * 100}%` }} />
      </div>
      <p className="mt-1 text-[11px] text-white/60">
        환생하면 수입 배수 +1, 칸 +{ECONOMY.slotsPerRebirth}, 방어 슬롯 +1. 코인과 브랜드는 초기화되고 금고 {ECONOMY.vaultSlots}칸만 남아요. 신화는 AI 창고 맨 위 가운데 받침대에 있어요!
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
