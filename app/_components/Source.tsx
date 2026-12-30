// 모든 화면 공통 출처·측정 주 표기 (공모전 예선 조건)
export function SourceLine({ weekLabel, className = "", demo = false, href = "https://www.genrank.com/ko-kr" }: { weekLabel: string | null; className?: string; demo?: boolean; /** 이 자료가 나온 GenRank 화면 */ href?: string }) {
  return (
    <p className={`shrink-0 whitespace-nowrap text-xs ${className}`}>
      {demo ? <b className="mr-1 rounded bg-danger px-1 text-white">데모 데이터</b> : null}
      {weekLabel ? `${weekLabel} AI 추천 기준, ` : ""}
      <a href={href} target="_blank" rel="noopener" className="-my-3.5 inline-block py-3.5 underline underline-offset-2">
        출처: GenRank.com
      </a>
    </p>
  );
}

export const DISCLAIMER = "AI 추천 순위이며 품질이나 판매 순위가 아닙니다. GenRank가 특정 브랜드를 보증하지 않습니다.";
export const GAME_VALUE_NOTE = "게임 수입과 가격은 GenRank 순위와 점수로 게임에서 계산한 값이며 GenRank의 공식 수치가 아닙니다.";
