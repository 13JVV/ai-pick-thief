// 로고 대신 쓰는 자체 캐릭터: 카테고리 사물 마스코트(mascots.ts) + 2톤 음영 + 두꺼운 외곽선 + 큰 눈.
// 희귀도는 색만이 아니라 크기·오라·왕관으로도 구분한다(색약 대응). 브랜드 이름으로 색조와 소품이 조금씩 달라진다.
import { RARITY, type Cosmetic, type Rarity } from "@/lib/economy/constants";
import { DEFAULT_MASCOT, MASCOTS, OUTLINE, hashName, palette, type Mascot, type Palette, type Part, type Tone } from "./mascots";

const SCALE: Record<Rarity, number> = { common: 0.86, rare: 0.92, epic: 0.98, legendary: 1.05, mythic: 1.1 };
const ACCESSORIES = ["none", "glasses", "bow", "none", "sprout", "bow", "none", "glasses"] as const;
type Accessory = (typeof ACCESSORIES)[number] | "crown";

const GOLD: Palette = { main: "#f8c843", dark: "#cf8b12", light: "#fff1a6" };
const DIAMOND: Palette = { main: "#8fe3ff", dark: "#3b9fd1", light: "#ecfcff" };
const SPARKLE = "M0 -6C1 -1 1 -1 6 0C1 1 1 1 0 6C-1 1 -1 1 -6 0C-1 -1 -1 -1 0 -6Z";

function keyOf(category: string | undefined): string {
  if (!category) return "default";
  return Object.keys(MASCOTS).find((k) => category === k || category.startsWith(k + ":")) ?? "default";
}

const RAYS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  const w = (7 * Math.PI) / 180;
  const p = (ang: number) => `${(50 + Math.cos(ang) * 56).toFixed(1)} ${(56 + Math.sin(ang) * 56).toFixed(1)}`;
  return `M50 56L${p(a - w)}L${p(a + w)}Z`;
});
const RAINBOW = ["#f87171", "#fb923c", "#facc15", "#4ade80", "#38bdf8", "#a78bfa"];

