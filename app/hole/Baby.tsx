// 입을 벌린 아기. 입(검은 구멍)만 실제 크기이고, 얼굴은 화면 너비에 맞춘다.
import s from "./hole.module.css";

export type Mood = "wait" | "worry";

const EYES: Record<Mood, React.ReactNode> = {
  wait: (
    <>
      <circle cx="104" cy="62" r="11" />
      <circle cx="256" cy="62" r="11" />
      <circle cx="108" cy="58" r="3.6" fill="#fff" />
      <circle cx="260" cy="58" r="3.6" fill="#fff" />
    </>
  ),
  worry: (
    <>
      <circle cx="104" cy="66" r="15" fill="#fff" stroke="#3f2a22" strokeWidth="4" />
      <circle cx="256" cy="66" r="15" fill="#fff" stroke="#3f2a22" strokeWidth="4" />
      <circle cx="107" cy="69" r="6" />
      <circle cx="253" cy="69" r="6" />
      <path d="M84 42 L116 34 M276 42 L244 34" fill="none" stroke="#3f2a22" strokeWidth="6" strokeLinecap="round" />
    </>
  ),
};

export function Baby({ mood, holePx, children }: { mood: Mood; holePx: number; children?: React.ReactNode }) {
  return (
    <div className={s.stage} data-testid="stage" data-mood={mood}>
      <svg viewBox="0 0 360 372" preserveAspectRatio="xMidYMid slice" className={s.face} aria-hidden>
        <circle cx="30" cy="190" r="26" fill="#f7bd97" stroke="#3f2a22" strokeWidth="4" />
        <circle cx="330" cy="190" r="26" fill="#f7bd97" stroke="#3f2a22" strokeWidth="4" />
        <rect x="32" y="-40" width="296" height="452" rx="146" fill="#ffd3b4" stroke="#3f2a22" strokeWidth="4" />
        <path d="M150 -4 Q152 26 182 24 Q208 21 201 4 Q195 -9 183 -1" fill="none" stroke="#8a5a3c" strokeWidth="7" strokeLinecap="round" />
        <g fill="#3f2a22">{EYES[mood]}</g>
        <ellipse cx="66" cy="128" rx="22" ry="16" fill="#ff9c86" opacity=".65" />
        <ellipse cx="294" cy="128" rx="22" ry="16" fill="#ff9c86" opacity=".65" />
      </svg>
      <div className={s.hole} style={{ width: holePx, height: holePx }} data-testid="hole">
        {children}
      </div>
    </div>
  );
}
