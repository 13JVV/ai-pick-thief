import { describe, expect, it } from "vitest";
import { GenRankClient } from "./client";
import { MAX_ITEMS, TOPICS, demoAnswers, shortId, syncAnswers, tallyQuestion, tallySizes, tallyTopics } from "./answers";
import { GAME_CATEGORIES } from "./config";
import { demoSnapshot } from "./demo";
import { displayName, shelfReady } from "./names";
import type { QuestionResult } from "./types";

const uuid = (n: number) => `${String(n).padStart(8, "0")}-0000-0000-0000-000000000000`;
const ent = (n: number, name = `물건${n}`) => ({ id: uuid(n), slug: `s${n}`, name, rank: 1, role: "answer" });

function question(over: Partial<QuestionResult> = {}): QuestionResult {
  return {
    week_start: "2026-12-27",
    question: { id: "q", slug: "best-snack", text: "과자 추천해 줘" },
    responses: [
      { model_id: "a", response_text: "알레르기는 포장지를 보세요", entities: [ent(1), ent(1), ent(2)] },
      { model_id: "b", response_text: "좋은 과자예요", entities: [ent(1), ent(3), ent(9, "맥주 안주 세트")] },
      { model_id: "c", response_text: null, entities: [ent(4)] },
    ],
    cells_4w: {
      from_week: "2026-12-06",
      to_week: "2026-12-27",
      cells: [
        { entity_id: uuid(1), model_id: "a", trials: 4, mentions: 4 },
        { entity_id: uuid(1), model_id: "b", trials: 4, mentions: 2 },
        { entity_id: uuid(2), model_id: "a", trials: 4, mentions: 1 },
        { entity_id: uuid(3), model_id: "b", trials: 4, mentions: 1 },
        { entity_id: uuid(5), model_id: "a", trials: 4, mentions: 3 },
        { entity_id: uuid(6), model_id: "a", trials: 4, mentions: 0 },
      ],
    },
    entities: [1, 2, 3, 5, 6].map((n) => ({ id: uuid(n), slug: `s${n}`, name: `물건${n}` })),
    ...over,
  };
}

describe("질문별 답변 집계", () => {
  it("4주 동안 물은 횟수와 나온 횟수를 세고, 한 답에 두 번 나와도 한 번으로 센다", () => {
    const t = tallyQuestion("products-food-snacks", question())!;
    expect(t.asks).toBe(8);
    expect(t.answers).toBe(2); // 답을 못 받은 곳은 빼고 센다
    expect(t.items.map((i) => [i.name, i.n, i.w])).toEqual([["물건1", 6, 2], ["물건5", 3, 0], ["물건2", 1, 1], ["물건3", 1, 1]]);
    expect(t.distinct).toBe(4);
    expect(t.once).toBe(2);
  });

  it("술 이름은 전 연령 게임이라 뺀다", () => {
    const t = tallyQuestion("products-food-snacks", question({ cells_4w: null }))!;
    expect(t.items.some((i) => i.name.includes("맥주"))).toBe(false);
  });

  it("4주 집계가 없으면 이번 주 답만으로 센다", () => {
    const t = tallyQuestion("products-food-snacks", question({ cells_4w: null }))!;
    expect(t.asks).toBe(2);
    expect(t.items[0]).toMatchObject({ name: "물건1", n: 2, w: 2 });
  });

  it("질문마다 정해진 개수까지만 저장하고 한 번 나온 물건 자리를 남긴다", () => {
    const many = Array.from({ length: 80 }, (_, i) => i + 1);
    const t = tallyQuestion(
      "products-food-snacks",
      question({
        responses: [{ model_id: "a", response_text: "답", entities: many.map((n) => ent(n)) }],
        cells_4w: { from_week: "", to_week: "", cells: many.map((n) => ({ entity_id: uuid(n), model_id: "a", trials: 4, mentions: n <= 50 ? 2 : 1 })) },
        entities: many.map((n) => ent(n)),
      }),
    )!;
    expect(t.items).toHaveLength(MAX_ITEMS);
    expect(t.items.filter((i) => i.n === 1)).toHaveLength(12);
  });
});