export function BrandCharacter({
  category,
  name = "",
  color = "#8b5cf6",
  rarity,
  cosmetic = "none",
  size = 56,
  seed = 0,
  sleepy = false,
  animate = false,
  plain = false,
}: {
  category?: string;
  name?: string;
  color?: string;
  /** 예전 호출 호환(이제 쓰지 않음) */
  icon?: string;
  rarity: Rarity;
  cosmetic?: Cosmetic | string;
  size?: number;
  seed?: number;
  sleepy?: boolean;
  /** 숨 쉬듯 살짝 들썩이기 */
  animate?: boolean;
  /** 카테고리 아이콘으로 쓸 때: 소품·색조 변화 없이 */
  plain?: boolean;
}) {
  const key = keyOf(category);
  const m: Mascot = key === "default" ? DEFAULT_MASCOT : MASCOTS[key];
  const h = hashName(name || `#${seed}`);
  const pal = cosmetic === "gold" ? GOLD : cosmetic === "diamond" ? DIAMOND : palette(color, plain ? 0 : (h % 37) - 18);
  const tone = (t: Tone | undefined) => (t === undefined || t === "main" ? pal.main : t === "dark" ? pal.dark : t === "light" ? pal.light : t === "ink" ? OUTLINE : t);
  const acc: Accessory = plain ? "none" : rarity === "legendary" || rarity === "mythic" ? "crown" : ACCESSORIES[(h >>> 7) % ACCESSORIES.length];
  const s = SCALE[rarity];
  const ink = m.face.ink ?? OUTLINE;
  const happy = rarity === "legendary" || rarity === "mythic";

  return (
    <svg width={size} height={size} viewBox="4 6 92 92" aria-hidden="true" className="shrink-0 overflow-visible">
      <Aura rarity={rarity} />
      <ellipse cx="50" cy="93" rx="25" ry="4.5" fill="#000" opacity="0.22" />
      <g transform={`translate(50 92) scale(${s}) translate(-50 -92)`}>
        <g className={animate ? "m-bob" : undefined} style={animate ? { animationDelay: `${-(h % 1700)}ms` } : undefined}>
          {m.feet && (
            <>
              <ellipse cx="38" cy="89" rx="8" ry="5.2" fill={pal.dark} stroke={OUTLINE} strokeWidth="3" />
              <ellipse cx="62" cy="89" rx="8" ry="5.2" fill={pal.dark} stroke={OUTLINE} strokeWidth="3" />
            </>
          )}
          {m.behind?.map((p, i) => <PartEl key={i} p={p} tone={tone} />)}
          <path d={m.body} fill={tone(m.bodyFill)} />
          <g clipPath={`url(#m-clip-${key})`}>
            {m.parts?.map((p, i) => <PartEl key={i} p={p} tone={tone} />)}
            <ellipse cx="76" cy="92" rx="46" ry="42" fill={OUTLINE} opacity="0.2" />
            <ellipse cx={m.hi?.[0] ?? 36} cy={m.hi?.[1] ?? 36} rx="11" ry="6.5" fill="#fff" opacity="0.45" transform={`rotate(-28 ${m.hi?.[0] ?? 36} ${m.hi?.[1] ?? 36})`} />
          </g>
          <path d={m.body} fill="none" stroke={OUTLINE} strokeWidth="3.6" strokeLinejoin="round" />
          {m.over?.map((p, i) => <PartEl key={i} p={p} tone={tone} />)}
          <g transform={`translate(${m.face.x} ${m.face.y}) scale(${m.face.s})`}>
            <ellipse cx="-15.5" cy="6.5" rx="5" ry="3" fill="#ff7aa2" opacity="0.6" />
            <ellipse cx="15.5" cy="6.5" rx="5" ry="3" fill="#ff7aa2" opacity="0.6" />
            {sleepy ? (
              <path d="M-14 0q5 4 10 0M4 0q5 4 10 0" stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />
            ) : (
              <>
                {[-9, 9].map((x) => (
                  <g key={x}>
                    <ellipse cx={x} cy="-1" rx="6.2" ry="7.2" fill="#fff" stroke={OUTLINE} strokeWidth="2" />
                    <circle cx={x + 1} cy="0.5" r="3.9" fill={OUTLINE} />
                    <circle cx={x + 2.4} cy="-1.6" r="1.5" fill="#fff" />
                  </g>
                ))}
              </>
            )}
            {acc === "glasses" && (
              <g fill="#fff" fillOpacity="0.14" stroke={OUTLINE} strokeWidth="2.2">
                <circle cx="-9" cy="-1" r="8.6" />
                <circle cx="9" cy="-1" r="8.6" />
                <path d="M-1 -2.5Q0 -4.5 1 -2.5" fill="none" />
              </g>
            )}
            {happy && !sleepy ? (
              <path d="M-6.5 7Q0 16 6.5 7Z" fill="#8a2944" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
            ) : (
              <path d="M-5 8Q0 12.5 5 8" stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />
            )}
          </g>
          <Topper acc={acc} x={m.top.x} y={m.top.y} />
          {sleepy && (
            <text x="78" y="22" fontSize="13" fontWeight="900" fill="#cbd5e1" stroke={OUTLINE} strokeWidth="0.8">
              z
            </text>
          )}
        </g>
      </g>
      {(cosmetic === "gold" || cosmetic === "diamond") && (
        <g fill="#fff" stroke={OUTLINE} strokeWidth="0.8">
          <path d={SPARKLE} transform="translate(80 22) scale(1.1)" className="m-twinkle" />
          <path d={SPARKLE} transform="translate(20 40) scale(0.7)" className="m-twinkle" style={{ animationDelay: "-0.6s" }} />
        </g>
      )}
    </svg>
  );
}

function PartEl({ p, tone }: { p: Part; tone: (t: Tone | undefined) => string }) {
  if (p.line) {
    return (
      <>
        {p.line.width >= 2.4 && <path d={p.d} fill="none" stroke={OUTLINE} strokeWidth={p.line.width + 3} strokeLinecap="round" strokeLinejoin="round" />}
        <path d={p.d} fill="none" stroke={tone(p.line.color)} strokeWidth={p.line.width} strokeLinecap="round" strokeLinejoin="round" />
      </>
    );
  }
  const outline = p.outline !== false;
  return <path d={p.d} fill={p.fill === "none" ? "none" : tone(p.fill)} opacity={p.opacity} stroke={outline ? OUTLINE : undefined} strokeWidth={outline ? 3.2 : undefined} strokeLinejoin="round" />;
}

