"use client";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { CONVEYOR, RUSH, TRAIT } from "@/lib/economy/constants";
import { conveyorItem, mythicBoostActive, rushSlot, visibleSlots, slotAt } from "@/lib/economy/core";
import * as fmt from "@/lib/client/format";
import * as fx from "@/lib/client/fx";
import { sfx } from "@/lib/client/sound";
import { BrandCharacter, RarityBadge } from "@/app/_components/BrandCharacter";
import { CoinIcon } from "@/app/_components/CoinIcon";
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

  const itemAt = (slot: number) => conveyorItem(snap, slot, rushSlot({ rushFrom: p.rush.from, rushUntil: p.rush.until }, slot));

  async function buy(slot: number, btn: HTMLButtonElement) {
    const it = itemAt(slot);
    if (!it) return;
    if (p.boughtSlots.includes(slot)) return toast("이미 산 브랜드예요");
    if (full) {
      fx.shake(btn);
      return toast("기지 칸이 가득 찼어요. 브랜드를 팔거나 환생하세요", "bad");
    }
    const free = !p.freeClaimed && (it.rarity === "common" || it.rarity === "rare");
    if (!free && coins < it.price) {
      fx.shake(btn);
      if (sound) sfx.error();
      return toast(`코인이 ${fmt.coins(it.price - coins)}개 모자라요`, "bad");
    }
    const level = fx.LEVEL[it.rarity];
    const power = fx.INTENSITY[level];
    fx.squash(btn, 0.6);
    if (sound) (level >= 3 ? sfx.rare : sfx.buy)();
    // 지갑에서 진열대로 코인이 빠져나감(낸 값이 눈에 보이게)
    const wallet = fx.centerOf(document.getElementById("hud-coin"));
    const shelf = fx.centerOf(btn);
    if (!free && wallet && shelf) void fx.flyCoins(wallet, shelf, Math.min(6, 2 + level), { duration: 380, stagger: 30 });

    const before = new Set(p.units.map((u) => u.id));
    const hadStamp = p.weekSet.got.includes(it.brandKey);
    const b = idx.get(it.brandKey);
    const ok = await act({ type: "buy", slot }, `${b ? fmt.josa(b.name, ["을", "를"]) : "브랜드를"} 샀어요!`);
    if (!ok) return;
    const after = useGame.getState().state?.player;
    const nu = after?.units.find((u) => !before.has(u.id));
    if (!nu || !after) return;
    const stamped = !hadStamp && after.weekSet.got.includes(it.brandKey);
    // 에픽 이상·레드카펫은 등급 공개 연출을 띄운다(일반·레어는 가볍게, 효과 위계)
    const ceremony = level >= 2 || it.redCarpet;
    await fx.nextFrame();
    const target = document.querySelector<HTMLElement>(`[data-unit-id="${nu.id}"]`);
    const targetArt = target?.querySelector("svg");
    const src = btn.querySelector("svg");
    if (target && targetArt && src) {
      target.style.visibility = "hidden";
      await fx.flyClone(src, targetArt, 480);
      target.style.visibility = "";
      fx.squash(target, 1 + level * 0.15);
      const at = fx.centerOf(targetArt);
      if (at) {
        fx.burst(at, power.particles, { stars: level >= 2, spread: 46 + level * 16 });
        void fx.floatText({ x: at.x, y: at.y - 18 }, `+${fmt.rate(nu.income)}/초`, { color: "#86efac", size: 13 + level });
        if (stamped && !ceremony) void fx.floatText({ x: at.x, y: at.y - 40 }, "📒 세트 도장!", { color: "#fde047", size: 14, delay: 250 });
      }
    }
    if (ceremony) {
      useGame.getState().showReveal({ brandKey: nu.brandKey, name: nu.name, category: nu.category, rarity: nu.rarity, cosmetic: nu.cosmetic, stamped });
      return;
    }
    if (power.flash) fx.edgeFlash(power.flash);
    fx.haptic(power.haptic);
  }

  return (
    <section id="conveyor" aria-label="컨베이어" className="relative px-3 pt-2">
      <div className="mb-1 flex items-center justify-between text-[12px] text-white/80">
        <span className="font-black tracking-tight">
          🛒 AI 추천 컨베이어 {mythicBoost ? <b className="rarity-mythic ml-1 rounded px-1.5 text-white">신화 확률 10배!</b> : null}
        </span>
        <span className="rounded-full bg-black/25 px-2 py-0.5">🎬 레드카펫 {fmt.duration(nextRed - now)}</span>
      </div>
      {p.rush.until > now ? (
        <p className="mb-1 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 px-3 py-1.5 text-center text-[12px] font-black text-white" data-testid="rush-on">
          🔥 급상승 러시! 이번 주 순위가 오른 브랜드가 자주 나와요 · {fmt.duration(p.rush.until - now)}
        </p>
      ) : p.rush.available ? (
        <button
          onClick={() => act({ type: "rush" }, "🔥 급상승 러시 시작!")}
          className="mb-1 flex h-11 w-full items-center justify-center rounded-xl bg-orange-500/90 px-3 text-[13px] font-black text-white"
          data-testid="rush-start"
        >
          🔥 급상승 러시 {RUSH.lengthMs / 60000}분 시작하기 <span className="ml-1 text-[11px] font-semibold">· 이번 주 아무 때나 1번</span>
        </button>
      ) : null}
      <div className="belt-machine relative h-[164px] overflow-hidden rounded-2xl" data-testid="conveyor">
        <div className="belt-track absolute inset-x-0 bottom-0 h-[22px]" />
        {slots.map((slot) => {
          const it = itemAt(slot);
          const b = it && idx.get(it.brandKey);
          if (!it || !b) return null;
          const c = cat(b.category);
          const bought = p.boughtSlots.includes(slot);
          const free = !p.freeClaimed && (it.rarity === "common" || it.rarity === "rare");
          const afford = free || coins >= it.price;
          return (
            <BeltItem
              key={slot}
              bornAt={slot * CONVEYOR.intervalMs}
              onClick={(e) => buy(slot, e)}
              disabled={bought}
              label={`${b.name} ${fmt.coins(it.price)}코인에 사기`}
            >
              {it.redCarpet && <span className="spotlight pointer-events-none absolute -inset-x-2 -top-2 bottom-0" aria-hidden />}
              {!bought && p.weekSet.keys.includes(it.brandKey) && !p.weekSet.got.includes(it.brandKey) && (
                <span className="absolute -right-0.5 bottom-[52px] z-10 rotate-12 rounded-md bg-amber-300 px-1 text-[10px] font-black leading-4 text-ink shadow" title="이번 주 세트 브랜드">
                  📒세트
                </span>
              )}
              <span className="relative flex items-center gap-0.5">
                <RarityBadge rarity={b.rarity} className="!text-[10px] !leading-4" />
                {b.traits.map((t) => (
                  <span key={t} title={TRAIT[t].label} className="text-[11px]">
                    {TRAIT[t].badge}
                  </span>
                ))}
              </span>
              <span className="relative mt-0.5 line-clamp-2 h-[26px] w-[74px] text-[11px] font-bold leading-[13px] [text-shadow:0_1px_0_#241a38]">{b.name}</span>
              <span
                className={`price-tag relative mt-0.5 inline-flex items-center gap-0.5 rounded-md px-1.5 text-[12px] font-black tabular-nums leading-5 ${
                  bought ? "bg-white/20 text-white/70" : free ? "bg-emerald-400 text-ink" : afford ? "bg-amber-300 text-ink" : "bg-slate-500/70 text-white/80"
                }`}
              >
                {bought ? (
                  "구매함 ✓"
                ) : free ? (
                  "무료!"
                ) : (
                  <>
                    <CoinIcon size={13} />
                    {fmt.coins(it.price)}
                  </>
                )}
              </span>
              <span className={`relative mt-0.5 ${bought ? "opacity-40 grayscale" : afford ? "" : "opacity-80 saturate-50"}`}>
                <BrandCharacter category={b.category} name={b.name} color={c?.color} rarity={b.rarity} cosmetic={it.cosmetic} size={60} seed={slot} />
              </span>
              {it.redCarpet && <span className="absolute -bottom-[10px] h-[8px] w-[84px] rounded-sm bg-gradient-to-b from-red-500 to-red-700" aria-hidden />}
            </BeltItem>
          );
        })}
      </div>
      {full && <p className="mt-1 text-center text-[12px] text-rose-300">기지 칸이 가득 찼어요 ({p.units.length}/{p.slotCount}). 싼 브랜드를 팔거나 환생해 칸을 늘리세요.</p>}
    </section>
  );
}

