// 되묻는 답을 센 근거: 선물 질문마다 센 수와 GenRank의 같은 질문으로 가는 링크
import { GenRankLink } from "@/app/_components/Site";
import { genrankQuestionUrl } from "@/lib/genrank/config";
import type { askFact } from "@/lib/gift";

export function AskList({ asks, demo }: { asks: ReturnType<typeof askFact>["asks"]; demo: boolean }) {
  return (
    <details className="mt-1">
      <summary className="flex min-h-11 cursor-pointer items-center text-[14px] font-bold text-hl underline underline-offset-4">근거 질문 {asks.length}개</summary>
      <ul className="rows">
        {asks.map((q) => (
          <li key={q.slug} className="py-2 text-[14px]">
            <p>{q.text}</p>
            <p className="flex flex-wrap items-center justify-between gap-x-3 tabular-nums">
              <span>
                답 {q.boxes.length}개 중 <b>{q.askedMe!.length}개</b>가 되물음
              </span>
              {!demo && <GenRankLink href={genrankQuestionUrl(q.slug)}>GenRank 질문</GenRankLink>}
            </p>
          </li>
        ))}
      </ul>
    </details>
  );
}
