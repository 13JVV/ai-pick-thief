// 파티에 온 진짜 손님: AI 로봇과 헷갈리지 않게 동물로 그린다. 표정은 모두 시치미를 뗀 얼굴이다.
const FUR = ["#f7c08a", "#cfe3c4", "#f3b9bd", "#d9c7b4", "#b9d5e4", "#fff1dc"];
const EARS = [
  "M14 26L12 6L28 16zM50 26L52 6L36 16z", // 고양이
  "M20 22C10 8 14 -4 21 -3C28 -2 28 10 27 19zM44 22C54 8 50 -4 43 -3C36 -2 36 10 37 19z", // 토끼
  "M10 21a8.5 8.5 0 1 1 13-6zM54 21a8.5 8.5 0 1 0-13-6z", // 곰
  "M12 20C0 18 0 40 10 42zM52 20C64 18 64 40 54 42z", // 강아지
];

export function GuestFace({ n, size = 46 }: { n: number; size?: number }) {
  const look = n % 2 ? 2.5 : -2.5;
  return (
    <svg width={size} height={(size * 66) / 64} viewBox="0 -6 64 66" className="shrink-0 overflow-visible" aria-hidden>
      <g stroke="#33231f" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill={FUR[n % FUR.length]}>
        <path d={EARS[n % EARS.length]} />
        <path d="M32 12c16 0 23 10 23 22s-9 21-23 21S9 46 9 34s7-22 23-22z" />
      </g>
      <g fill="#33231f">
        <circle cx={23 + look} cy="32" r="3.2" />
        <circle cx={41 + look} cy="32" r="3.2" />
        <path d="M29 39h6l-3 3.5z" />
      </g>
      <circle cx="32" cy="47.5" r="2.4" fill="none" stroke="#33231f" strokeWidth="2.4" />
      <path d="M16 41h4M44 41h4" stroke="#e8735a" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.55" />
    </svg>
  );
}
