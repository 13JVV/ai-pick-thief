"use client";
import { isDark } from "@/lib/client/theme";
import { useEffect, useRef, useState } from "react";
import { RARITY, type Cosmetic } from "@/lib/economy/constants";
import * as fmt from "@/lib/client/format";
import { sfx } from "@/lib/client/sound";
import { reducedMotion } from "@/lib/client/fx";
import { loadImage, svgToDataUrl } from "@/lib/client/mascot-image";
import { CoinIcon } from "@/app/_components/CoinIcon";
import { BrandCharacter, RarityBadge } from "@/app/_components/BrandCharacter";
import { DefenseSprite } from "@/app/_components/DefenseSprite";
import { AiBadge, RivalFace } from "@/app/_components/RivalFace";
import { GameIcon } from "@/app/_components/GameIcon";
import { TabHead } from "@/app/_components/TabHead";
import { Thief } from "@/app/_components/Thief";
import { nextRival, rivals } from "@/lib/economy/rivals";
import { useGame } from "./store";
import { useCategory, useNow } from "./hooks";
import { Modal } from "./Modal";

// ───────────── 털이 대상 고르기 ─────────────

/** 털이 장면에서 배치 화면과 같은 그림으로 보여 줄 함정 */
const TRAPS = ["guardBot", "sticky", "alarm"] as const;

export function RaidTab() {
  const targets = useGame((s) => s.targets);
  const state = useGame((s) => s.state)!;
  const startRaid = useGame((s) => s.startRaid);
  const loadTargets = useGame((s) => s.loadTargets);
  const now = useNow(1000);
  const [friend, setFriend] = useState("");
  const p = state.player;
  const snap = useGame((s) => s.snap)!;
  const next = nextRival(rivals(snap), p.netWorth);

  useEffect(() => {
    if (!targets) void loadTargets();
  }, [targets, loadTargets]);

  return (
    <section className="px-3 pt-3 text-fg">
      <TabHead icon="raid" title="털이" side={p.nextTicketAt ? `다음 티켓 ${fmt.duration(p.nextTicketAt - now)}` : `티켓 ${p.tickets}장`} />
      <p className="mt-2 text-[13px] text-fg/75">받침대의 브랜드를 집어 출구로 탈출하세요. 들고 있으면 느려지고(신화 −45%), 로봇·레이저에 닿으면 실패해요.</p>

      <h3 className="mt-4 text-[17px] font-black">AI 창고 6곳</h3>
      <p className="text-[12px] text-fg/75">창고마다 그 AI가 유독 많이 추천한 브랜드가 있어요</p>
      {!targets ? (
        <div className="mt-2 grid grid-cols-2 gap-2">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="skeleton h-40 rounded-[10px]" />
          ))}
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-x-3.5 gap-y-4 pl-1.5">
          {targets.ai.map((a) => (
            <button
              key={a.aiId}
              onClick={() => startRaid(`ai:${a.aiId}`)}
              className="safe"
              style={{ ["--c" as string]: a.color }}
              data-testid={`vault-${a.aiId}`}
            >
              <span className="flex items-center justify-between pl-1 pr-0.5 pt-0.5">
                <span className="safe-window">
                  <RivalFace color={a.color} difficulty={a.difficulty} size={40} />
                </span>
                <SafeWheel />
              </span>
              <span className="mt-3 flex items-center gap-1 text-[15px] font-black leading-5">
                <span className="min-w-0 truncate">{a.label}</span>
                <AiBadge />
              </span>
              {a.tutorial ? (
                <span className="mt-1 block text-[12px] font-extrabold leading-4">첫 털이는 함정 없음, 티켓 무료</span>
              ) : (
                <span className="mt-1.5 flex h-4 items-center gap-[3px]" role="img" aria-label={`난이도 ${a.difficulty}/6`}>
                  {Array.from({ length: 6 }, (_, i) => (
                    <span key={i} className={`led ${i < a.difficulty ? "led-on" : ""}`} />
                  ))}
                </span>
              )}
              <span className="mt-1.5 line-clamp-2 min-h-8 text-[11px] font-semibold leading-4">{a.top.map((t) => `${RARITY[t.rarity].label} ${t.name}`).join(", ")}</span>
              {next?.aiId === a.aiId && <span className="stamp-tag absolute -right-2 -top-2 rotate-6 px-1.5 text-[11px] font-black leading-5">다음 상대</span>}
            </button>
          ))}
        </div>
      )}

      <h3 className="mt-7 text-[17px] font-black">다른 플레이어 기지</h3>
      {targets && targets.players.length === 0 && <p className="mt-1 text-[13px] text-fg/75">아직 털 만한 기지가 없어요. AI 창고부터 털어 보세요!</p>}
      {!!targets?.players.length && <ul className="sheet rows mt-2">
        {targets.players.map((t) => (
          <li key={t.id} className="flex items-center gap-2.5 px-2.5 py-2">
            <GameIcon name={t.reason === "revenge" ? "crowbar" : t.reason === "rich" ? "loot" : "base"} size={38} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">
                {t.nickname}
              </p>
              <p className="truncate text-[12px] text-fg/75">
                순자산 <CoinIcon size={12} className="align-[-2px]" /> {fmt.coins(t.netWorth)}, {t.topUnits.map((u) => u.name).join(", ")}
              </p>
            </div>
            <button
              onClick={() => startRaid(`player:${t.id}`)}
              disabled={t.capped || (t.shielded && t.reason !== "revenge")}
              className={`gbtn shrink-0 text-[14px] ${t.reason === "revenge" ? "gbtn-red" : ""}`}
              title={t.capped ? "오늘 이미 3번 털린 기지라 내일까지 쉬어요" : undefined}
            >
              {t.capped ? "오늘 끝" : t.shielded && t.reason !== "revenge" ? "보호막" : t.reason === "revenge" ? "복수(무료)" : "털기"}
            </button>
          </li>
        ))}
      </ul>}

      <form
        className="mt-5 flex items-center gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const name = friend.trim();
          if (!name) return;
          const r = await fetch(`/api/base/${encodeURIComponent(name)}`);
          const b = await r.json();
          if (!r.ok) return useGame.getState().toast(b.error ?? "그 기지를 찾을 수 없어요", "bad");
          await startRaid(`player:${b.id}`);
        }}
      >
        <input
          value={friend}
          onChange={(e) => setFriend(e.target.value)}
          placeholder="친구 닉네임으로 털기"
          className="field min-w-0 flex-1"
          maxLength={10}
        />
        <button className="gbtn gbtn-plain">찾기</button>
      </form>
    </section>
  );
}