/**
 * 벨트 위 한 칸. 위치는 서버 시각에 맞춘 Web Animations 로 움직인다.
 * CSS 애니메이션에 음수 지연을 주는 방식은 탭이 숨겨진 동안 만들어진 칸이 보일 때 한꺼번에 시작해 겹쳐 쌓였다.
 * 그래서 다시 그릴 때마다(0.5초) 실제 경과 시간과 150ms 넘게 어긋나면 위치를 바로잡는다.
 */
function BeltItem({
  bornAt,
  onClick,
  disabled,
  label,
  children,
}: {
  bornAt: number;
  onClick: (btn: HTMLButtonElement) => void;
  disabled: boolean;
  label: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const anim = useRef<Animation | null>(null);
  const sync = () => {
    const a = anim.current;
    if (!a) return;
    const want = Math.min(LIFE, Math.max(0, useGame.getState().now() - bornAt));
    if (Math.abs(Number(a.currentTime ?? 0) - want) > 150) a.currentTime = want;
  };
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    anim.current = el.animate([{ left: "100%" }, { left: "-96px" }], { duration: LIFE, easing: "linear", fill: "forwards" });
    sync();
    const onVis = () => document.visibilityState === "visible" && sync();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      anim.current?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bornAt]);
  useEffect(sync);
  return (
    <button
      ref={ref}
      onClick={(e) => onClick(e.currentTarget)}
      disabled={disabled}
      className="absolute bottom-[10px] left-full flex w-[92px] flex-col items-center text-center text-white"
      aria-label={label}
      data-testid="belt-item"
    >
      {children}
    </button>
  );
}
