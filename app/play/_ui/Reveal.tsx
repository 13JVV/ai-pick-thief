"use client";
// 등급 공개 연출(리서치 문서 U5): 실루엣 → 일반부터 실제 등급까지 한 칸씩 승급 → 공개.
// - 실제 등급에서 멈춘다. 더 높은 등급을 보여 줬다가 내려가는 "아깝다" 연출은 하지 않는다(X6 니어미스 금지)
// - 같은 등급을 두 번째 볼 때부터는 탭하면 바로 공개(X8 건너뛸 수 없는 긴 연출 금지)
// - 동작 줄이기 설정이면 바로 공개 화면
import { useEffect, useMemo, useRef, useState } from "react";
import { RARITIES, RARITY, TRAIT } from "@/lib/economy/constants";
import * as fx from "@/lib/client/fx";
import { sfx } from "@/lib/client/sound";
import { BrandCharacter, RarityBadge } from "@/app/_components/BrandCharacter";
import { DISCLAIMER } from "@/app/_components/Source";
import { GameIcon, TraitIcon } from "@/app/_components/GameIcon";
import { useGame, type RevealItem } from "./store";
import { useCategory } from "./hooks";

const SEEN_KEY = "apt_seen_reveal";

function seenRarities(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function RevealOverlay() {
  const r = useGame((s) => s.reveal);
  if (!r) return null;
  return <Reveal key={`${r.brandKey}-${r.rarity}`} r={r} />;
}

function Reveal({ r }: { r: RevealItem }) {
  const close = () => useGame.getState().showReveal(null);
  const sound = useGame((s) => s.sound);
  const idx = useGame((s) => s.idx);
  const cat = useCategory();
  const c = cat(r.category);
  const b = idx.get(r.brandKey);
  const target = fx.LEVEL[r.rarity];
  const final = target + 1;
  const skippable = useMemo(() => seenRarities().includes(r.rarity), [r.rarity]);
  const [step, setStep] = useState(() => (fx.reducedMotion() ? final : -1));
  const art = useRef<HTMLDivElement>(null);
  const mythic = r.rarity === "mythic";

  // 단계 진행
  useEffect(() => {
    if (step >= final) return;
    const t = setTimeout(() => setStep((s) => s + 1), step < 0 ? 700 : 360);
    if (step >= 0 && sound) sfx.tick(step);
    return () => clearTimeout(t);
  }, [step, final, sound]);

  // 공개 순간
  useEffect(() => {
    if (step !== final) return;
    const seen = seenRarities();
    if (!seen.includes(r.rarity)) localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, r.rarity]));
    const power = fx.INTENSITY[target];
    if (sound) (target >= 3 ? sfx.win : sfx.rare)();
    fx.haptic(power.haptic);
    if (power.flash) fx.edgeFlash(power.flash);
    const at = fx.centerOf(art.current);
    if (at) {
      fx.burst(at, Math.round(power.particles * 1.5), { stars: true, spread: 110 + target * 20 });
      if (mythic) setTimeout(() => fx.burst({ x: at.x, y: at.y - 40 }, 40, { spread: 170, stars: true }), 250);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const shown = Math.max(0, Math.min(step, target));
  const color = step < 0 ? "#f2a27e" : RARITY[RARITIES[shown]].color;
  const revealed = step >= final;

  return (
    <div
      className={`fixed inset-0 z-[80] flex flex-col items-center justify-center px-6 text-center text-fg backdrop-blur-sm bg-stage/95`}
      role="dialog"
      aria-modal="true"
      aria-label={`${r.name} ${RARITY[r.rarity].label} 등급 획득`}
      onClick={() => (revealed ? close() : skippable && setStep(final))}
      data-testid="reveal"
    >
      <div
        className="reveal-glow pointer-events-none absolute left-1/2 top-[42%] h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: `radial-gradient(circle, ${color}${revealed ? "aa" : "66"} 0%, transparent 62%)` }}
        aria-hidden
      />
      {revealed && target >= 3 && <div className={`reveal-rays pointer-events-none absolute left-1/2 top-[42%] h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 ${mythic ? "reveal-rays-rainbow" : ""}`} aria-hidden />}

      <p className="relative text-[17px] font-black">{revealed ? "새 브랜드 획득!" : "무슨 등급일까?"}</p>

      <div ref={art} key={step} className={`relative my-4 ${step < 0 ? "reveal-shake" : "reveal-pop"}`}>
        <div style={revealed ? undefined : { filter: `brightness(0) drop-shadow(0 0 14px ${color})` }}>
          <BrandCharacter category={r.category} name={r.name} color={c?.color} rarity={revealed ? r.rarity : "common"} cosmetic={revealed ? r.cosmetic : "none"} size={170} animate={revealed} />
        </div>
      </div>

      {!revealed ? (
        <p key={`l${step}`} className="reveal-pop relative text-3xl font-black" style={{ color, textShadow: `0 0 18px ${color}` }}>
          {step < 0 ? "?" : RARITY[RARITIES[shown]].label}
        </p>
      ) : (
        <div className="reveal-in relative">
          <RarityBadge rarity={r.rarity} className="!px-3 !text-[15px] !leading-7" />
          <h2 className="mt-2 text-2xl font-black">{r.name}</h2>
          {b && (
            <>
              <p className="mt-1 text-[14px] text-fg/75">
                {c?.label} AI 추천 <b>{b.rank}위</b>
              </p>
              {b.traits.length > 0 && (
                <p className="mt-1.5 flex justify-center gap-3 text-[14px] font-extrabold">
                  {b.traits.map((t) => (
                    <span key={t} className="flex items-center gap-1">
                      <TraitIcon trait={t} size={24} />
                      {TRAIT[t].label}
                    </span>
                  ))}
                </p>
              )}
            </>
          )}
          {r.stamped && <p className="mx-auto mt-3 flex w-fit items-center gap-1.5 text-[15px] font-black text-hl">
              <GameIcon name="stamp" size={30} />
              이번 주 세트 도장!
            </p>}
          <p className="mt-3 text-[11px] text-fg/75">{DISCLAIMER}</p>
        </div>
      )}

      <p className="absolute bottom-[max(env(safe-area-inset-bottom),20px)] text-[13px] text-fg/75">
        {revealed ? "탭해서 계속" : skippable ? "탭해서 건너뛰기" : ""}
      </p>
    </div>
  );
}