/** 금고 손잡이(올리면 돌아간다) */
function SafeWheel() {
  return (
    <svg width="46" height="46" viewBox="0 0 48 48" aria-hidden="true" className="safe-wheel shrink-0">
      <g stroke="#33231f" strokeWidth="2.8" strokeLinecap="round">
        <path d="M24 4v40M6.7 14l34.6 20M6.7 34l34.6-20" strokeWidth="8.5" />
        <path d="M24 5v38M7.6 14.5l32.8 19M7.6 33.5l32.8-19" stroke="#efe6dd" strokeWidth="3.4" />
        <circle cx="24" cy="24" r="12.5" fill="none" strokeWidth="9" />
        <circle cx="24" cy="24" r="12.5" fill="none" stroke="#efe6dd" strokeWidth="3.6" />
        <circle cx="24" cy="24" r="4.5" fill="#ffcf5e" />
      </g>
    </svg>
  );
}

// ───────────── 미니게임 ─────────────

export function RaidModal() {
  const raid = useGame((s) => s.raid);
  const result = useGame((s) => s.raidResult);
  const endRaid = useGame((s) => s.endRaid);
  const closeRaid = useGame((s) => s.closeRaid);
  const sound = useGame((s) => s.sound);
  const cat = useCategory();
  const host = useRef<HTMLDivElement>(null);
  const artHost = useRef<HTMLDivElement>(null);
  const [hud, setHud] = useState({ remaining: 0, carrying: false, locked: false });
  const [picked, setPicked] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);
  // 실수로 누르지 않게 3초 안에 한 번 더 눌러야 포기한다(그동안 털이는 계속 진행)
  const [quit, setQuit] = useState(false);
  const quitClass = quit ? "gbtn gbtn-red" : "gbtn gbtn-plain";
  const ended = useRef(false);
  const finish = (pedestal: number | null, outcome: "escaped" | "caught" | "timeout") => {
    if (ended.current) return;
    ended.current = true;
    setEnding(true);
    void endRaid(pedestal, outcome);
  };

  useEffect(() => {
    if (!raid || !host.current) return;
    ended.current = false;
    let destroy: (() => void) | null = null;
    let alive = true;
    setPicked(null);
    setEnding(false);
    setQuit(false);
    const silent = { pickup() {}, caught() {}, step() {}, heartbeat() {} };
    // 화면에 숨겨 그린 마스코트를 이미지로 바꿔 털이 장면 받침대에 올린다(실패하면 카테고리 아이콘)
    const arts = Promise.all(
      raid.units.map(async (u) => {
        const svg = artHost.current?.querySelector<SVGSVGElement>(`[data-art="${CSS.escape(u.unitId)}"] svg`);
        if (!svg) return undefined;
        return loadImage(svgToDataUrl(svg, 128)).catch(() => undefined);
      }),
    );
    const traps = Promise.all(
      TRAPS.map(async (t) => {
        const svg = artHost.current?.querySelector<SVGSVGElement>(`[data-trap="${t}"] svg`);
        const img = svg && (await loadImage(svgToDataUrl(svg, 128)).catch(() => undefined));
        return img ? [[t, img] as const] : [];
      }),
    );
    const thiefSvg = artHost.current?.querySelector<SVGSVGElement>("[data-thief-art] svg");
    const thief = thiefSvg ? loadImage(svgToDataUrl(thiefSvg, 160)).catch(() => undefined) : undefined;
    void Promise.all([import("@/game/raid-game"), arts, traps, thief]).then(async ([{ createRaidGame }, images, trapImages, thiefImage]) => {
      if (!alive || !host.current) return;
      destroy = await createRaidGame(host.current, {
        layout: raid.layout,
        units: raid.units.map((u, i) => ({ ...u, color: cat(u.category)?.color ?? "#999", icon: cat(u.category)?.icon ?? "?", art: images[i] })),
        reducedMotion: reducedMotion(),
        dark: isDark(),
        sprites: Object.fromEntries(trapImages.flat()),
        thief: thiefImage,
        onPick: (u) => setPicked(u.name),
        onTick: (remaining, carrying, locked) => setHud((h) => (Math.ceil(h.remaining / 100) === Math.ceil(remaining / 100) && h.carrying === carrying && h.locked === locked ? h : { remaining, carrying, locked })),
        onEnd: (pedestal, outcome) => finish(pedestal, outcome),
        sound: sound ? { pickup: sfx.pickup, caught: sfx.caught, step: sfx.step, heartbeat: sfx.heartbeat } : silent,
      });
      if (!alive) destroy();
    });
    return () => {
      alive = false;
      destroy?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raid?.id]);

  if (!raid) return null;
  const won = result?.result === "won";
  const brandKey = result?.brand?.brandKey;
  const c = brandKey ? cat(brandKey) : undefined;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-stage text-fg" role="dialog" aria-modal="true" aria-label="털이 미니게임">
      <div className="flex items-center gap-2 px-3 pb-1 pt-[max(env(safe-area-inset-top),8px)]">
        <GameIcon name="raid" size={34} />
        <b className="min-w-0 flex-1 truncate text-[17px] font-black">{raid.targetNickname}</b>
        <span className={`purse pl-8 pr-2 text-[18px] font-black tabular-nums ${hud.remaining < 5000 ? "!bg-danger text-white" : ""}`}>
          <GameIcon name="timer" size={40} className={`absolute -left-2.5 -top-1.5 ${hud.remaining < 5000 ? "goal-hop" : ""}`} />
          {(Math.max(0, hud.remaining) / 1000).toFixed(1)}초
        </span>
      </div>
      <div className="gauge gauge-gold mx-3 mt-1 h-3.5">
        <span className="!transition-none" style={{ width: `${Math.max(0, hud.remaining / raid.layout.timeLimitMs) * 100}%` }} />
      </div>
      <p className="px-3 py-1 text-center text-[13px] font-bold">
        {hud.locked ? "출구가 잠겨 있어요(5초)" : hud.carrying ? `'${picked}' 들고 출구로! (느려졌어요)` : `받침대에 닿으면 집어요. ${matchMedia("(pointer: coarse)").matches ? "화면을 끌어 움직이세요" : "방향키나 WASD로 움직이세요"}`}
      </p>
      <div ref={host} className="relative min-h-0 flex-1 touch-none select-none" data-testid="raid-canvas" />
      <div ref={artHost} className="pointer-events-none fixed -left-[9999px] top-0" aria-hidden>
        {raid.units.map((u) => (
          <span key={u.unitId} data-art={u.unitId}>
            <BrandCharacter category={u.category} name={u.name} color={cat(u.category)?.color} rarity={u.rarity} cosmetic={u.cosmetic as Cosmetic} size={96} />
          </span>
        ))}
        <span data-thief-art>
          <Thief />
        </span>
        {TRAPS.map((t) => (
          <span key={t} data-trap={t}>
            <DefenseSprite type={t} size={96} />
          </span>
        ))}
      </div>

      {(result || ending) && (
        <Modal label="털이 결과">
          {!result ? (
            <p className="py-8 text-center font-bold">서버가 결과를 확인하는 중…</p>
          ) : (
            <div className="text-center">
              <GameIcon name={won ? "party" : result.result === "practice" ? "flag" : "alarm"} size={72} />
              <h2 className="mt-1 text-2xl font-black">{won ? "털이 성공!" : result.result === "practice" ? "시험 주행 끝" : "털이 실패"}</h2>
              {won && result.brand && (
                <div className="mt-3 flex flex-col items-center">
                  <BrandCharacter category={result.brand.brandKey} name={result.brand.name} color={c?.color} rarity={result.brand.rarity} size={96} animate />
                  <RarityBadge rarity={result.brand.rarity} className="mt-1" />
                </div>
              )}
              <p className="mt-2 text-[15px] leading-relaxed">{result.message}</p>
              <div className="mt-4 grid gap-2">
                {won && (
                  <button
                    onClick={() => useGame.setState({ share: { headline: result.message } })}
                    className="gbtn h-13"
                  >
                    자랑하고 내 창고 링크 보내기
                  </button>
                )}
                <button onClick={closeRaid} className="gbtn gbtn-plain h-13">
                  기지로 돌아가기
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}
      {!result && !ending && (
        <button
          onClick={() => {
            if (quit) return finish(null, "caught");
            setQuit(true);
            setTimeout(() => setQuit(false), 3000);
          }}
          className={quitClass + " absolute bottom-[max(env(safe-area-inset-bottom),12px)] right-3 text-[13px]"}
        >
          {quit ? "티켓은 못 돌려받아요. 포기할까요?" : "포기"}
        </button>
      )}
    </div>
  );
}
