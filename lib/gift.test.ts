import { describe, expect, it } from "vitest";
import { GIFTS, cleanGift, giftDef, judge, lessCommon, sameGift, tallyGift, topBox } from "./gift";
import type { QuestionResult } from "./genrank/types";

const MODELS = ["openai/x", "serpapi/naver-ai-overview", "google/gemini-x", "anthropic/x", "serpapi/google-ai-overview", "serpapi/naver-ai-mode"];
const wallet = giftDef("long-wallets-gifts-mom");
/** 답마다 [이름, 순위] 목록 */
const result = (...answers: ([string, number][] | null)[]): QuestionResult => ({
  week_start: "2026-12-27",
  question: { id: "q", slug: wallet.slug, text: "엄마 선물" },
  responses: answers.map((a, i) => ({
    model_id: MODELS[i],
    response_text: a ? "답" : null,
    entities: (a ?? []).map(([name, rank]) => ({ id: name, slug: name, name, rank, role: "answer" })),
  })),
  cells_4w: null,
  entities: [],
});
const ask = tallyGift(result([["닥스", 1], ["Gucci", 2]], [["닥스", 1]], [["루이 비통", 2], ["닥스", 3]], [["한삼인", 6]], null, [["Burberry", 1], ["셀린느", 2]]))!;

describe("선물 상자", () => {
  it("AI마다 맨 앞에 추천한 상품을 넣고, 답을 못 받은 AI 는 뺀다", () => {
    expect(ask.boxes).toEqual([
      { ai: "chatgpt", item: "닥스" },
      { ai: "naver-briefing", item: "닥스" },
      { ai: "gemini", item: "루이 비통" },
      { ai: "claude", item: null },
      { ai: "naver-tab", item: "Burberry" },
    ]);
  });
  it("한참 뒤에 나온 상품은 맨 앞 추천으로 세지 않는다", () => {
    expect(ask.boxes.find((b) => b.ai === "claude")!.item).toBeNull();
    expect(ask.items.some((i) => i.name === "한삼인")).toBe(true);
  });
  it("상품을 말한 상자가 셋보다 적으면 쓰지 않는다", () => {
    expect(tallyGift(result([["닥스", 1]], [["닥스", 1]]))).toBeNull();
  });
  it("술 이름은 전 연령 게임이라 뺀다", () => {
    const a = tallyGift(result([["한라산 소주", 1], ["마음샌드", 2]], [["닥스", 1]], [["닥스", 1]]))!;
    expect(a.items.some((i) => i.name.includes("소주"))).toBe(false);
    expect(a.boxes[0].item).toBe("마음샌드");
  });
  it("가장 많이 겹친 상자를 찾는다", () => {
    expect(topBox(ask)).toMatchObject({ item: { name: "닥스" }, n: 2, of: 5 });
  });
  it("덜 뻔한 선물은 한 곳만 말했고 상자에 없는 것이다", () => {
    expect(lessCommon(ask).map((i) => i.name)).toEqual(["구찌", "한삼인", "셀린느"]);
  });
});

describe("내 선물 견주기", () => {
  it("띄어쓰기와 흔한 말이 달라도 같은 선물로 본다", () => {
    expect(judge(ask, wallet, "닥스 장지갑")).toEqual({ verdict: "caught", same: ["chatgpt", "naver-briefing"], said: ["chatgpt", "naver-briefing", "gemini"] });
    expect(judge(ask, wallet, "루이비통").verdict).toBe("caught");
  });
  it("영어로 적힌 상품을 한글로 적어도 찾는다", () => {
    expect(judge(ask, wallet, "버버리").verdict).toBe("caught");
    expect(judge(ask, wallet, "burberry").verdict).toBe("caught");
    expect(sameGift("스탠리", "Stanley (텀블러)", giftDef("home-tableware-best-tumbler"))).toBe(true);
  });
  it("상자에는 없지만 답에 나온 선물과 아무도 말하지 않은 선물을 나눈다", () => {
    expect(judge(ask, wallet, "셀린느")).toEqual({ verdict: "known", same: [], said: ["naver-tab"] });
    expect(judge(ask, wallet, "손편지")).toEqual({ verdict: "fresh", same: [], said: [] });
  });
  it("흔한 말만 적으면 견주지 않는다", () => {
    expect(cleanGift("장지갑 ", wallet)).toBe("");
    expect(cleanGift(" ", wallet)).toBe("");
    expect(judge(ask, wallet, "지갑").verdict).toBe("fresh");
  });
  it("보기로 적어 둔 이름은 흔한 말에 걸리지 않는다", () => {
    for (const g of GIFTS) expect(cleanGift(g.hint.replace("예: ", ""), g), g.label).not.toBe("");
  });
});
