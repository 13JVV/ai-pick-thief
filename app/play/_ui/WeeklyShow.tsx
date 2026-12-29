"use client";
// 주간 발표 쇼(리서치 문서 U10): 카테고리 1위 공개 → 내 브랜드 승급·강등 → 급상승 러시 안내.
// 실제 GenRank 순위만 보여 준다. 1위가 바뀐 카테고리가 먼저고, 모자라면 자리를 지킨 1위로 채운다.
// 언제든 건너뛸 수 있고(X8), 동작 줄이기 설정이면 두구두구 없이 바로 공개한다.
import { useEffect, useMemo, useRef, useState } from "react";
import { RARITY } from "@/lib/economy/constants";
import { weeklyLeaders, type Leader } from "@/lib/economy/core";
import type { RankChange } from "@/lib/server/game";
import * as fmt from "@/lib/client/format";
import * as fx from "@/lib/client/fx";
import { sfx } from "@/lib/client/sound";
import { BrandCharacter, RarityBadge } from "@/app/_components/BrandCharacter";
import { DISCLAIMER, SourceLine } from "@/app/_components/Source";
import { CategoryIcon, GameIcon } from "@/app/_components/GameIcon";
import { useGame, type WeeklyShow } from "./store";
import { useCategory } from "./hooks";

const LEADERS = 3;

export function WeeklyShowOverlay() {
  const ev = useGame((s) => s.event);
  if (!ev) return null;
  return <Show key={`${ev.week}-${ev.replay ? "replay" : "live"}`} ev={ev} />;
}

type Scene = { kind: "open" } | { kind: "leader"; leader: Leader; no: number } | { kind: "mine" } | { kind: "end" };

