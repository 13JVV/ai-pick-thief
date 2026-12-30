// 선물 그림. 상표나 실제 상품 모양 없이 종류만 알아보게 그린다.
import type { Art } from "@/lib/keep";

const R = "#e3603f", O = "#ff9d7a", Y = "#ffd35c", G = "#7cc9a4", B = "#8cc7dd", P = "#f4a3b4", W = "#fffaf0", N = "#b9774d", D = "#7a4a30";

const SHAPE: Record<Art, React.ReactNode> = {
  envelope: <><path d="M6 16h52v34H6z" fill={W} /><path d="M6 16l26 19 26-19" fill={W} /><circle cx="32" cy="35" r="6" fill={R} /></>,
  wallet: <><path d="M5 18q0-4 4-4h46q4 0 4 4v30q0 4-4 4H9q-4 0-4-4z" fill={N} /><path d="M5 24h54v8q-27 8-54 0z" fill={D} /><circle cx="32" cy="35" r="4.5" fill={Y} /></>,
  ginseng: <><path d="M10 20h44v34H10z" fill={R} /><path d="M7 11h50v10H7z" fill={R} /><circle cx="32" cy="37" r="11" fill={W} /><path d="M32 29v7M32 36q-6 1-6 7M32 36q6 1 6 7M29 28l3 2 3-2" fill="none" /></>,
  tumbler: <><path d="M18 18h28l-4 38H22z" fill={G} /><path d="M15 10h34v8H15z" fill={W} /><path d="M27 10V4h10v6" fill={W} /><path d="M20 32h24l-1 10H21z" fill={W} /></>,
  scarf: <><path d="M35 26l9 30H30l-4-28z" fill={O} /><path d="M10 16q22-13 44 0q5 13-7 15q-15 5-30 0Q5 29 10 16z" fill={R} /><path d="M20 20q12 6 24 0" fill="none" /><path d="M29 48h13M31 56v4M36 56v4M41 56v4" /></>,
  clothes: <><path d="M20 9L6 20l6 11 6-4v29h28V27l6 4 6-11L44 9q-12 9-24 0z" fill={B} /><path d="M18 38h28M18 45h28" stroke={W} strokeWidth="4" strokeLinecap="butt" /><path d="M18 27v29h28V27" fill="none" /></>,
  socks: <><path d="M31 7h19v25q0 6-6 10L31 53q-9 6-15-2t1-14l14-10z" fill={P} /><path d="M31 7h19v9H31z" fill={W} /><path d="M17 37q7 2 10 10M50 30q-9 0-10 9" fill="none" /></>,
  shoes: <><path d="M5 20q9 5 16 0l13 14q20 2 25 9v8H5z" fill={W} /><path d="M5 45h54v7H5z" fill={R} /><path d="M24 28l6-4M29 33l6-4" /></>,
  cream: <><path d="M9 28h46v22q0 5-5 5H14q-5 0-5-5z" fill={P} /><path d="M7 14h50v14H7z" fill={W} /><path d="M20 38h24M26 45h12" /></>,
  massager: <><path d="M12 56V20q0-11 20-11t20 11v36H40V32H24v24z" fill={G} /><path d="M18 24h.1M46 24h.1M18 34h.1M46 34h.1M18 44h.1M46 44h.1" strokeWidth="6" /></>,
  flower: <><path d="M17 30h30l-9 28H26z" fill={W} /><path d="M20 29q-9-2-8-11t10-6q3-9 11-8t10 8q9-2 10 6t-9 11z" fill={P} /><circle cx="24" cy="19" r="4" fill={R} /><circle cx="40" cy="19" r="4" fill={Y} /><circle cx="32" cy="24" r="4" fill={R} /></>,
  jewel: <><path d="M12 8q0 28 20 30Q52 36 52 8" fill="none" strokeWidth="4" /><path d="M32 36l10 9-10 13-10-13z" fill={B} /><path d="M22 45h20" /></>,
  bag: <><path d="M21 26V17q0-10 11-10t11 10v9" fill="none" strokeWidth="4" /><path d="M10 24h44l5 32H5z" fill={O} /><path d="M10 24h44l1.500 10H8.500z" fill={R} /><path d="M28 31h8v8h-8z" fill={Y} /></>,
  bread: <><path d="M10 34Q2 32 5 22T24 11h16q16 1 19 11t-5 12v19H10z" fill={Y} /><path d="M24 18l-5 8M34 18l-5 8M44 18l-5 8" /></>,
  chocolate: <><path d="M13 5h38v32H13z" fill={D} /><path d="M26 5v30M38 5v30M13 16h38" stroke={N} /><path d="M9 27l8 4 7-4 8 4 8-4 7 4 8-4v31H9z" fill={P} /></>,
  sweets: <><path d="M4 42h56l-5 14H9z" fill={N} /><path d="M9 25h19v17H9z" fill={R} /><path d="M36 42q-6-18 8-18t9 18z" fill={G} /><path d="M20 25V12h18v13z" fill={W} /><path d="M40 33l4-4 4 4" fill="none" /></>,
  coffee: <><path d="M11 32h34v14q0 11-11 11H22q-11 0-11-11z" fill={W} /><path d="M45 36h5q7 0 7 6t-7 7h-6" fill="none" /><path d="M14 13h28l-3 19H17z" fill={N} /><path d="M14 13L5 25M42 13l9 12" /></>,
  tea: <><path d="M14 26q18-9 36 0q7 27-8 30H22Q7 53 14 26z" fill={G} /><path d="M50 32l9-6M14 32q-10-1-9 8t9 8" fill="none" /><path d="M20 23q12-8 24 0z" fill={W} /><circle cx="32" cy="14" r="3.500" fill={R} /></>,
  toy: <><path d="M6 30h52v26H6z" fill={R} /><path d="M12 22h12v8H12zM40 22h12v8H40z" fill={R} /><path d="M20 12h24v18H20z" fill={Y} /><path d="M26 5h12v7H26z" fill={Y} /></>,
  gadget: <><path d="M9 38V30Q9 8 32 8t23 22v8" fill="none" strokeWidth="5" /><path d="M5 34h13v21H11q-6 0-6-6zM59 34H46v21h7q6 0 6-6z" fill={B} /></>,
  book: <><path d="M12 7h38v44H18q-6 0-6 5z" fill={B} /><path d="M12 56q0-5 6-5h32v8H16q-4 0-4-3z" fill={W} /><path d="M22 18h18M22 26h12" /></>,
};

/** 같은 그림이 여럿이면 색을 돌려 서로 구분되게 한다 */
export const tones = (items: { art: Art | null }[]) => items.map((it, i) => items.slice(0, i).filter((x) => x.art === it.art).length);

export function GiftArt({ art, size = 64, tone = 0, className = "" }: { art: Art | null; size?: number; tone?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 overflow-visible ${className}`} style={tone ? { filter: `hue-rotate(${tone * 57}deg)` } : undefined} aria-hidden>
      <g stroke="#33231f" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        {art ? SHAPE[art] : <path d="M14 20h36l4 38H10zM23 20q0-13 9-13t9 13" fill={W} strokeDasharray="5 5" />}
      </g>
      {!art && (
        <text x="32" y="48" textAnchor="middle" fontSize="24" fontWeight="900" fill="#33231f">
          ?
        </text>
      )}
    </svg>
  );
}
