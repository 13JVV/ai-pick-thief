"use client";
import { useEffect, useRef, useState } from "react";
import { ECONOMY, RARITY, TRAIT } from "@/lib/economy/constants";
import * as fmt from "@/lib/client/format";
import * as fx from "@/lib/client/fx";
import { BrandCharacter } from "@/app/_components/BrandCharacter";
import { CoinIcon } from "@/app/_components/CoinIcon";
import { GameIcon, TraitIcon } from "@/app/_components/GameIcon";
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
      <div className="shop-wall relative rounded-t-lg rounded-b-[14px] px-2 pb-2">
        <div className="awning -mx-3.5" aria-hidden />
        <div className="-mt-4 flex justify-center">
          <h2 className={`${SIGNS[Math.min(p.rebirths, SIGNS.length - 1)]} relative rounded-[7px] px-5 py-1.5 text-center text-[16px] font-black leading-5`}>
            {p.nickname}의 가게
            {p.rebirths > 0 && <span className="ml-1.5 text-[12px]">환생 {p.rebirths}</span>}
          </h2>
        </div>
        <div className="mt-1.5 flex items-center justify-between px-1 text-[12px] font-semibold text-fg/75">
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
                  <span className={`mb-1 text-[18px] font-black ${i === firstEmpty ? "next-slot text-hl" : "text-fg/75"}`}>+</span>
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
                  <span className="absolute left-0 top-0 z-10 flex flex-col">
                    {u.traits.map((t) => (
                      <TraitIcon key={t} trait={t} size={17} title={TRAIT[t].label} />
                    ))}
                  </span>
                )}
                {u.vault && (
                  <span className="vault-dome pointer-events-none absolute inset-x-0.5 bottom-[14px] top-0.5 z-10" title="금고: 털리지 않아요">
                    <GameIcon name="lock" size={18} className="absolute right-0 top-0" />
                  </span>
                )}
                <span className="relative z-[1] -mb-2">
                  <BrandCharacter category={u.category} name={u.name} color={c?.color} rarity={u.rarity} cosmetic={u.cosmetic} size={50} seed={i} sleepy={!u.inSnapshot} animate={u.inSnapshot} />
                </span>
                <span className="pedestal" style={rare ? { ["--rim" as string]: RARITY[u.rarity].color } : undefined} />
                <span className="name-plate mt-0.5 line-clamp-1 w-full rounded px-0.5 text-[12px] font-bold leading-[14px]">{u.name}</span>
                <span className="text-[12px] font-black leading-3 text-good tabular-nums">+{fmt.rate(u.income)}/초</span>
              </button>
            );
          })}
        </div>
      </div>
      {p.units.length <= 2 && (
        <p className="mt-1.5 text-[12px] text-fg/75">브랜드를 누르면 AI 6곳의 추천 수와 8주 순위를 볼 수 있어요. 금고 {ECONOMY.vaultSlots}칸은 털리지 않아요.</p>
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
  // 되돌릴 수 없는 일이라 한 번 더 누르게 한다
  const [ask, setAsk] = useState(false);
  return (
    <section id="rebirth" className="relative mx-3 mt-5 pl-[62px] text-fg">
      <GameIcon name="rebirth" size={52} className="absolute left-0 top-0" />
      <div className="flex items-center justify-between text-[13px]">
        <b className="text-[16px] font-black">환생 {p.rebirths + 1}회차</b>
        <span className="flex items-center gap-1 font-bold">
          <CoinIcon size={14} />
          {fmt.coins(p.rebirth.cost)} + 신화 1개
          <GameIcon name={p.rebirth.hasMythic ? "check" : "cross"} size={17} title={p.rebirth.hasMythic ? "있음" : "없음"} />
        </span>
      </div>
      <div className="gauge gauge-gold mt-1 h-4">
        <span style={{ width: `${pct * 100}%` }} />
      </div>
      <p className="mt-1.5 text-[12px] text-fg/75">
        환생하면 수입 배수 +1, 칸 +{ECONOMY.slotsPerRebirth}, 방어 슬롯 +1. 코인과 브랜드는 초기화되고 금고 {ECONOMY.vaultSlots}칸만 남아요. 신화는 AI 창고 맨 위 가운데 받침대에 있어요!
      </p>
      {ready && (
        <button
          onClick={() => {
            if (!ask) return setAsk(true);
            setAsk(false);
            void act({ type: "rebirth" }, "환생 성공! 수입 배수가 올랐어요");
          }}
          className={`gbtn mt-2 w-full ${ask ? "gbtn-red" : "gbtn-gold"}`}
        >
          {ask ? "코인과 금고 밖 브랜드가 사라져요. 환생할까요?" : "지금 환생하기"}
        </button>
      )}
    </section>
  );
}
