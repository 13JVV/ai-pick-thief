// 방어물 그림(이모지 대신 털이 장면과 같은 모양). 고르기 카드와 배치 맵이 함께 쓴다.
import type { DefenseType } from "@/lib/economy/constants";

const INK = "#33231f";

export function DefenseSprite({ type, size = 40, className = "" }: { type: DefenseType; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className={`shrink-0 overflow-visible ${className}`}>
      {type !== "sticky" && <ellipse cx="24" cy="43" rx="16" ry="3.6" fill="#000" opacity="0.2" />}
      <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
        {SHAPES[type]}
      </g>
    </svg>
  );
}

const SHAPES: Record<DefenseType, React.ReactNode> = {
  guardBot: (
    <>
      <path d="M24 11V6" />
      <circle cx="24" cy="5" r="3" fill="#ffd58a" />
      <rect x="4.5" y="20" width="6" height="12" rx="3" fill="#8fa3ad" />
      <rect x="37.5" y="20" width="6" height="12" rx="3" fill="#8fa3ad" />
      <rect x="9" y="11" width="30" height="27" rx="8" fill="#c9d6dc" />
      <path d="M12 31h24v1a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6z" fill="#a5b7bf" stroke="none" />
      <rect x="13.5" y="16.5" width="21" height="11" rx="5" fill="#33231f" />
      <g stroke="none">
        <circle cx="19.5" cy="22" r="2.6" fill="#ff6b5e" />
        <circle cx="28.5" cy="22" r="2.6" fill="#ff6b5e" />
        <circle cx="20.3" cy="21.2" r="0.9" fill="#fff" />
        <circle cx="29.3" cy="21.2" r="0.9" fill="#fff" />
        <path d="M14 14.6q3-1.6 8-1.6" stroke="#fff" strokeWidth="2" fill="none" />
      </g>
      <path d="M20 33.5h8" strokeWidth="2.2" />
      <rect x="13" y="38" width="8" height="5" rx="2.4" fill="#6f8792" />
      <rect x="27" y="38" width="8" height="5" rx="2.4" fill="#6f8792" />
    </>
  ),
  laser: (
    <>
      <path d="M12 42l4-10h16l4 10z" fill="#8a7a74" />
      <rect x="10" y="14" width="28" height="19" rx="7" fill="#f7e4d6" />
      <circle cx="24" cy="23.5" r="7.5" fill="#33231f" />
      <circle cx="24" cy="23.5" r="4.6" fill="#ff5c52" stroke="none" />
      <circle cx="22.4" cy="21.9" r="1.5" fill="#fff" stroke="none" />
      <path d="M4 23.5h4M40 23.5h4" stroke="#ff5c52" strokeWidth="3" />
      <path d="M18 14l2-6h8l2 6" fill="#ffb08a" />
    </>
  ),
  sticky: (
    <>
      <path d="M8 29c-5-7 3-14 9-12 2-8 14-8 16-1 8-2 13 6 8 12 4 7-4 13-10 10-4 6-13 5-15-1-6 2-11-3-8-8z" fill="#9ccf6a" />
      <g stroke="none">
        <path d="M13 32c4 4 18 5 25-2 1 5-4 8-8 6-4 5-11 4-13-1-3 1-5-1-4-3z" fill="#7fb450" />
        <ellipse cx="17" cy="22" rx="4" ry="2.4" fill="#e6f8c8" transform="rotate(-24 17 22)" />
        <circle cx="31" cy="20.5" r="1.8" fill="#e6f8c8" />
        <circle cx="20" cy="28" r="2" fill={INK} />
        <circle cx="29" cy="28" r="2" fill={INK} />
      </g>
      <path d="M22.5 31.5q2 1.8 4 0" strokeWidth="1.8" fill="none" />
    </>
  ),
  alarm: (
    <>
      <path d="M24 9V4M9.5 14L6 10.5M38.5 14L42 10.5" stroke="#f0885c" />
      <path d="M12 33V25a12 12 0 0 1 24 0v8z" fill="#ff8d7e" />
      <path d="M17 32v-7a7 7 0 0 1 5-6.6" stroke="#ffe3dc" strokeWidth="2.6" fill="none" />
      <path d="M24 24v5" strokeWidth="3" />
      <rect x="8" y="33" width="32" height="9" rx="3.5" fill="#f7e4d6" />
      <circle cx="24" cy="37.5" r="1.8" fill="#ffd58a" strokeWidth="1.6" />
    </>
  ),
  lockDoor: (
    <>
      <path d="M15 22v-6a9 9 0 0 1 18 0v6" fill="none" strokeWidth="8" />
      <path d="M15 22v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#d5dde0" strokeWidth="3.6" />
      <rect x="9" y="21" width="30" height="21" rx="6" fill="#ffd07a" />
      <path d="M12 36h24a4 4 0 0 1-4 4.5H16a4 4 0 0 1-4-4.5z" fill="#e9a94a" stroke="none" />
      <path d="M13 25.5q3-1.6 7-1.6" stroke="#fff6dc" strokeWidth="2.2" fill="none" />
      <circle cx="24" cy="30" r="3.2" fill={INK} stroke="none" />
      <path d="M24 31v4.5" strokeWidth="3" />
    </>
  ),
};
