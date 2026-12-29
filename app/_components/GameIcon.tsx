// 게임 아이콘(시스템 이모지 대신). DefenseSprite·마스코트와 같은 규칙으로 그린다:
// 48×48 좌표, 잉크색 외곽선 2.6, 평평한 색 + 2톤 음영, 왼쪽 위 흰 하이라이트.
import type { Trait } from "@/lib/economy/constants";
import { BrandCharacter } from "./BrandCharacter";

const INK = "#33231f";

export type IconName = keyof typeof ICONS;

export function GameIcon({ name, size = 24, className = "", title }: { name: IconName; size?: number; className?: string; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={`inline-block shrink-0 overflow-visible ${className}`} {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}>
      <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
        {ICONS[name]}
      </g>
    </svg>
  );
}

/** 굵은 선 하나로 그리는 모양(체크·화살표): 바깥 잉크 + 안쪽 색 */
function Bar({ d, c, w = 5 }: { d: string; c: string; w?: number }) {
  return (
    <g fill="none">
      <path d={d} strokeWidth={w + 5.2} />
      <path d={d} stroke={c} strokeWidth={w} />
    </g>
  );
}

const Shine = ({ d, w = 2.4 }: { d: string; w?: number }) => <path d={d} stroke="#fff" strokeOpacity="0.8" strokeWidth={w} fill="none" />;

/** 다섯 꼭지 별 */
const star = (cx: number, cy: number, r: number) =>
  "M" +
  Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? r * 0.5 : r;
    return `${(cx + Math.cos(a) * q).toFixed(1)} ${(cy + Math.sin(a) * q).toFixed(1)}`;
  }).join("L") +
  "Z";

const burst = (r1: number, r2: number, n: number) =>
  "M" +
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (i * Math.PI) / n;
    const q = i % 2 ? r2 : r1;
    return `${(24 + Math.cos(a) * q).toFixed(1)} ${(24 + Math.sin(a) * q).toFixed(1)}`;
  }).join("L") +
  "Z";

const Speaker = (
  <>
    <path d="M6 18.5h9l11-9v29l-11-9H6z" fill="#ffb08a" />
    <path d="M7.5 25h8l9 7.5v3l-9.5-7.5h-7.5z" fill="#e07a55" stroke="none" />
  </>
);

const medal = (fill: string, deep: string, n: number) => (
  <>
    <path d="M12 4h9l5 15h-8zM36 4h-9l-5 15h8z" fill="#ff8d7e" />
    <circle cx="24" cy="30" r="14" fill={fill} />
    <path d="M12.5 33.5a12.5 12.5 0 0 0 23 0a14 14 0 0 1-23 0z" fill={deep} stroke="none" />
    <text x="24" y="36" textAnchor="middle" fontSize="17" fontWeight="900" fill={INK} stroke="none">
      {n}
    </text>
    <Shine d="M15 26q1.5-4 5-5.5" />
  </>
);

