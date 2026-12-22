// AI 경쟁자 얼굴: 창고 색만 쓰는 자체 로봇 캐릭터(AI 서비스 로고·마스코트를 흉내 내지 않는다). 난이도에 따라 안테나와 표정이 달라진다.
const INK = "#241a38";

export function RivalFace({ color, difficulty, size = 40 }: { color: string; difficulty: number; size?: number }) {
  const fierce = difficulty >= 4;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <g stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        {difficulty % 3 === 1 && (
          <>
            <path d="M32 16V8" />
            <circle cx="32" cy="7" r="4" fill="#fcd34d" />
          </>
        )}
        {difficulty % 3 === 2 && (
          <>
            <path d="M22 17L17 7M42 17L47 7" />
            <circle cx="17" cy="7" r="3.5" fill="#fcd34d" />
            <circle cx="47" cy="7" r="3.5" fill="#fcd34d" />
          </>
        )}
        {difficulty % 3 === 0 && <path d="M20 17L22 5L32 12L42 5L44 17Z" fill="#fcd34d" />}
        <rect x="4" y="29" width="8" height="15" rx="3" fill="#cbd5e1" />
        <rect x="52" y="29" width="8" height="15" rx="3" fill="#cbd5e1" />
        <rect x="9" y="16" width="46" height="41" rx="13" fill={color} />
        <rect x="16" y="25" width="32" height="24" rx="9" fill="#17122a" />
      </g>
      <path d="M17 21q6-3 14-2.5" stroke="#fff" strokeOpacity="0.6" strokeWidth="3" strokeLinecap="round" fill="none" />
      <g stroke="#7df9ff" strokeWidth="3.4" strokeLinecap="round" fill="none">
        {fierce ? <path d="M22 32l6 3M42 32l-6 3" /> : <path d="M25 32v4M39 32v4" />}
        <path d={fierce ? "M27 43h10" : "M27 41q5 4 10 0"} strokeWidth="2.6" />
      </g>
    </svg>
  );
}

export function AiBadge() {
  return <span className="shrink-0 rounded bg-cyan-300 px-1 text-[10px] font-black leading-4 text-ink">AI</span>;
}
