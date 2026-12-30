// 선물 상자 그림. 링크 미리보기 그림에서도 써서 꾸밈 파일을 끌어오지 않는다

const PAPER = [
  ["#ff9d7a", "#fff6ea"],
  ["#7cc9a4", "#fff6ea"],
  ["#ffd35c", "#e3603f"],
  ["#8cc7dd", "#fff6ea"],
  ["#f4a3b4", "#fff6ea"],
  ["#fff6ea", "#e3603f"],
  ["#e3603f", "#ffd35c"],
];

export function Box({ open = false, tone, className = "", lid }: { open?: boolean; tone: number; className?: string; lid?: string }) {
  const [paper, ribbon] = PAPER[tone % PAPER.length];
  return (
    <svg viewBox="0 0 64 56" className={className || undefined} data-open={open || undefined} aria-hidden>
      <g stroke="#33231f" strokeWidth="3" strokeLinejoin="round">
        <path d="M8 26h48v24q0 4-4 4H12q-4 0-4-4z" fill={paper} />
        <path d="M27 26h10v28H27z" fill={ribbon} />
        <g className={lid}>
          <path d="M32 13C24 0 10 4 17 12zM32 13C40 0 54 4 47 12z" fill={ribbon} />
          <path d="M4 13h56v13H4z" fill={paper} />
          <path d="M27 13h10v13H27z" fill={ribbon} />
        </g>
      </g>
    </svg>
  );
}
