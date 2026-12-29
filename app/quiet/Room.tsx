// 자는 사람이 있는 밤의 방. 소리가 클수록 뒤척이고, 실눈을 뜨고, 깬다.
import type { Sleep } from "@/lib/quiet";
import s from "./quiet.module.css";

const INK = "#1d1716";

export function Room({ sleep, over, torn, thief, children }: { sleep: Sleep; /** 평소보다 커진 정도 */ over: number; /** 0~1 봉지가 뜯긴 정도 */ torn: number; thief: React.ReactNode; children: React.ReactNode }) {
  const awake = sleep === "awake";
  const gap = torn * 16;
  return (
    <div className={s.room} data-sleep={sleep} data-testid="room">
      <div className={s.scene}>
      <svg viewBox="0 0 360 250" className="block w-full" role="img" aria-label={{ deep: "깊이 자고 있어요", stir: "뒤척이고 있어요", peek: "실눈을 떴어요", awake: "잠에서 깼어요" }[sleep]}>
        <g stroke={INK} strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round">
          <rect x="28" y="22" width="78" height="70" rx="5" fill="#33476b" />
          <path d="M80 36a15 15 0 1 0 12 25a17 17 0 0 1-12-25z" fill="#ffe9a8" strokeWidth="2.6" />
          <path d="M67 22v70M28 57h78" strokeWidth="3" />
          <path d="M0 204h360" />
          {/* 침대 */}
          <path d="M160 122v96M346 140v78" strokeWidth="9" />
          <path d="M160 176h186v26H160z" fill="#a86b45" />
          <path d="M168 152q0-12 12-12h44q12 0 12 12v24h-68z" fill="#f4ead9" />
          <g className={s.sleeper}>
            <circle cx="206" cy="138" r="27" fill="#f3c6a2" />
            <path d="M179 137q-3-31 27-32q32 0 28 33q-7-14-20-17q-18 8-35 16z" fill="#4a3429" />
            {awake ? (
              <>
                <circle cx="198" cy="141" r="6.5" fill="#fff" strokeWidth="2.6" />
                <circle cx="217" cy="141" r="6.5" fill="#fff" strokeWidth="2.6" />
                <path d="M198 141h.1M217 141h.1" strokeWidth="5" />
                <ellipse cx="208" cy="155" rx="5" ry="4.5" fill="#7c3b32" strokeWidth="2.6" />
              </>
            ) : (
              <>
                <path d="M192 142q5 4 10 0" strokeWidth="3" />
                {sleep === "peek" ? <path d="M211 142h11M216.500 143v1.5" strokeWidth="3.6" /> : <path d="M212 142q5 4 10 0" strokeWidth="3" />}
                {sleep === "deep" ? <ellipse cx="208" cy="154" rx="3.5" ry="3" fill="#7c3b32" strokeWidth="2.4" /> : <path d="M203 155q5-4 10 0" strokeWidth="3" />}
              </>
            )}
          </g>
          <path className={s.blanket} d="M222 190q-4-32 22-36q50-8 98 12v26q-60 6-120-2z" fill="#6f8fc0" />
          <path d="M250 156q-6 16-2 34M286 154q-4 18 0 38M320 160q-2 16 0 32" stroke="#55719d" strokeWidth="4" fill="none" />
        </g>
        {sleep === "deep" && (
          <g className={s.zzz} fill="#dfe8f7" fontWeight="900">
            <text x="240" y="110" fontSize="17">z</text>
            <text x="256" y="92" fontSize="23">z</text>
            <text x="276" y="70" fontSize="30">z</text>
          </g>
        )}
        {awake && (
          <text x="348" y="100" textAnchor="end" fontSize="20" fontWeight="900" fill={INK}>
            거기 누구야?
          </text>
        )}
        {/* 봉지: 위쪽이 가운데부터 벌어진다 */}
        <g transform="translate(96 150)" className={s.sack} style={{ "--shake": Math.min(1, Math.max(0, over - 4) / 24) } as React.CSSProperties} stroke={INK} strokeWidth="3.4" strokeLinejoin="round">
          <path d="M2 14h54l4 60q-30 7-62 0z" fill="#ff9d6e" />
          <path d="M1 32h56l1 20H0z" fill="#fff3df" strokeWidth="2.6" />
          <path d={`M2 14V3l6 4 6-4 6 4 9-4-${gap} ${11 - gap * 0.2}z`} fill="#e07a55" />
          <path d={`M56 14V3l-6 4-6-4-6 4-9-4 ${gap} ${11 - gap * 0.2}z`} fill="#e07a55" />
        </g>
      </svg>
      <div className={s.thief} aria-hidden>
        {thief}
      </div>
      </div>
      {children}
    </div>
  );
}
