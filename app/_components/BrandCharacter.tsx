// 로고 대신 쓰는 자체 캐릭터: 카테고리 색의 말랑한 몸 + 카테고리 소품(이모지) + 등급 테두리.
import { RARITY, type Cosmetic, type Rarity } from "@/lib/economy/constants";

export function BrandCharacter({
  color,
  icon,
  rarity,
  cosmetic = "none",
  size = 56,
  seed = 0,
  sleepy = false,
}: {
  color: string;
  icon: string;
  rarity: Rarity;
  cosmetic?: Cosmetic | string;
  size?: number;
  seed?: number;
  sleepy?: boolean;
}) {
  const ring = RARITY[rarity].color;
  const body = cosmetic === "gold" ? "#f5c542" : cosmetic === "diamond" ? "#a5f3fc" : color;
  const shape = seed % 3;
  const bodyPath =
    shape === 0
      ? "M10 34c0-14 9-22 22-22s22 8 22 22-9 20-22 20-22-6-22-20z"
      : shape === 1
        ? "M12 30c0-12 8-19 20-19s20 7 20 19v10c0 9-8 14-20 14s-20-5-20-14z"
        : "M9 36c0-15 10-24 23-24s23 9 23 24c0 11-10 18-23 18S9 47 9 36z";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0 overflow-visible">
      {(rarity === "mythic" || rarity === "legendary") && <circle cx="32" cy="34" r="30" fill={ring} opacity="0.25" className="shine" />}
      <ellipse cx="32" cy="57" rx="17" ry="4" fill="#000" opacity="0.18" />
      <path d={bodyPath} fill={body} stroke={ring} strokeWidth={rarity === "common" ? 2 : 3.5} />
      <ellipse cx="24" cy="24" rx="6" ry="3.5" fill="#fff" opacity="0.35" />
      {sleepy ? (
        <>
          <path d="M22 36q3 2 6 0M36 36q3 2 6 0" stroke="#1e1b2e" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="25" cy="35" r="3.6" fill="#1e1b2e" />
          <circle cx="39" cy="35" r="3.6" fill="#1e1b2e" />
          <circle cx="26.2" cy="33.8" r="1.2" fill="#fff" />
          <circle cx="40.2" cy="33.8" r="1.2" fill="#fff" />
        </>
      )}
      <path d="M28 42q4 3 8 0" stroke="#1e1b2e" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="19" cy="41" r="2.6" fill="#ff8fab" opacity="0.6" />
      <circle cx="45" cy="41" r="2.6" fill="#ff8fab" opacity="0.6" />
      <text x="32" y="15" fontSize="17" textAnchor="middle" dominantBaseline="middle">
        {icon}
      </text>
      {cosmetic === "diamond" && (
        <text x="52" y="14" fontSize="11" className="shine">
          💎
        </text>
      )}
      {cosmetic === "gold" && (
        <text x="52" y="14" fontSize="11" className="shine">
          ✨
        </text>
      )}
    </svg>
  );
}

export function RarityBadge({ rarity, className = "" }: { rarity: Rarity; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-1.5 text-[11px] font-bold leading-5 text-white ${className}`} style={{ background: RARITY[rarity].color }}>
      {RARITY[rarity].label}
    </span>
  );
}