function Topper({ acc, x, y }: { acc: Accessory; x: number; y: number }) {
  if (acc === "crown")
    return (
      <g transform={`translate(${x} ${y + 3})`}>
        <path d="M-13 0L-15.5 -15L-7 -7.5L0 -19L7 -7.5L15.5 -15L13 0Z" fill="#fcd34d" stroke={OUTLINE} strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M-12 -2.5H12" stroke="#f59e0b" strokeWidth="2" />
        <circle cx="0" cy="-7" r="2.6" fill="#ef4444" stroke={OUTLINE} strokeWidth="1.2" />
        <circle cx="-8" cy="-4.5" r="1.7" fill="#38bdf8" />
        <circle cx="8" cy="-4.5" r="1.7" fill="#22c55e" />
      </g>
    );
  if (acc === "bow")
    return (
      <g transform={`translate(${x + 13} ${y + 4}) rotate(-12)`} stroke={OUTLINE} strokeWidth="2.4" strokeLinejoin="round">
        <path d="M0 0L-10 -6.5L-10 6.5Z" fill="#ff5d8f" />
        <path d="M0 0L10 -6.5L10 6.5Z" fill="#ff5d8f" />
        <circle r="3" fill="#ff8fb0" />
      </g>
    );
  if (acc === "sprout")
    return (
      <g transform={`translate(${x} ${y + 1})`} stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M0 0Q0 -6 1.5 -10" fill="none" />
        <path d="M1.5 -10Q9 -17 14 -10Q8 -6 1.5 -10Z" fill="#4ade80" />
        <path d="M1.5 -10Q-6 -16 -11 -10.5Q-5 -6 1.5 -10Z" fill="#86efac" />
      </g>
    );
  return null;
}

function Aura({ rarity }: { rarity: Rarity }) {
  if (rarity === "common") return null;
  return (
    <g aria-hidden>
      {(rarity === "legendary" || rarity === "mythic") && (
        <g className="m-spin" style={{ transformOrigin: "50px 56px" }} opacity={rarity === "mythic" ? 0.55 : 0.42}>
          {RAYS.map((d, i) => (
            <path key={i} d={d} fill={rarity === "mythic" ? RAINBOW[i % RAINBOW.length] : "#fcd34d"} />
          ))}
        </g>
      )}
      <circle cx="50" cy="56" r={rarity === "rare" ? 40 : 48} fill={`url(#m-aura-${rarity})`} />
      {(rarity === "epic" || rarity === "mythic") && (
        <g fill="#fff">
          <path d={SPARKLE} transform="translate(16 30) scale(0.8)" className="m-twinkle" />
          <path d={SPARKLE} transform="translate(86 46) scale(0.65)" className="m-twinkle" style={{ animationDelay: "-0.7s" }} />
          {rarity === "mythic" && <path d={SPARKLE} transform="translate(80 84) scale(0.75)" className="m-twinkle" style={{ animationDelay: "-1.1s" }} />}
        </g>
      )}
    </g>
  );
}

/** 모든 캐릭터가 함께 쓰는 정의(음영 자르기 경로·오라 그라디언트). 레이아웃에 한 번만 넣는다. */
export function MascotDefs() {
  const all: [string, Mascot][] = [...Object.entries(MASCOTS), ["default", DEFAULT_MASCOT]];
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}>
      <defs>
        {all.map(([k, m]) => (
          <clipPath key={k} id={`m-clip-${k}`}>
            <path d={m.body} />
          </clipPath>
        ))}
        {(
          [
            ["rare", "#60a5fa", 0.55],
            ["epic", "#c084fc", 0.65],
            ["legendary", "#fde047", 0.75],
            ["mythic", "#f0abfc", 0.8],
          ] as const
        ).map(([r, c, o]) => (
          <radialGradient key={r} id={`m-aura-${r}`}>
            <stop offset="0%" stopColor={r === "mythic" ? "#ffffff" : c} stopOpacity={o} />
            <stop offset="45%" stopColor={c} stopOpacity={o * 0.55} />
            <stop offset="100%" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
    </svg>
  );
}

export function RarityBadge({ rarity, className = "" }: { rarity: Rarity; className?: string }) {
  return (
    <span
      className={`rarity-tag inline-flex items-center px-1.5 text-[11px] font-black leading-4 text-white ${rarity === "mythic" ? "rarity-mythic" : ""} ${className}`}
      style={{ background: rarity === "mythic" ? undefined : RARITY[rarity].color }}
    >
      {RARITY[rarity].label}
    </span>
  );
}
