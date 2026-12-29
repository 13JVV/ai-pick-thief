// 제목 글자. 글꼴 파일 없이 획을 직접 그렸다: 잉크 획을 두껍게 깔고 그 위에 색 획을 얹는다.
// "도"의 ㄷ 안에는 도둑이 숨어서 밖을 살핀다.
const INK = "#33231f";
const GLYPHS: { d: string; at: string; c: string; hi: string }[] = [
  { d: "M8 92L36 12L64 92M20 64H52", at: "translate(26 14) rotate(-4 36 50) scale(.86)", c: "#ffd58a", hi: "#fff3d0" },
  { d: "M10 12V92", at: "translate(98 11) rotate(3 10 50) scale(.86)", c: "#ffd58a", hi: "#fff3d0" },
  { d: "M6 14H62M22 14V44M46 14V44M4 46H64M86 6V58M20 74H86V98", at: "translate(146 6) rotate(3 50 50) scale(.92)", c: "#ffd58a", hi: "#fff3d0" },
  { d: "M84 12H20V50H86M53 52V80M6 82H100", at: "translate(8 112) rotate(-3 50 50) scale(1.22)", c: "#ff8d6a", hi: "#ffc3a8" },
  { d: "M80 8H24V34H82M6 52H98M52 52V68M22 74H82V100", at: "translate(142 106) rotate(3 50 50) scale(1.22)", c: "#ff8d6a", hi: "#ffc3a8" },
];

export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-4 -4 288 262" role="img" aria-label="AI 픽 도둑" className={className}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {GLYPHS.map((g, i) => (
          <path key={i} d={g.d} transform={`translate(0 5) ${g.at}`} stroke={INK} strokeWidth="27" />
        ))}
        {GLYPHS.map((g, i) => (
          <path key={i} d={g.d} transform={g.at} stroke={INK} strokeWidth="25" />
        ))}
        <g transform={GLYPHS[3].at}>
          <path d="M34 24H82V38H34z" fill={INK} stroke={INK} strokeWidth="6" />
          <g className="logo-eyes" stroke="none">
            <ellipse cx="50" cy="31" rx="7.5" ry="6.5" fill="#fff" />
            <ellipse cx="68" cy="31" rx="7.5" ry="6.5" fill="#fff" />
            <circle cx="52" cy="31.5" r="3.4" fill={INK} className="logo-pupil" />
            <circle cx="70" cy="31.5" r="3.4" fill={INK} className="logo-pupil" />
          </g>
        </g>
        {GLYPHS.map((g, i) => (
          <g key={i} transform={g.at}>
            <path d={g.d} stroke={g.c} strokeWidth="14" />
            <path d={g.d} stroke={g.hi} strokeWidth="3" transform="translate(-2.5 -3)" />
          </g>
        ))}
      </g>
    </svg>
  );
}
