// 게임 코인 그림(이모지 대신 통일된 스타일). 외곽선·하이라이트로 다른 캐릭터와 같은 질감.
export function CoinIcon({ size = 18, className = "", id }: { size?: number; className?: string; id?: string }) {
  return (
    <svg id={id} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={`inline-block shrink-0 ${className}`}>
      <circle cx="12" cy="12.8" r="10" fill="#b4780a" stroke="#241a38" strokeWidth="1.8" />
      <circle cx="12" cy="11.6" r="9.2" fill="#fcd34d" stroke="#241a38" strokeWidth="1.8" />
      <circle cx="12" cy="11.6" r="6" fill="none" stroke="#e8a10c" strokeWidth="1.6" />
      <path d="M12 7.6l1.2 2.5 2.7.3-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.3z" fill="#fff3b0" stroke="#c98a0c" strokeWidth="0.6" strokeLinejoin="round" />
      <ellipse cx="8.4" cy="7.6" rx="2.4" ry="1.3" fill="#fff" opacity="0.7" transform="rotate(-30 8.4 7.6)" />
    </svg>
  );
}
