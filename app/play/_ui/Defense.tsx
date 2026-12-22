"use client";
import { useMemo, useState } from "react";
import { DEFENSE, RARITY, type DefenseType } from "@/lib/economy/constants";
import { MAP, PEDESTALS, playerBaseLayout } from "@/lib/economy/raid";
import * as fmt from "@/lib/client/format";
import * as fx from "@/lib/client/fx";
import { BrandCharacter } from "@/app/_components/BrandCharacter";
import { DefenseSprite } from "@/app/_components/DefenseSprite";
import { CoinIcon } from "@/app/_components/CoinIcon";
import { useGame } from "./store";
import { useCategory, useLiveCoins } from "./hooks";

const JOSA: Record<DefenseType, string> = { lockDoor: "을", laser: "를", guardBot: "을", sticky: "을", alarm: "를" };
const DUST = ["#ffe9d3", "#f1d6b8", "#ffffff", "#ffb08a"];

export function DefenseTab() {
  const state = useGame((s) => s.state)!;
  const act = useGame((s) => s.act);
  const startRaid = useGame((s) => s.startRaid);
  const coins = useLiveCoins(500);
  const [pick, setPick] = useState<DefenseType | null>(null);
  const [moving, setMoving] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const p = state.player;
  const cat = useCategory();
  const [aim, setAim] = useState<string | null>(null);
  // 털러 온 사람이 보게 될 받침대: 금고 밖 브랜드를 비싼 순서로 8개(서버 startRaid 와 같은 규칙)
  const shown = useMemo(() => p.units.filter((u) => !u.vault).sort((a, b) => b.price - a.price).slice(0, PEDESTALS.length), [p.units]);
  const rules = playerBaseLayout(p.defenses, "preview");
  const placing = pick ?? (moving !== null ? p.defenses[moving]?.type : null) ?? null;
  const at = new Map(p.defenses.map((d, i) => [`${d.x},${d.y}`, i]));
  const full = p.defenses.length >= p.defenseSlotCount;

  function land(cell: Element) {
    const c = fx.centerOf(cell);
    if (c) fx.burst({ x: c.x, y: c.y + 10 }, 12, { colors: DUST, spread: 40 });
    fx.haptic(12);
  }

  async function onCell(x: number, y: number, cell: Element) {
    const existing = at.get(`${x},${y}`);
    if (moving !== null) {
      if (existing === undefined && (await act({ type: "defense", action: "move", index: moving, x, y }, "옮겼어요"))) land(cell);
      setMoving(null);
      return;
    }
    if (existing !== undefined) {
      setSelected(selected === existing ? null : existing);
      return;
    }
    setSelected(null);
    if (!pick) return useGame.getState().toast("위에서 방어물을 먼저 고르세요");
    if (await act({ type: "defense", action: "buy", defense: pick, x, y }, `${DEFENSE[pick].label}${JOSA[pick]} 놓았어요`)) {
      setPick(null);
      setAim(null);
      land(cell);
    }
  }

  return (
    <section className="px-3 pt-3 text-fg">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-black">🛡️ 방어 배치</h2>
        <span className="flex items-center gap-1 text-[13px] font-bold" aria-label={`슬롯 ${p.defenses.length}/${p.defenseSlotCount}`}>
          슬롯 {p.defenses.length}/{p.defenseSlotCount}
          {Array.from({ length: p.defenseSlotCount }, (_, i) => (
            <span key={i} className={`h-3 w-3 rounded-[4px] border-2 border-[var(--route)] ${i < p.defenses.length ? "bg-[var(--route)]" : ""}`} aria-hidden />
          ))}
        </span>
      </div>
      <p className="mt-1 text-[13px] text-fg/75">방어물을 고른 뒤 타일을 누르세요. 털러 온 사람은 이 맵에서 뛰어요.</p>

      <ul className="mt-2 grid grid-cols-5 gap-1.5" aria-label="방어물 고르기">
        {(Object.keys(DEFENSE) as DefenseType[]).map((t) => {
          const info = DEFENSE[t];
          const afford = coins >= info.price;
          const on = pick === t;
          return (
            <li key={t}>
              <button
                onClick={() => {
                  setPick(on ? null : t);
                  setMoving(null);
                  setSelected(null);
                }}
                disabled={full}
                aria-pressed={on}
                className={`flex h-[86px] w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 text-center transition-transform ${on ? "-translate-y-1 bg-accent text-ink shadow-[0_5px_0_var(--color-accent-deep)]" : "card"} disabled:opacity-45`}
              >
                <DefenseSprite type={t} size={34} />
                <b className="text-[11px] leading-4">{info.label}</b>
                <span className={`flex items-center gap-0.5 text-[12px] font-black leading-4 ${afford || on ? "" : "text-bad"}`}>
                  <CoinIcon size={12} />
                  {fmt.coins(info.price)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 min-h-5 text-center text-[13px] font-bold text-hl" aria-live="polite">
        {full ? "슬롯이 가득 찼어요. 환생하면 1개 늘어요." : pick ? `${DEFENSE[pick].label}: ${DEFENSE[pick].desc}` : ""}
      </p>

      <div className="def-frame mx-auto mt-1 w-full rounded-[20px] p-2" style={{ maxWidth: "clamp(288px, calc((100dvh - 400px) * 0.77), 344px)" }} data-testid="defense-grid">
        <div className="def-floor relative overflow-hidden rounded-xl" style={{ aspectRatio: `${MAP.cols}/${MAP.rows}` }}>
          {/* 전시실: 내 브랜드가 놓인 받침대 */}
          <div className="def-carpet absolute inset-x-1 top-1 rounded-lg" style={{ height: pct(2.92, MAP.rows) }} aria-hidden />
          {/* 방어 구역 타일 */}
          <div className="absolute inset-x-0 grid grid-cols-6 gap-[3px] p-[3px]" style={{ top: pct(3, MAP.rows), height: pct(4, MAP.rows) }}>
            {MAP.defenseRows.flatMap((y) =>
              Array.from({ length: MAP.cols }, (_, x) => {
                const key = `${x},${y}`;
                const i = at.get(key);
                const d = i !== undefined ? p.defenses[i] : null;
                return (
                  <button
                    key={key}
                    onClick={(e) => onCell(x, y, e.currentTarget)}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setAim(key)}
                    onPointerLeave={() => setAim(null)}
                    onFocus={() => setAim(key)}
                    onBlur={() => setAim(null)}
                    className={`def-tile relative ${placing && !d ? "def-open" : ""} ${selected !== null && selected === i ? "def-selected" : ""}`}
                    style={{ ["--tile" as string]: (x + y) % 2 ? "var(--tile-a)" : "var(--tile-b)" }}
                    aria-label={d ? DEFENSE[d.type].label : `빈 칸 ${x + 1},${y + 1}`}
                  />
                );
              }),
            )}
          </div>

          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <Reach defenses={p.defenses} />
            {placing && aim && !at.has(aim) && <Reach defenses={[{ type: placing, ...xy(aim) }]} ghost />}
            {PEDESTALS.map((q, i) => {
              const u = shown[i];
              return (
                <span key={i} className="absolute flex w-[14.5%] -translate-x-1/2 -translate-y-[72%] flex-col items-center" style={{ left: pct(q.x, MAP.cols), top: pct(q.y, MAP.rows) }}>
                  {u && (
                    <span className="relative z-[1] -mb-2">
                      <BrandCharacter category={u.category} name={u.name} color={cat(u.category)?.color} rarity={u.rarity} cosmetic={u.cosmetic} size={36} seed={i} animate />
                    </span>
                  )}
                  <span className="pedestal !h-[9px]" style={u && u.rarity !== "common" ? { ["--rim" as string]: RARITY[u.rarity].color } : undefined} />
                </span>
              );
            })}
            {p.defenses.map((d, i) => (
              <span key={`${d.type}${d.x},${d.y}`} className={`absolute flex items-center justify-center ${moving === i ? "opacity-40" : ""}`} style={box(d.x, d.y)}>
                <DefenseSprite type={d.type} size={42} className="def-drop" />
              </span>
            ))}
            {placing && aim && !at.has(aim) && (
              <span className="absolute flex items-center justify-center opacity-60" style={box(xy(aim).x, xy(aim).y)}>
                <DefenseSprite type={placing} size={42} />
              </span>
            )}
            {/* 도둑이 드나드는 문 */}
            <span className="absolute bottom-0 flex h-[10.5%] w-[37%] -translate-x-1/2 items-center justify-center gap-1 rounded-t-xl bg-mint text-[12px] font-black text-ink shadow-[0_0_0_2px_var(--outline)]" style={{ left: pct(MAP.entrance.x, MAP.cols) }}>
              {rules.lockMs > 0 ? <DefenseSprite type="lockDoor" size={20} /> : <span className="text-[15px]">🦝</span>}
              {rules.lockMs > 0 ? `${rules.lockMs / 1000}초 잠김` : "입구·출구"}
            </span>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-[12px] font-semibold text-fg/75">
        도둑에게 주어지는 시간 <b className="text-hl">{rules.timeLimitMs / 1000}초</b>
        {shown.length > 0 && <> · 노리는 브랜드 <b className="text-hl">{shown.length}개</b></>}
      </p>
      {moving !== null && <p className="mt-2 text-center text-[13px] font-bold text-hl">옮길 타일을 누르세요</p>}
      {selected !== null && p.defenses[selected] && (
        <div className="mt-2 flex items-center gap-2 card rounded-xl p-2 text-[13px]">
          <DefenseSprite type={p.defenses[selected].type} size={34} />
          <span className="flex-1">
            <b className="block">{DEFENSE[p.defenses[selected].type].label}</b>
            <span className="text-[12px] text-fg/75">{DEFENSE[p.defenses[selected].type].desc}</span>
          </span>
          <button
            className="h-11 rounded-lg bg-btn px-3 font-bold"
            onClick={() => {
              setMoving(selected);
              setPick(null);
              setSelected(null);
            }}
          >
            옮기기
          </button>
          <button
            className="h-11 rounded-lg bg-danger px-3 font-bold text-white"
            onClick={async () => {
              await act({ type: "defense", action: "remove", index: selected }, "치웠어요(50% 환불)");
              setSelected(null);
            }}
          >
            치우기
          </button>
        </div>
      )}

      <button onClick={() => startRaid("self:me")} className="mt-4 h-12 w-full rounded-xl bg-btn font-bold">
        🧪 내 기지 시험 주행 (티켓 안 씀)
      </button>
    </section>
  );
}

const pct = (n: number, of: number) => `${(n / of) * 100}%`;
const box = (x: number, y: number) => ({ left: pct(x, MAP.cols), top: pct(y, MAP.rows), width: pct(1, MAP.cols), height: pct(1, MAP.rows) });
const xy = (key: string) => {
  const [x, y] = key.split(",").map(Number);
  return { x, y };
};

/** 방어물이 실제로 지키는 범위. 털이 장면(game/raid-game.ts)과 같은 함정 정보로 그려 보이는 그대로 작동한다 */
function Reach({ defenses, ghost = false }: { defenses: { type: DefenseType; x: number; y: number }[]; ghost?: boolean }) {
  const U = 40;
  return (
    <svg viewBox={`0 0 ${MAP.cols * U} ${MAP.rows * U}`} className={`absolute inset-0 h-full w-full ${ghost ? "opacity-60" : ""}`}>
      {playerBaseLayout(defenses, "preview").hazards.map((h, i) => {
        const x = h.x * U;
        const y = h.y * U;
        if (h.type === "guardBot") {
          const dir = h.x + (h.span ?? 3) > MAP.cols ? -1 : 1;
          const to = x + dir * (h.span ?? 3) * U;
          return (
            <g key={i} stroke="var(--route)" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <path d={`M${x} ${y}H${to}`} strokeWidth="26" opacity="0.14" />
              <path d={`M${x} ${y}H${to - dir * 4}`} strokeWidth="3" strokeDasharray="6 4" className="def-route" />
              <path d={`M${to - dir * 8} ${y - 6}L${to} ${y}L${to - dir * 8} ${y + 6}`} strokeWidth="3" />
            </g>
          );
        }
        if (h.type === "laser")
          return (
            <g key={i}>
              <g className="def-beam">
                <path d={`M6 ${y}H${MAP.cols * U - 6}`} stroke="#ff4d4d" strokeWidth="9" opacity="0.28" />
                <path d={`M6 ${y}H${MAP.cols * U - 6}`} stroke="#ff5c52" strokeWidth="2.6" />
              </g>
              {[0, MAP.cols * U - 8].map((bx) => (
                <rect key={bx} x={bx} y={y - 7} width="8" height="14" rx="2.5" fill="#8a7a74" stroke="#33231f" strokeWidth="1.8" />
              ))}
            </g>
          );
        if (h.type === "alarm")
          return (
            <g key={i} fill="none" stroke="#ff7f6e" strokeWidth="2.5">
              {[0, 0.9].map((d) => (
                <circle key={d} cx={x + U / 2} cy={y + U / 2} r={U * 0.95} className="def-ring" style={{ animationDelay: `${-d}s` }} />
              ))}
            </g>
          );
        return null;
      })}
    </svg>
  );
}
