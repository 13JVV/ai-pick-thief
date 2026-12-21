"use client";
import { CONVEYOR, TRAIT } from "@/lib/economy/constants";
import { conveyorItem, mythicBoostActive, visibleSlots, slotAt } from "@/lib/economy/core";
import * as fmt from "@/lib/client/format";
import { sfx } from "@/lib/client/sound";
import { BrandCharacter, RarityBadge } from "@/app/_components/BrandCharacter";
import { useGame } from "./store";
import { useCategory, useLiveCoins, useNow } from "./hooks";

const LIFE = CONVEYOR.intervalMs * CONVEYOR.visible;

export function Conveyor() {
  const snap = useGame((s) => s.snap)!;
  const idx = useGame((s) => s.idx);
  const state = useGame((s) => s.state)!;
  const act = useGame((s) => s.act);
  const toast = useGame((s) => s.toast);
  const sound = useGame((s) => s.sound);
  const now = useNow(500);
  const coins = useLiveCoins(500);
  const cat = useCategory();
  const p = state.player;
  // 화면 오른쪽 끝에서 막 들어오는 칸부터 왼쪽 끝으로 나가는 칸까지
  const slots = [...visibleSlots(now), slotAt(now) + 1].filter((s) => now - s * CONVEYOR.intervalMs < LIFE && s * CONVEYOR.intervalMs <= now);
  const full = p.units.length >= p.slotCount;
  const nextRed = (Math.floor(slotAt(now) / CONVEYOR.redCarpetEverySlots) + 1) * CONVEYOR.redCarpetEverySlots * CONVEYOR.intervalMs;
  const mythicBoost = mythicBoostActive(slotAt(now));

  async function buy(slot: number) {
    const it = conveyorItem(snap, slot);
    if (!it) return;
    if (p.boughtSlots.includes(slot)) return toast("이미 산 브랜드예요");
    if (full) return toast("기지 칸이 가득 찼어요. 브랜드를 팔거나 환생하세요", "bad");
    const free = !p.freeClaimed && (it.rarity === "common" || it.rarity === "rare");
    if (!free && coins < it.price) {
      if (sound) sfx.error();
      return toast(`코인이 ${fmt.coins(it.price - coins)}개 모자라요`, "bad");
    }
    if (sound) (it.rarity === "mythic" || it.rarity === "legendary" ? sfx.rare : sfx.buy)();
    const b = idx.get(it.brandKey);
    await act({ type: "buy", slot }, `${b ? fmt.josa(b.name, ["을", "를"]) : "브랜드를"} 샀어요!`);
  }

  return (
    <section aria-label="컨베이어" className="relative px-3 pt-2">
      <div className="mb-1 flex items-center justify-between text-[12px] text-white/80">
        <span className="font-bold">🛒 컨베이어 {mythicBoost ? <b className="ml-1 rounded bg-red-500 px-1 text-white">신화 확률 10배!</b> : null}</span>
        <span>🎬 레드카펫(전설 보장)까지 {fmt.duration(nextRed - now)}</span>
      </div>
      <div className="relative h-[136px] overflow-hidden rounded-2xl border-2 border-black/40 bg-belt" data-testid="conveyor">
        <div className="belt-floor absolute inset-x-0 bottom-0 h-5 opacity-80" />
        {slots.map((slot) => {
          const it = conveyorItem(snap, slot);
          const b = it && idx.get(it.brandKey);
          if (!it || !b) return null;
          const c = cat(b.category);
          const bought = p.boughtSlots.includes(slot);
          const free = !p.freeClaimed && (it.rarity === "common" || it.rarity === "rare");
          const afford = free || coins >= it.price;
          const delay = -(now - slot * CONVEYOR.intervalMs);
          return (
            <button
              key={slot}
              onClick={() => buy(slot)}
              disabled={bought}
              className={`belt-item absolute top-1.5 flex w-[92px] flex-col items-center rounded-xl px-1 pb-1 pt-0.5 text-center text-white ${it.redCarpet ? "bg-red-500/40 ring-2 ring-amber-300" : "bg-white/10"} ${bought ? "opacity-40" : afford ? "" : "opacity-70"}`}
              style={{ animationDelay: `${delay}ms` }}
              aria-label={`${b.name} ${fmt.coins(it.price)}코인에 사기`}
              data-testid="belt-item"
            >
              <BrandCharacter color={c?.color ?? "#888"} icon={c?.icon ?? "❓"} rarity={b.rarity} cosmetic={it.cosmetic} size={50} seed={slot} />
              <span className="line-clamp-1 w-full text-[12px] font-bold leading-4">{b.name}</span>
              <span className="flex items-center gap-0.5 text-[11px]">
                <RarityBadge rarity={b.rarity} />
                {b.traits.map((t) => (
                  <span key={t} title={TRAIT[t].label}>
                    {TRAIT[t].badge}
                  </span>
                ))}
              </span>
              <span className={`mt-0.5 text-[12px] font-black tabular-nums ${bought ? "" : afford ? "text-amber-300" : "text-rose-300"}`}>
                {bought ? "구매함" : free ? "무료!" : `🪙${fmt.coins(it.price)}`}
              </span>
            </button>
          );
        })}
      </div>
      {full && <p className="mt-1 text-center text-[12px] text-rose-300">기지 칸이 가득 찼어요 ({p.units.length}/{p.slotCount}). 싼 브랜드를 팔거나 환생해 칸을 늘리세요.</p>}
    </section>
  );
}
