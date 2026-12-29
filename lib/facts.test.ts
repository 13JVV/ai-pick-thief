import { describe, expect, it } from "vitest";
import { buildFacts } from "./facts";
import { demoAnswers } from "./genrank/answers";
import { demoSnapshot } from "./genrank/demo";

const snap = demoAnswers(demoSnapshot());
const f = buildFacts(snap);

describe("이번 주 발견", () => {
  it("합계는 질문별 집계를 더한 값이다", () => {
    expect(f.total.questions).toBe(snap.questions.length);
    expect(f.total.asked).toBe(snap.questions.reduce((s, q) => s + q.asks, 0));
    expect(f.total.once).toBeLessThanOrEqual(f.total.goods);
  });
  it("모든 문장에 근거 질문이 실제로 있다", () => {
    const slugs = new Set(snap.questions.map((q) => q.slug));
    for (const r of [...f.always, ...f.scattered, ...f.gone]) expect(slugs.has(r.q.slug)).toBe(true);
  });
  it("사라진 물건은 이번 주 답에 정말 없는 것만 고른다", () => {
    for (const r of f.gone) {
      const q = snap.questions.find((x) => x.slug === r.q.slug)!;
      expect(q.items.some((i) => i.w === 0 && i.n > 2 && r.text.includes(`${i.n}번`))).toBe(true);
    }
  });
  it("빠뜨린 정보 문장에는 전체와 언급한 답 수가 함께 나온다", () => {
    for (const t of f.topics) {
      expect(t.sentence).toContain(`${t.total}개 중`);
      expect(t.sentence).toContain(`${t.said}개`);
      expect(t.said).toBeLessThanOrEqual(t.total);
    }
  });
});