const ICONS = {
  // ── 아래 메뉴 6개 ──
  base: (
    <>
      <path d="M9 19h30v22H9z" fill="#fff1dc" />
      <path d="M9 35h30v6H9z" fill="#f3d3ae" stroke="none" />
      <rect x="26.5" y="26" width="9" height="15" fill="#b9773d" />
      <rect x="12.5" y="26" width="10" height="8" fill="#a9d9e6" />
      <circle cx="29.3" cy="34" r="1.2" fill={INK} stroke="none" />
      <path d="M5.5 18.5L10 7h28l4.5 11.5a4.6 4.6 0 0 1-9.25 0a4.6 4.6 0 0 1-9.25 0a4.6 4.6 0 0 1-9.25 0a4.6 4.6 0 0 1-9.25 0z" fill="#ff8d6a" />
      <path d="M14.75 18.5L17 8.3h7v10.2a4.6 4.6 0 0 1-9.25 0zM33.25 18.5L31 8.3h6.2l4 10.2a4 4 0 0 1-7.95 0z" fill="#fff8ee" stroke="none" />
      <path d="M9 41V19h30v22zM5.5 18.5L10 7h28l4.5 11.5a4.6 4.6 0 0 1-9.25 0a4.6 4.6 0 0 1-9.25 0a4.6 4.6 0 0 1-9.25 0a4.6 4.6 0 0 1-9.25 0z" fill="none" />
    </>
  ),
  raid: (
    <>
      <path d="M8 20L8.5 9.5L18 13zM40 20L39.5 9.5L30 13z" fill="#b39d90" />
      <path d="M5.5 27C5.5 17 13 12 24 12s18.5 5 18.5 15S34 43 24 43S5.5 37 5.5 27z" fill="#dccbbd" />
      <ellipse cx="24" cy="35.5" rx="9" ry="6.5" fill="#fff8ee" stroke="none" />
      <path d="M6 25.5c5-4 11-4.5 18-2.5c7-2 13-1.5 18 2.5c0 7-4 9.5-9 9.5c-4.5 0-6-3-9-3s-4.5 3-9 3c-5 0-9-2.5-9-9.5z" fill={INK} stroke="none" />
      <g stroke="none">
        <circle cx="16" cy="28" r="4" fill="#fff" />
        <circle cx="32" cy="28" r="4" fill="#fff" />
        <circle cx="17" cy="28.5" r="2" fill={INK} />
        <circle cx="33" cy="28.5" r="2" fill={INK} />
        <ellipse cx="24" cy="35" rx="2.7" ry="2" fill={INK} />
      </g>
      <path d="M21 39q3 2 6 0" strokeWidth="2" fill="none" />
      <path d="M11 16.5C12 6 36 6 37 16.5q-13-4-26 0z" fill="#ff8d6a" />
      <path d="M9.5 18.5q14.5-6 29 0" stroke={INK} strokeWidth="7" fill="none" />
      <path d="M9.5 18.5q14.5-6 29 0" stroke="#ffd58a" strokeWidth="2.6" fill="none" />
    </>
  ),
  defense: (
    <>
      <path d="M24 4.5l15.5 5V22c0 11-7 17-15.5 21.5C15.5 39 8.5 33 8.5 22V9.5z" fill="#9fd4e3" />
      <path d="M24 4.5l15.5 5V22c0 11-7 17-15.5 21.5z" fill="#6cadc2" stroke="none" />
      <path d="M24 4.5l15.5 5V22c0 11-7 17-15.5 21.5C15.5 39 8.5 33 8.5 22V9.5z" fill="none" />
      <circle cx="24" cy="21" r="6.5" fill="#ffd58a" />
      <path d="M24 20v4.5" strokeWidth="3" />
      <Shine d="M13 21v-8l5-1.7" />
    </>
  ),
  dex: (
    <>
      <path d="M5 12v29q10-3.5 19 1q9-4.5 19-1V12z" fill="#7cc79a" />
      <path d="M8 8.5q9-3 16 2v28q-7-4-16-1.5z" fill="#fff8ea" />
      <path d="M40 8.5q-9-3-16 2v28q7-4 16-1.5z" fill="#f6e4c8" />
      <path d={star(16, 21.5, 6.5)} fill="#ffcf5e" strokeWidth="2" />
      <path d="M29 18.5q4-1.5 7-1M29 24.5q4-1.5 7-1M29 30.5q4-1.5 7-1" stroke="#c98763" strokeWidth="2.2" />
    </>
  ),
  rank: (
    <>
      <path d="M14 11.5H6.5c0 8 3 11.5 8.5 12M34 11.5h7.5c0 8-3 11.5-8.5 12" fill="none" strokeWidth="7" />
      <path d="M14 11.5H6.5c0 8 3 11.5 8.5 12M34 11.5h7.5c0 8-3 11.5-8.5 12" fill="none" stroke="#f0ae3c" strokeWidth="2.4" />
      <path d="M21 29h6v7h-6z" fill="#e0962b" />
      <path d="M12.5 6.5h23V18c0 8-5 13-11.5 13s-11.5-5-11.5-13z" fill="#ffcf5e" />
      <path d="M29.5 7.5h5V18c0 7-4 11.5-9 12c4-5 4-15 4-22.5z" fill="#eaa52f" stroke="none" />
      <path d="M13 42.5l2.5-7h17l2.5 7z" fill="#b9773d" />
      <path d={star(23, 17, 5)} fill="#fff6d6" strokeWidth="1.8" />
    </>
  ),
  menu: (
    <>
      <path d="M17 6.5c4 2.2 10 2.2 14 0l-1.5 8.5h-11z" fill="#c98f5c" />
      <path d="M18 15C9 20 5.5 27 5.5 33.5C5.5 40 11 42.5 24 42.5s18.5-2.5 18.5-9C42.5 27 39 20 30 15z" fill="#e9bf90" />
      <path d="M8 36c6 4 26 4 33 0c-1.5 4-7 5.3-17 5.3S9.5 40 8 36z" fill="#cd9a66" stroke="none" />
      <Bar d="M17.5 15h13" c="#ff8d6a" w={2.6} />
      <path d="M17.5 24h13M17.5 29.5h13M17.5 35h13" strokeWidth="3" />
    </>
  ),
  // ── 상태·행동 ──
  ticket: (
    <g transform="rotate(-9 24 24)">
      <path d="M4 14h40v6a4.2 4.2 0 0 0 0 8v6H4v-6a4.2 4.2 0 0 0 0-8z" fill="#ff9d86" />
      <path d="M5.5 29.5q2.5 1 2.5 3h32q0-2 2.5-3v3h-37z" fill="#e2725a" stroke="none" />
      <path d="M33 16v16" strokeDasharray="2.5 4" strokeWidth="2.2" />
      <path d={star(19.5, 24, 6.5)} fill="#fff3d0" strokeWidth="2" />
    </g>
  ),
  flame: (
    <>
      <path d="M25 3.5c1.5 9 13 12.5 13 25.5a14 14 0 0 1-28 0c0-6.5 3.5-10 5.5-14.5c2.5 2 3.5 3.5 4 5.5c3-4 5-9.5 5.5-16.5z" fill="#ff7d52" />
      <path d="M24 40.5a7.8 7.8 0 0 1-7.8-7.8c0-5.5 5.8-7 7.8-13c2.8 6 7.8 7.5 7.8 13a7.8 7.8 0 0 1-7.8 7.8z" fill="#ffd166" stroke="none" />
    </>
  ),
  drop: (
    <>
      <Bar d="M7 11l11 10l7-6l13 17" c="#8db8ff" />
      <Bar d="M40 20v14H26" c="#8db8ff" />
    </>
  ),
  rainbow: (
    <>
      <path d="M3.5 37a20.5 20.5 0 0 1 41 0z" fill="#ff7d6b" />
      <g stroke="none">
        <path d="M8.5 35.7a15.5 15.5 0 0 1 31 0z" fill="#ffd166" />
        <path d="M13 35.7a11 11 0 0 1 22 0z" fill="#7ccf98" />
        <path d="M17 35.7a7 7 0 0 1 14 0z" fill="#7ab8f0" />
      </g>
      <path d="M20 37a4 4 0 0 1 8 0z" fill="#fff8ee" strokeWidth="2" />
    </>
  ),
  target: (
    <>
      <circle cx="22" cy="26" r="18" fill="#ff7d6b" />
      <circle cx="22" cy="26" r="11.5" fill="#fff8ee" strokeWidth="2" />
      <circle cx="22" cy="26" r="5" fill="#ff7d6b" strokeWidth="2" />
      <Bar d="M22 26L38 10" c="#ffd166" w={2.4} />
      <path d="M36 12l1-7l5 5l1 1l-1 1z" fill="#9fd4e3" strokeWidth="2" />
    </>
  ),
  fresh: (
    <>
      <path d={burst(21, 15.5, 11)} fill="#7ccf98" />
      <path d="M17.5 31.5V17l13 14.5V17" fill="none" stroke="#fff" strokeWidth="4.6" />
    </>
  ),
  carpet: (
    <>
      <path d="M16.5 12h15L41 42H7z" fill="#e5484d" />
      <path d="M12.5 40.7L19 13.3M35.5 40.7L29 13.3" stroke="#ffd166" strokeWidth="2" />
      <path d="M8 36V17M40 36V17" strokeWidth="6.5" />
      <path d="M8 36V17M40 36V17" stroke="#ffd166" strokeWidth="2.4" />
      <circle cx="8" cy="13" r="4" fill="#ffd166" />
      <circle cx="40" cy="13" r="4" fill="#ffd166" />
    </>
  ),
  gift: (
    <>
      <path d="M24 14c-9 1-13-3-11-7s9-2 11 7c2-9 9-11 11-7s-2 8-11 7z" fill="#ff8d6a" />
      <rect x="8" y="21" width="32" height="21" rx="2" fill="#9fdcb8" />
      <rect x="5.5" y="14" width="37" height="9" rx="2" fill="#7cc79a" />
      <path d="M20.5 14h7v28h-7z" fill="#ffd166" />
    </>
  ),
  stamp: (
    <>
      <path d="M8 7h32v22L29 41H8z" fill="#ffd166" />
      <path d="M40 29H29v12z" fill="#fff3d0" />
      <path d={star(21, 22, 8.5)} fill="#fff8ee" strokeWidth="2.2" />
    </>
  ),
  rebirth: (
    <>
      <Bar d="M38 30A15 15 0 1 1 35 14.5" c="#7ccf98" w={5.4} />
      <path d="M41.5 5.5v14.5H27z" fill="#7ccf98" />
    </>
  ),
  horn: (
    <>
      <path d="M14 29l3.5 12h6L20.5 30z" fill="#e07a55" />
      <path d="M6 18.5h9L36 8v31L15 29.5H6z" fill="#ffb08a" />
      <path d="M7.5 24.5h8L34.7 34v3L15.3 28H7.5z" fill="#e07a55" stroke="none" />
      <path d="M41 17q3 6.5 0 13" fill="none" />
    </>
  ),
  lock: (
    <>
      <path d="M15 22v-6a9 9 0 0 1 18 0v6" fill="none" strokeWidth="8" />
      <path d="M15 22v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#d5dde0" strokeWidth="3.6" />
      <rect x="9" y="21" width="30" height="21" rx="5" fill="#ffd07a" />
      <path d="M10.5 36h27q0 4.7-4 4.7h-19q-4 0-4-4.7z" fill="#e9a94a" stroke="none" />
      <path d="M24 29.5v5" strokeWidth="5" />
    </>
  ),
  unlock: (
    <>
      <path d="M33 22v-7a9 9 0 0 1 11-7" fill="none" strokeWidth="8" transform="translate(-2)" />
      <path d="M33 22v-7a9 9 0 0 1 11-7" fill="none" stroke="#d5dde0" strokeWidth="3.6" transform="translate(-2)" />
      <rect x="6" y="21" width="30" height="21" rx="5" fill="#ffd07a" />
      <path d="M7.5 36h27q0 4.7-4 4.7h-19q-4 0-4-4.7z" fill="#e9a94a" stroke="none" />
      <path d="M21 29.5v5" strokeWidth="5" />
    </>
  ),
  tv: (
    <>
      <path d="M24 13L15 4M24 13l9-9" />
      <rect x="4.5" y="12.5" width="39" height="28" rx="6" fill="#ff8d6a" />
      <path d="M6 34q18 4 36 0v1q0 4.2-4.5 4.2h-27Q6 39.2 6 35z" fill="#d9633f" stroke="none" />
      <rect x="9.5" y="17" width="22" height="18" rx="4" fill="#a9d9e6" />
      <path d={star(20.5, 26, 5.5)} fill="#fff3d0" strokeWidth="1.8" />
      <circle cx="37.5" cy="22" r="2" fill="#ffd166" strokeWidth="2" />
      <circle cx="37.5" cy="29.5" r="2" fill="#ffd166" strokeWidth="2" />
    </>
  ),
  camera: (
    <>
      <path d="M16 13l3-6h10l3 6z" fill="#8a7a74" />
      <rect x="4.5" y="12.5" width="39" height="27" rx="5" fill="#ffb08a" />
      <path d="M6 32h36v3q0 3.2-3.5 3.2h-29Q6 38.2 6 35z" fill="#e07a55" stroke="none" />
      <circle cx="24" cy="26" r="9.5" fill="#fff8ee" />
      <circle cx="24" cy="26" r="5.5" fill="#6cadc2" strokeWidth="2.2" />
      <circle cx="22" cy="24" r="1.5" fill="#fff" stroke="none" />
      <path d="M35 18h3" stroke="#fff" strokeWidth="3" />
    </>
  ),
  clue: (
    <>
      <Bar d="M31 31l10 10" c="#c98763" w={5} />
      <circle cx="20" cy="20" r="14.5" fill="#fff8ee" />
      <circle cx="20" cy="20" r="10" fill="#a9d9e6" strokeWidth="2.2" />
      <Shine d="M14.5 18.5q1-3.5 4.5-4" />
    </>
  ),
  dice: (
    <>
      <path d="M24 5l17 9v20l-17 9.5L7 34V14z" fill="#fff8ee" />
      <path d="M24 23.5l17-9.5v20l-17 9.5z" fill="#f0c9a8" />
      <path d="M7 14l17 9.5V43" fill="none" />
      <g fill={INK} stroke="none">
        <ellipse cx="24" cy="14" rx="3.4" ry="2.2" />
        <ellipse cx="12.5" cy="23" rx="1.9" ry="2.6" />
        <ellipse cx="18.5" cy="34" rx="1.9" ry="2.6" />
        <ellipse cx="29" cy="28" rx="1.9" ry="2.6" />
        <ellipse cx="36" cy="32.5" rx="1.9" ry="2.6" />
        <ellipse cx="32.5" cy="30" rx="1.9" ry="2.6" />
      </g>
    </>
  ),
  gear: (
    <>
      {[0, 45, 90, 135].map((a) => (
        <rect key={a} x="19.5" y="3.5" width="9" height="41" rx="2.5" fill="#a9bcc4" transform={`rotate(${a} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="14" fill="#c9d6dc" stroke="none" />
      <circle cx="24" cy="24" r="6" fill="#ffd166" />
    </>
  ),
  soundOn: (
    <>
      {Speaker}
      <Bar d="M32 18q4 6 0 12" c="#7ccf98" w={2.4} />
      <Bar d="M38.5 12.5q8 11.5 0 23" c="#7ccf98" w={2.4} />
    </>
  ),
  soundOff: (
    <>
      {Speaker}
      <Bar d="M33 19l10 10M43 19L33 29" c="#ff7d6b" w={3} />
    </>
  ),
  sun: (
    <>
      <path d={burst(21, 14, 8)} fill="#ffb347" />
      <circle cx="24" cy="24" r="11" fill="#ffd96b" />
      <Shine d="M17.5 22q1-3.5 4-4.5" />
    </>
  ),
  moon: (
    <>
      <path d="M29 5a19.5 19.5 0 1 0 14 27.5A17 17 0 0 1 29 5z" fill="#ffe29a" />
      <path d="M11 35.5c8 7 21 6 29-1c-4 6-10 8.5-16 8.2c-5-.2-10-3-13-7.2z" fill="#e9bd5a" stroke="none" />
      <path d={star(37, 14, 5)} fill="#fff3d0" strokeWidth="2" />
    </>
  ),
  auto: (
    <>
      <circle cx="24" cy="24" r="18.5" fill="#ffd96b" />
      <path d="M24 5.5a18.5 18.5 0 0 1 0 37z" fill="#4a5f56" />
      <Shine d="M11.5 22q1-6 6-9" />
    </>
  ),
  first: medal("#ffcf5e", "#e7a12c", 1),
  second: medal("#d9e2e8", "#a9b9c4", 2),
  third: medal("#e9ad7c", "#c07d4b", 3),
  party: (
    <>
      <path d="M6 42.5L15 18l15.5 15.5z" fill="#ffd166" />
      <path d="M10.5 31l7 8M13 24l11.5 12" stroke="#e07a55" strokeWidth="3" />
      <path d="M6 42.5L15 18l15.5 15.5z" fill="none" />
      <Bar d="M25 20q-2-6 3-11M31 25q4-8 12-6" c="#ff8d6a" w={2.6} />
      <circle cx="37" cy="9" r="3.2" fill="#7ccf98" strokeWidth="2.2" />
      <circle cx="39" cy="33" r="3.2" fill="#8db8ff" strokeWidth="2.2" />
      <circle cx="16" cy="8.5" r="2.8" fill="#ff7d6b" strokeWidth="2.2" />
    </>
  ),
  flag: (
    <>
      <path d="M11 7h28l-6 9.5l6 9.5H11z" fill="#fff8ee" />
      <path d="M11 7h9v9.5h-9zM20 16.5h9V26h-9zM29 7h10l-6 9.5h-4z" fill={INK} stroke="none" />
      <path d="M11 7h28l-6 9.5l6 9.5H11z" fill="none" />
      <Bar d="M11 6v36" c="#c98763" w={2.6} />
    </>
  ),
  timer: (
    <>
      <path d="M20 4h8v7h-8zM36 9l4 4" fill="#8fa3ad" />
      <circle cx="24" cy="27" r="16" fill="#ff8d6a" />
      <circle cx="24" cy="27" r="11" fill="#fff8ee" strokeWidth="2.2" />
      <path d="M24 20v7l5 3" strokeWidth="3" fill="none" />
    </>
  ),
  loot: (
    <>
      <path d="M17 6.5c4 2.2 10 2.2 14 0l-1.5 8.5h-11z" fill="#c98f5c" />
      <path d="M18 15C9 20 5.5 27 5.5 33.5C5.5 40 11 42.5 24 42.5s18.5-2.5 18.5-9C42.5 27 39 20 30 15z" fill="#e9bf90" />
      <path d="M8 36c6 4 26 4 33 0c-1.5 4-7 5.3-17 5.3S9.5 40 8 36z" fill="#cd9a66" stroke="none" />
      <Bar d="M17.5 15h13" c="#ff8d6a" w={2.6} />
      <path d={star(24, 29, 7.5)} fill="#ffd166" strokeWidth="2.2" />
    </>
  ),
  alarm: (
    <>
      <path d="M24 9V4M9.5 14L6 10.5M38.5 14L42 10.5" stroke="#f0885c" />
      <path d="M12 33V25a12 12 0 0 1 24 0v8z" fill="#ff8d7e" />
      <path d="M17 32v-7a7 7 0 0 1 5-6.6" stroke="#ffe3dc" fill="none" />
      <rect x="8" y="33" width="32" height="9" rx="3" fill="#f7e4d6" />
    </>
  ),
  crowbar: (
    <>
      <Bar d="M12 41L33 13q3-6 9-3" c="#ff7d6b" w={5} />
      <Bar d="M36 41L15 13q-3-6-9-3" c="#8fa3ad" w={5} />
    </>
  ),
  check: <Bar d="M9 25l10 10L39 12" c="#7ccf98" w={6} />,
  cross: <Bar d="M12 12l24 24M36 12L12 36" c="#ff7d6b" w={6} />,
  warn: (
    <>
      <path d="M24 5.5L44 41H4z" fill="#ffd166" />
      <path d="M24 18v11" strokeWidth="5" />
      <circle cx="24" cy="35" r="1.6" fill={INK} />
    </>
  ),
  up: <path d="M24 5l17 18h-9v19H16V23H7z" fill="#7ccf98" />,
  down: <path d="M24 43L7 25h9V6h16v19h9z" fill="#c9d6dc" />,
  dizzy: (
    <>
      <circle cx="24" cy="24" r="19" fill="#dccbbd" />
      <path d="M12.5 17l6 6M18.5 17l-6 6M29.5 17l6 6M35.5 17l-6 6" strokeWidth="3.2" />
      <path d="M15 34q4.5-5 9 0t9 0" fill="none" strokeWidth="3" />
    </>
  ),
  spy: (
    <>
      <path d="M3.5 26q20.5-9 41 0q-20.5 8-41 0z" fill="#8a6a55" />
      <path d="M12 24l3-16q9 4 18 0l3 16q-12 5-24 0z" fill="#b98a68" />
      <path d="M12.5 20.5q11.5 5 23 0" stroke="#ff8d6a" strokeWidth="4" fill="none" />
      <circle cx="16.5" cy="35" r="6" fill="#a9d9e6" />
      <circle cx="31.5" cy="35" r="6" fill="#a9d9e6" />
      <path d="M22.5 34q1.5-1.5 3 0" fill="none" />
    </>
  ),
} as const satisfies Record<string, React.ReactNode>;

/** 도둑 얼굴 그림(48×48 좌표). 전신 캐릭터가 같은 얼굴을 쓴다 */
export const THIEF_FACE = ICONS.raid;

const TRAIT_ICON: Record<Trait, IconName> = { rising: "flame", new: "fresh", falling: "drop", unanimous: "rainbow", solo: "target" };

export function TraitIcon({ trait, size = 14, title }: { trait: Trait; size?: number; title?: string }) {
  return <GameIcon name={TRAIT_ICON[trait]} size={size} title={title} />;
}

/** 카테고리 표시도 이모지 대신 그 카테고리 마스코트의 얼굴로 */
export function CategoryIcon({ category, color, size = 26 }: { category: string; color?: string; size?: number }) {
  return <BrandCharacter category={category} color={color} name="아이콘" plain rarity="common" size={size} />;
}
