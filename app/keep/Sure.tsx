// 이번 주 가장 엇갈린 질문: AI마다 무난하다고 했는지와 맨 앞에 추천한 상품을 나란히 놓는다. 첫 화면과 이번 주 발견이 같이 쓴다.
import { GenRankLink } from "@/app/_components/Site";
import { AI_SERVICES, genrankQuestionUrl } from "@/lib/genrank/config";
import type { sureFact } from "@/lib/gift";
import n from "./next.module.css";

type Fact = ReturnType<typeof sureFact>;

export function sureTitle({ kinds, of }: NonNullable<Fact["best"]>): string {
  return kinds === of ? `똑같이 물었는데 AI\u00a0${of}곳\u00a0추천이 다 달라요` : `똑같이 물었는데 AI\u00a0${of}곳\u00a0추천이 ${kinds}가지로 갈려요`;
}

export function Sure({ fact: { all, sure, best }, weekLabel, demo }: { fact: Fact; weekLabel: string; demo: boolean }) {
  if (!best) return null;
  const { ask } = best;
  return (
    <div data-testid="sure">
      <p className="mt-2 text-[15.5px] leading-relaxed">
        <b>&quot;{ask.text}&quot;</b> {best.sure === best.of ? `이 질문의 답 ${best.of}개에는 모두 걱정하지 말라는 말도 있었어요.` : `이 질문의 답 ${best.of}개 중 ${best.sure}개에는 걱정하지 말라는 말도 있었어요.`}
      </p>
      <table className={n.sure}>
        <thead>
          <tr>
            <th scope="col">AI</th>
            <th scope="col">맨 앞에 추천</th>
            <th scope="col">답에 있는 말</th>
          </tr>
        </thead>
        <tbody>
          {ask.boxes.map((b) => (
            <tr key={b.ai}>
              <th scope="row">{AI_SERVICES.find((a) => a.id === b.ai)?.label}</th>
              <td>{ask.items.find((i) => i.slug === b.item)?.name.replace(/\s*\([^)]*\)/g, "") ?? "콕 집지 않음"}</td>
              <td>{ask.sure!.find((x) => x.ai === b.ai)?.word ?? "없음"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="flex flex-wrap items-center justify-between gap-x-3 text-[13.5px] text-fg/85">
        <span>{weekLabel} 답 기준</span>
        {!demo && <GenRankLink href={genrankQuestionUrl(ask.slug)}>GenRank에서 답 {best.of}개 보기</GenRankLink>}
      </p>
      <p className="mt-2 text-[15.5px] leading-relaxed">
        선물 질문 전체로는 답 {all}개 중 {sure}개에 무난하다, 실패가 적다, 호불호가 적다는 말이 있었어요.
      </p>
    </div>
  );
}