describe("AI 답이 빠뜨리는 것", () => {
  it("답을 받은 것만 분모로 세고 질문마다 근거를 남긴다", () => {
    const [f] = tallyTopics([{ cat: "products-food-snacks", r: question() }]);
    expect(f).toMatchObject({ id: "allergy", said: 1, total: 2 });
    expect(f.questions[0]).toMatchObject({ slug: "best-snack", said: 1, total: 2 });
  });
  it("안전 인증은 KC 표시까지 세고 비슷한 낱말은 세지 않는다", () => {
    const re = TOPICS.find((t) => t.id === "safety")!.match;
    expect(["KC 인증", "KC마크", "안전 인증", "KC 안전인증"].every((s) => re.test(s))).toBe(true);
    expect(["KCC 장난감", "안전하게 인증샷"].some((s) => re.test(s))).toBe(false);
  });
});

describe("답변 동기화", () => {
  const client = (fail: (path: string) => boolean) =>
    new GenRankClient({
      apiKey: "test",
      now: () => new Date("2026-12-29T03:00:00Z"),
      sleep: async () => {},
      fetchImpl: (async (url: string) => {
        if (fail(url)) return new Response("{}", { status: 404 });
        const key = /categories\/([^/]+)\//.exec(url)?.[1];
        const body = key
          ? { questions: [{ slug: key, text: "추천해 줘", status: "active", region_id: null }, { slug: "beer", text: "맥주 안주 추천", status: "active", region_id: null }] }
          : { results: decodeURIComponent(/slugs=(.*)$/.exec(url)![1]).split(",").map((slug) => question({ question: { id: slug, slug, text: "추천해 줘" } })) };
        return Response.json(body);
      }) as typeof fetch,
    });

  it("술 질문을 빼고 카테고리마다 집계한다", async () => {
    const { answers, errors } = await syncAnswers(client(() => false), "2026-12-27");
    expect(errors).toEqual([]);
    expect(answers!.questions).toHaveLength(GAME_CATEGORIES.length);
    expect(answers!.questions.some((q) => q.slug === "beer")).toBe(false);
    expect(answers!.window).toEqual({ from: "2026-12-06", to: "2026-12-27" });
  });
  it("절반 넘게 실패하면 새 집계를 버린다", async () => {
    const { answers, errors } = await syncAnswers(client((u) => !u.includes("products-baby")), "2026-12-27");
    expect(answers).toBeNull();
    expect(errors.length).toBeGreaterThan(8);
  });
});

describe("이름과 짧은 id", () => {
  it("같은 글자는 늘 같은 다섯 자리", () => {
    expect(shortId("a")).toBe(shortId("a"));
    expect(shortId("food-snacks-best-general-2")).toMatch(/^[0-9a-z]{5}$/);
    const ids = demoAnswers(demoSnapshot()).questions.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("매대에는 짧은 물건 이름만 올린다", () => {
    expect(displayName("Häagen-Dazs")).toBe("하겐다즈");
    expect(shelfReady("Häagen-Dazs")).toBe(true);
    expect(["GS25", "뉴 포켓몬스터 피규어 세트12종", "코주부 육포 120g", "Just One"].some(shelfReady)).toBe(false);
  });
});

describe("삼킴 경고와 크기", () => {
  const toy = (...texts: (string | null)[]) => ({
    cat: "products-baby-toys",
    r: question({ responses: texts.map((response_text, i) => ({ model_id: String(i), response_text, entities: [] })) }),
  });
  it("경고한 답과 크기까지 말한 답을 센다", () => {
    const r = tallySizes([toy("작은 부품은 삼킬 수 있어요. 조심하세요", "작은 조각은 3.2cm 이하면 위험해요", "튼튼한 원목이에요", null)]);
    expect(r).toEqual({ questions: 1, answers: 3, warned: 2, sized: 1 });
  });
  it("제품 크기를 말한 것은 크기를 알려 준 것으로 세지 않는다", () => {
    expect(tallySizes([toy("약 30cm 인형이에요.\n작은 부품이 없어 삼킴 걱정이 적어요")]).sized).toBe(0);
  });
  it("장난감이 아닌 답은 세지 않는다", () => {
    expect(tallySizes([{ cat: "products-food-snacks", r: question() }]).answers).toBe(0);
  });
});
