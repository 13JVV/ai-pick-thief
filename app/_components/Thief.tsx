// 게임의 주인공 도둑(너구리) 전신. 첫 화면에서 시작 버튼을 훔쳐 가고, 불러오는 동안 그 버튼을 들고 뛴다.
import { THIEF_FACE } from "./GameIcon";

const INK = "#33231f";

export function Thief({ size = 96, carrying = false, className = "" }: { size?: number; /** 두 팔을 머리 위로 */ carrying?: boolean; className?: string }) {
  return (
    <svg width={size} height={(size * 130) / 110} viewBox="0 0 110 130" aria-hidden="true" className={`thief shrink-0 overflow-visible ${className}`}>
      <g stroke={INK} strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round">
        <g className="thief-tail">
          <path d="M40 98C22 104 8 96 6 80C4 68 14 62 20 70C24 78 28 84 42 84z" fill="#b39d90" />
          <path d="M6 82l14-6M12 95l10-12M26 101l4-15" strokeWidth="6" />
        </g>
        <g className="thief-leg thief-leg-a">
          <path d="M46 100v17" strokeWidth="13" />
          <path d="M46 100v15" stroke="#6b5146" strokeWidth="6" />
          <path d="M40 124q0-8 8-8q9 0 9 8z" fill="#ff8d6a" />
        </g>
        <g className="thief-leg thief-leg-b">
          <path d="M64 100v17" strokeWidth="13" />
          <path d="M64 100v15" stroke="#6b5146" strokeWidth="6" />
          <path d="M58 124q0-8 8-8q9 0 9 8z" fill="#ff8d6a" />
        </g>
        {carrying ? (
          <g fill="none">
            <path d="M38 78Q12 62 15 12M72 78Q98 62 95 12" strokeWidth="14" />
            <path d="M38 78Q12 62 15 12M72 78Q98 62 95 12" stroke="#fff8ee" strokeWidth="6.8" />
          </g>
        ) : (
          <g fill="none">
            <path d="M38 78Q24 84 24 94M72 78Q86 84 86 94" strokeWidth="14" />
            <path d="M38 78Q24 84 24 94M72 78Q86 84 86 94" stroke="#fff8ee" strokeWidth="6.8" />
          </g>
        )}
        <path d="M37 68h36q7 18 5 36q-23 7-46 0q-2-18 5-36z" fill="#fff8ee" />
        <path d="M34 82q21 5 42 0M32.5 94q22.5 6 45 0" strokeWidth="5.5" />
        {carrying && <path d="M9 12a6 6 0 0 1 12 0zM89 12a6 6 0 0 1 12 0z" fill="#dccbbd" strokeWidth="3.2" />}
      </g>
      <g transform="translate(17 2) scale(1.58)" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
        {THIEF_FACE}
      </g>
    </svg>
  );
}
