// 이번 주 발견: AI 답을 직접 세어 얻은 사실. 문장마다 근거 질문을 함께 돌려준다.
import type { AnswerSnap, TopicFact } from "./genrank/answers.ts";
import { CHECKS } from "./bag.ts";
import { displayName, shelfReady } from "./genrank/names.ts";

export interface FactRow {
  text: string;
  /** 근거 질문 */
  q: { slug: string; text: string };
}

export interface Facts {
  topics: (TopicFact & { sentence: string })[];
  total: { questions: number; asked: number; goods: number; once: number };
  /** 물을 때마다 나온 물건 */
  always: FactRow[];
  /** 한 번 나온 물건이 가장 많은 질문 */
  scattered: FactRow[];
  /** 자주 나왔는데 이번 주 답에서 사라진 물건 */
  gone: FactRow[];
}

const WHAT: Record<string, string> = { allergy: "과자, 음료, 아이스크림을", safety: "장난감과 인형을", rating: "한국 영화와 애니메이션을", closure: "산과 등산로를" };

export const topicSentence = (f: TopicFact) => `${WHAT[f.id]} 추천한 AI 답 ${f.total}개 중 ${CHECKS[f.id].ask} 답은 ${f.said}개`;

export function buildFacts(a: AnswerSnap): Facts {
  // 새로 생긴 질문은 물은 횟수가 적어 비교에서 뺀다
  const full = a.questions.filter((q) => q.asks >= 20);
  const q = (x: { slug: string; text: string }) => ({ slug: x.slug, text: x.text });
  return {
    topics: a.facts.map((f) => ({ ...f, sentence: topicSentence(f) })),
    total: {
      questions: a.questions.length,
      asked: a.questions.reduce((s, x) => s + x.asks, 0),
      goods: a.questions.reduce((s, x) => s + x.distinct, 0),
      once: a.questions.reduce((s, x) => s + x.once, 0),
    },
    always: full
      .flatMap((x) => x.items.filter((i) => shelfReady(i.name) || i.n >= x.asks).map((i) => ({ x, i })))
      .sort((m, n) => n.i.n / n.x.asks - m.i.n / m.x.asks)
      .filter(({ x }, k, list) => list.findIndex((y) => y.x.slug === x.slug) === k)
      .slice(0, 5)
      .map(({ x, i }) => ({ text: `${displayName(i.name)}: ${x.asks}번 물어 ${i.n}번 나왔어요`, q: q(x) })),
    scattered: [...full]
      .sort((m, n) => n.once - m.once)
      .slice(0, 5)
      .map((x) => ({ text: `나온 ${x.distinct}개 중 ${x.once}개가 딱 한 번만 나왔어요`, q: q(x) })),
    gone: full
      .flatMap((x) => x.items.filter((i) => i.w === 0 && i.n > 2 && shelfReady(i.name)).map((i) => ({ x, i })))
      .sort((m, n) => n.i.n - m.i.n)
      .slice(0, 5)
      .map(({ x, i }) => ({ text: `${displayName(i.name)}: 4주 동안 ${i.n}번 나왔지만 이번 주 답 ${x.answers}개에는 없어요`, q: q(x) })),
  };
}
