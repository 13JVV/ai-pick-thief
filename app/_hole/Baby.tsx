// 너구리 두건을 쓴 아기. 입(검은 구멍)은 실제 크기이고, 얼굴은 구멍 크기에 맞춰 입 둘레에 그린다.
// 그림의 (0, 0)이 구멍의 한가운데라서, 구멍이 커지면 눈과 두건이 함께 위로 올라간다.
import s from "./hole.module.css";

const INK = "#33231f";

export function Baby({ worried, holePx, children }: { worried: boolean; holePx: number; children?: React.ReactNode }) {
  const r = holePx / 2;
  return (
    <div className={s.stage} style={{ "--r": `${r}px` } as React.CSSProperties} data-testid="stage" data-worried={worried || undefined} data-big={r > 120 || undefined}>
      <div className={s.baby}>
        <BabyFace r={r} worried={worried} className={s.face} blink={s.blink} />
        <div className={s.hole} style={{ width: holePx, height: holePx }} data-testid="hole">
          {children}
        </div>
      </div>
    </div>
  );
}

/** 얼굴 그림만. 링크 미리보기 카드에서도 쓴다 */
export function BabyFace({ r, worried, className, blink }: { r: number; worried: boolean; className?: string; blink?: string }) {
  const eye = -(r + 36);
  const hood = r + 68;
  const face = r + 38;
  return (
    <svg viewBox="-260 -360 520 720" width="520" height="720" className={className} aria-hidden>
      <g stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        {[-1, 1].map((d) => (
          <g key={d} transform={`translate(${d * (r + 26)} ${-(r + 74)}) rotate(${d * 24})`}>
            <path d="M-34 26Q-36 -34 0 -36Q36 -34 34 26z" fill="#6b5146" />
            <path d="M-17 20Q-18 -16 0 -18Q18 -16 17 20z" fill="#f2b8a0" stroke="none" />
          </g>
        ))}
        <rect x={-hood} y={-(r + 94)} width={hood * 2} height={r * 2 + 440} rx={r + 62} fill="#b39d90" />
        <path d={`M-20 ${-(r + 92)}Q0 ${-(r + 96)} 20 ${-(r + 92)}L10 ${-(r + 72)}Q0 ${-(r + 66)} -10 ${-(r + 72)}z`} fill="#6b5146" stroke="none" />
        <path d={`M0 ${r + 38}V460`} strokeWidth="3" />
        <rect x="-6" y={r + 42} width="12" height="20" rx="5" fill="#ffd58a" strokeWidth="3" />
        <rect x={-face} y={-(r + 70)} width={face * 2} height={r * 2 + 106} rx={r + 22} fill="#ffd9bd" />
      </g>
      <path d={`M-22 ${-(r + 69)}q3 20 17 21q-5 -9 -3 -14q7 15 24 12q-9 -7 -8 -19z`} fill="#8a5a3c" />
      <g fill="#ff9c86" opacity=".7">
        <ellipse cx={-(r * 0.99)} cy={-(r * 0.82)} rx="17" ry="11" />
        <ellipse cx={r * 0.99} cy={-(r * 0.82)} rx="17" ry="11" />
      </g>
      {worried ? (
        <g stroke={INK} strokeWidth="4" strokeLinecap="round">
          <circle cx="-48" cy={eye} r="15" fill="#fff" />
          <circle cx="48" cy={eye} r="15" fill="#fff" />
          <circle cx="-42" cy={eye + 6} r="4.5" fill={INK} />
          <circle cx="42" cy={eye + 6} r="4.5" fill={INK} />
          <path d={`M-66 ${eye - 17}l22 -8M66 ${eye - 17}l-22 -8`} strokeWidth="5" />
        </g>
      ) : (
        <g className={blink} fill={INK}>
          <circle cx="-48" cy={eye} r="11" />
          <circle cx="48" cy={eye} r="11" />
          <circle cx="-44" cy={eye - 4} r="3.8" fill="#fff" />
          <circle cx="52" cy={eye - 4} r="3.8" fill="#fff" />
        </g>
      )}
    </svg>
  );
}
