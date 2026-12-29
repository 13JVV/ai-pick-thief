import { describe, expect, it } from "vitest";
import type { AnswerSnap } from "./genrank/answers.ts";
import { COINS, HOLE_MM, RULERS, addCheck, guessScale, okScale, parseChecks, parseScale, rulerRange, scaleFrom, shareText, sizeFact, toPx, toysToCheck, type Check } from "./hole.ts";

const c = (o: Partial<Check> = {}): Check => ({ toy: "젠가", part: "말", shape: "part", inside: true, at: 1, ...o });

describe("실제 크기", () => {
  it("맞춘 비율로 그리면 자로 잰 크기와 같다", () => {
    // 카드 짧은 변이 337px 로 맞은 휴대폰: 1px = 0.16018mm
    const s = scaleFrom("card", 337);
    expect(toPx(RULERS.card.mm, s)).toBeCloseTo(337);
    expect(toPx(HOLE_MM.part, s)).toBeCloseTo(197.9, 1);
  });
  it("카드로 맞추든 동전으로 맞추든 같은 구멍이 나온다", () => {
    const real = 0.158;
    const a = toPx(HOLE_MM.part, scaleFrom("card", RULERS.card.mm / real));
    const b = toPx(HOLE_MM.part, scaleFrom("coin", RULERS.coin.mm / real));
    expect(a).toBeCloseTo(b, 6);
  });
  it("막대 범위 안의 값은 모두 쓸 수 있는 비율이고 화면을 넘지 않는다", () => {
    for (const r of ["card", "coin"] as const) {
      const { min, max } = rulerRange(r, 360);
      expect(max).toBeLessThanOrEqual(360);
      expect(okScale(scaleFrom(r, min))).toBe(true);
      expect(okScale(scaleFrom(r, max))).toBe(true);
    }
  });
  it("흔한 휴대폰의 어림값이 막대 범위 안에 든다", () => {
    const px = toPx(RULERS.card.mm, guessScale(true));
    const { min, max } = rulerRange("card", 360);
    expect(px).toBeGreaterThan(min);
    expect(px).toBeLessThan(max);
  });
  it("화면을 확대했거나 값이 이상하면 다시 맞춘다", () => {
    expect(parseScale('{"mm":0.16,"dpr":3}', 3)).toBe(0.16);
    expect(parseScale('{"mm":0.16,"dpr":3}', 2)).toBeNull();
    for (const bad of [null, "", "x", "{}", '{"mm":9,"dpr":3}', '{"mm":"0.16","dpr":3}']) expect(parseScale(bad, 3)).toBeNull();
  });
  it("동전은 모두 구멍보다 작고, 공 구멍이 조각 구멍보다 크다", () => {
    for (const x of COINS) expect(x.mm).toBeLessThan(HOLE_MM.part);
    expect(HOLE_MM.ball).toBeGreaterThan(HOLE_MM.part);
  });
});

describe("검사 기록", () => {
  it("같은 조각을 다시 재면 새 결과 하나만 남는다", () => {
    const l = addCheck(addCheck([], c()), c({ inside: false, at: 2 }));
    expect(l).toEqual([c({ inside: false, at: 2 })]);
    expect(addCheck(l, c({ part: "주사위" }))).toHaveLength(2);
  });
  it("망가진 기록은 버린다", () => {
    expect(parseChecks("x")).toEqual([]);
    expect(parseChecks('{"a":1}')).toEqual([]);
    expect(parseChecks(JSON.stringify([c(), { toy: 1 }, null]))).toEqual([c()]);
  });
  it("보낼 글에는 들어간 조각만 넣고, 없으면 빈 글이다", () => {
    expect(shareText([c(), c({ part: "상자", inside: false })])).toContain("젠가: 말");
    expect(shareText([c(), c({ part: "상자", inside: false })])).not.toContain("상자");
    expect(shareText([c({ inside: false })])).toBe("");
  });
});

describe("검사할 장난감", () => {
  const q = (slug: string, cat: string, items: [string, number][]) => ({ id: slug, slug, text: slug, cat, asks: 24, answers: 6, distinct: 3, once: 0, items: items.map(([name, n], i) => ({ id: `${slug}${i}`, slug: name, name, n, w: 1 })) });
  const snap = (questions: ReturnType<typeof q>[]) => ({ questions }) as unknown as AnswerSnap;
  it("정한 질문 순서대로, 두 번 넘게 나온 짧은 이름만 고른다", () => {
    const r = toysToCheck(snap([q("baby-dolls-best-baby-doll", "products-baby-dolls", [["젤리캣", 5]]), q("baby-toys-best-educational-blocks", "products-baby-toys", [["듀플로", 8], ["한 번 나온 것", 1], ["아주아주 길고 긴 쇼핑몰 상품 이름 원목 블록 세트", 3]])]));
    expect(r.map((x) => x.slug)).toEqual(["baby-toys-best-educational-blocks", "baby-dolls-best-baby-doll"]);
    expect(r[0].toys.map((t) => t.name)).toEqual(["듀플로"]);
  });
  it("한글 이름 뒤에 겹쳐 적힌 영어 이름은 뺀다", () => {
    const r = toysToCheck(snap([q("baby-toys-best-educational-blocks", "products-baby-toys", [["레고 듀플로 (LEGO Duplo)", 8]])]));
    expect(r[0].toys[0].name).toBe("레고 듀플로");
  });
  it("데모 데이터에서도 장난감 질문을 쓴다", () => {
    expect(toysToCheck(snap([q("demo-0-q0", "products-baby-toys", [["가짜곰", 5]]), q("demo-1-q0", "products-food-snacks", [["가짜칩", 5]])]))).toHaveLength(1);
  });
});

describe("삼킴 집계", () => {
  it("이번 주 집계가 있으면 그 값을, 없으면 직접 확인한 주의 값과 주 이름을 쓴다", () => {
    const sizes = { questions: 1, answers: 6, warned: 2, sized: 1 };
    expect(sizeFact({ weekLabel: "2027-01주", sizes } as unknown as AnswerSnap)).toEqual({ weekLabel: "2027-01주", ...sizes });
    expect(sizeFact({ weekLabel: "2027-01주" } as unknown as AnswerSnap)).toMatchObject({ weekLabel: "2026-53주", warned: 27 });
    expect(sizeFact(null).answers).toBe(192);
  });
});