function Show({ ev }: { ev: WeeklyShow }) {
  const snap = useGame((s) => s.snap)!;
  const sound = useGame((s) => s.sound);
  const close = useGame((s) => s.dismissEvent);
  const leaders = useMemo(() => weeklyLeaders(snap), [snap]);
  const mine = ev.promoted.length + ev.demoted.length > 0;
  const scenes = useMemo<Scene[]>(
    () => [
      { kind: "open" },
      ...leaders.slice(0, LEADERS).map((leader, i) => ({ kind: "leader" as const, leader, no: i + 1 })),
      ...(mine ? [{ kind: "mine" as const }] : []),
      { kind: "end" },
    ],
    [leaders, mine],
  );
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const art = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const scene = scenes[Math.min(at, scenes.length - 1)];
  const suspense = scene.kind === "leader" && !open;

  useEffect(() => {
    button.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  // 두구두구 → 공개
  useEffect(() => {
    if (!suspense) return;
    const quick = fx.reducedMotion();
    const ticks = quick || !sound ? [] : [0, 220, 440, 640, 800, 930].map((ms, i) => setTimeout(() => sfx.tick(i * 0.5), ms));
    const t = setTimeout(() => setOpen(true), quick ? 0 : 1100);
    return () => [...ticks, t].forEach(clearTimeout);
  }, [suspense, at, sound]);

  useEffect(() => {
    if (scene.kind !== "leader" || !open) return;
    if (sound) sfx.win();
    fx.haptic(30);
    const p = fx.centerOf(art.current);
    if (p) fx.burst(p, 36, { stars: true, spread: 150 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, at]);

  const next = () => {
    if (suspense) return setOpen(true);
    if (at >= scenes.length - 1) return close();
    setOpen(false);
    setAt(at + 1);
  };

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-stage text-fg" role="dialog" aria-modal="true" aria-label="주간 AI 순위 발표" data-testid="weekly-show">
      <div className="mx-auto flex min-h-full max-w-md flex-col px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-[max(env(safe-area-inset-top),14px)] text-center">
        <div className="flex items-center gap-1.5">
          {scenes.map((_, i) => (
            <span key={i} className={`h-2.5 flex-1 rounded-[3px] border-2 border-[var(--outline)] ${i <= at ? "bg-[#ffcf5e]" : "bg-track"}`} />
          ))}
          <button onClick={close} className="h-11 shrink-0 pl-3 text-[14px] font-bold">
            건너뛰기
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center py-4" aria-live="polite">
          {scene.kind === "open" && (
            <div className="reveal-in">
              <GameIcon name="tv" size={132} className="goal-hop" />
              <p className="mt-4 text-[14px] font-bold text-hl">{ev.weekLabel}</p>
              <h2 className="mt-1 text-3xl font-black">AI 순위 발표!</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-fg/75">
                AI 6곳이 이번 주 가장 많이 추천한 브랜드는?
                <br />
                {leaders.filter((l) => l.changed).length > 0 ? `1위가 바뀐 카테고리가 ${leaders.filter((l) => l.changed).length}개나 돼요.` : "모든 1위가 자리를 지켰어요."}
              </p>
            </div>
          )}
          {scene.kind === "leader" && <LeaderScene key={scene.no} leader={scene.leader} open={open} art={art} />}
          {scene.kind === "mine" && <MineScene promoted={ev.promoted} demoted={ev.demoted} />}
          {scene.kind === "end" && <EndScene rest={leaders.slice(LEADERS)} />}
        </div>

        <button ref={button} onClick={next} className="gbtn h-14 w-full text-lg">
          {suspense ? "바로 공개" : at >= scenes.length - 1 ? "가게로 돌아가기" : at === 0 ? "발표 보기" : "다음"}
        </button>
        <div className="mt-3 space-y-0.5 text-fg/75">
          <SourceLine weekLabel={ev.weekLabel} demo={snap.source === "demo"} />
          <p className="text-[11px]">{DISCLAIMER}</p>
        </div>
      </div>
    </div>
  );
}

function LeaderScene({ leader: l, open, art }: { leader: Leader; open: boolean; art: React.RefObject<HTMLDivElement | null> }) {
  const c = useCategory()(l.category);
  return (
    <div className="w-full">
      <p className="flex items-center justify-center gap-1.5 text-[16px] font-extrabold">
        <CategoryIcon category={l.category} color={c?.color} size={30} />
        {l.label} AI 추천
      </p>
      <h2 className="text-2xl font-black text-hl">이번 주 1위는?</h2>
      <div className="relative mx-auto my-5 flex h-[190px] w-[190px] items-center justify-center">
        {open && <div className="reveal-rays pointer-events-none absolute left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2" aria-hidden />}
        <div ref={art} key={String(open)} className={`relative ${open ? "reveal-pop" : "reveal-shake"}`}>
          <div style={open ? undefined : { filter: "brightness(0) drop-shadow(0 0 14px #fcd34d)" }}>
            <BrandCharacter category={l.category} name={l.name} color={c?.color} rarity={open ? "mythic" : "common"} size={170} animate={open} />
          </div>
        </div>
      </div>
      <div className="min-h-[92px]">
        {open ? (
          <div className="reveal-in">
            <h3 className="flex items-center justify-center gap-2 text-2xl font-black" data-testid="leader">
              <GameIcon name="rank" size={40} />
              {l.name}
            </h3>
            <p className="mt-2 text-[14px] text-fg/75">
              {!l.changed ? "지난주에 이어 1위를 지켰어요" : l.previous ? `지난주 1위 '${l.previous}'에서 바뀌었어요` : "새로운 1위예요"}
            </p>
          </div>
        ) : (
          <p className="text-3xl font-black text-fg/75">두구두구</p>
        )}
      </div>
    </div>
  );
}

function MineScene({ promoted, demoted }: { promoted: RankChange[]; demoted: RankChange[] }) {
  const cat = useCategory();
  const rows = [...promoted.map((u) => ({ u, up: true })), ...demoted.map((u) => ({ u, up: false }))];
  return (
    <div className="w-full">
      <h2 className="text-2xl font-black">내 가게 브랜드는?</h2>
      <p className="mt-1 text-[13px] text-fg/75">
        승급 {promoted.length}개, 강등 {demoted.length}개
      </p>
      <ul className="sheet rows mt-4 text-left">
        {rows.slice(0, 6).map(({ u, up }, i) => (
          <li key={i} className="reveal-in flex items-center gap-3 px-3 py-2" style={{ animationDelay: `${i * 140}ms` }}>
            <BrandCharacter category={u.category} name={u.name} color={cat(u.category)?.color} rarity={u.to} cosmetic={u.cosmetic} size={48} animate={up} />
            <span className="min-w-0 flex-1">
              <b className="block truncate">{u.name}</b>
              <span className="flex items-center gap-1 text-[12px]">
                <RarityBadge rarity={u.from} />에서 <RarityBadge rarity={u.to} />
              </span>
            </span>
            <span className={`flex shrink-0 items-center gap-1 text-[13px] font-black ${up ? "text-good" : "text-fg/75"}`}>
              <GameIcon name={up ? "up" : "down"} size={22} />
              {up ? "승급" : "강등"}</span>
          </li>
        ))}
      </ul>
      {rows.length > 6 && <p className="mt-2 text-[12px] text-fg/75">그 밖에 {rows.length - 6}개도 바뀌었어요</p>}
      <p className="mt-3 text-[12px] text-fg/75">등급은 GenRank 순위를 따라가요. {RARITY.mythic.label}은 카테고리 1위예요.</p>
    </div>
  );
}

function EndScene({ rest }: { rest: Leader[] }) {
  const cat = useCategory();
  const rush = useGame((s) => s.state!.player.rush);
  const act = useGame((s) => s.act);
  const now = useGame((s) => s.now);
  return (
    <div className="reveal-in w-full">
      <h2 className="text-2xl font-black">다른 카테고리 1위</h2>
      <ul className="sheet mt-3 grid grid-cols-2 px-1 py-1.5 text-left text-[12px]">
        {rest.map((l) => (
          <li key={l.category} className="flex min-w-0 items-center gap-1.5 px-1.5 py-1">
            <CategoryIcon category={l.category} color={cat(l.category)?.color} size={34} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-fg/75">{l.label}</span>
              <b className="block truncate font-extrabold">{l.name}</b>
            </span>
            {l.changed && <GameIcon name="fresh" size={20} title="1위가 바뀜" />}
          </li>
        ))}
      </ul>
      {rush.available && (
        <div className="mt-5">
          <p className="flex items-center justify-center gap-1 text-[16px] font-black">
            <GameIcon name="flame" size={30} />
            급상승 러시 30분
          </p>
          <p className="mt-0.5 text-[12px] text-fg/75">컨베이어에 순위가 오른 브랜드가 자주 나와요. 이번 주 아무 때나 한 번 시작할 수 있어요.</p>
          <button onClick={() => act({ type: "rush" }, "급상승 러시 시작!")} className="gbtn gbtn-rush mt-2 w-full">
            지금 시작
          </button>
        </div>
      )}
      {rush.until > now() && <p className="mt-4 flex items-center justify-center gap-1 text-[15px] font-black">
          <GameIcon name="flame" size={28} />
          급상승 러시 {fmt.duration(rush.until - now())} 남음
        </p>}
    </div>
  );
}
