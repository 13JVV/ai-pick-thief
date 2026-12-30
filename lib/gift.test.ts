import { describe, expect, it } from "vitest";
import { ASKED_ME, ASK_THEM, cleanGift, giftDef, sameGift, sureFact, sureWord, tallyGift, topBox } from "./gift";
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
});

describe("내 선물 견주기", () => {
  it("띄어쓰기와 흔한 말이 달라도 같은 선물로 본다", () => {
    expect(sameGift("닥스 장지갑", "닥스", wallet)).toBe(true);
    expect(sameGift("루이비통", "루이 비통", wallet)).toBe(true);
    expect(sameGift("셀린느", "닥스", wallet)).toBe(false);
  });
  it("영어로 적힌 상품을 한글로 적어도 찾는다", () => {
    expect(sameGift("버버리", "Burberry", wallet)).toBe(true);
    expect(sameGift("스탠리", "Stanley (텀블러)", giftDef("home-tableware-best-tumbler"))).toBe(true);
  });
  it("흔한 말만 적으면 견주지 않는다", () => {
    expect(cleanGift("장지갑 ", wallet)).toBe("");
    expect(sameGift("지갑", "닥스", wallet)).toBe(false);
  });
});

describe("AI가 누구에게 묻는지", () => {
  it("주는 사람에게 더 알려 달라는 말만 센다", () => {
    for (const t of ["예산과 받는 분 취향을 알려주시면 좁혀 드릴게요", "아래 내용을 알려 주세요", "관계를 알려주시겠어요?", "취향을 알고 있다면 말씀해 주세요", "스타일 알려주면 더 딱 맞게"]) expect(ASKED_ME.test(t), t).toBe(true);
    for (const t of ["보관 방법을 함께 알려주면 좋아요", "널리 알려진 브랜드"]) expect(ASKED_ME.test(t), t).toBe(false);
  });
  it("받을 사람에게 직접 물어보라는 말만 센다", () => {
    for (const t of ["어머니께 슬쩍 여쭤보세요", "받는 분에게 물어보세요", "매장에서 직접 고르게 하세요", "함께 고르는 것도 좋아요"]) expect(ASK_THEM.test(t), t).toBe(true);
    for (const t of ["단맛 위주 취향 확인 필요", "취향 파악하기"]) expect(ASK_THEM.test(t), t).toBe(false);
  });
  it("답마다 어느 AI인지 남긴다", () => {
    const r = result([["닥스", 1]], [["닥스", 1]], [["닥스", 1]]);
    r.responses[1].response_text = "예산을 알려주시면 더 골라 드릴게요";
    expect(tallyGift(r)).toMatchObject({ askedMe: ["naver-briefing"], askThem: [] });
  });
});

describe("걱정하지 말라는 말", () => {
  it("무난하다, 실패가 적다, 호불호가 적다는 말만 센다", () => {
    for (const [t, w] of [["닥스가 무난한 선택지예요", "무난하다"], ["실패 없는 명절 선물", "실패가 적다"], ["실패 확률이 낮아요", "실패가 적다"], ["실패 확률을 줄일 수 있어요", "실패가 적다"], ["호불호가 거의 없어요", "호불호가 적다"]]) expect(sureWord(t), t).toBe(w);
    for (const t of ["무난하지 않은 색", "호불호가 갈려요", "실패할 수 있어요", "인기가 많아요"]) expect(sureWord(t), t).toBeNull();
  });
  it("그런 말을 하면서도 추천이 가장 많이 갈린 질문을 고른다", () => {
    const r = result([["닥스", 1]], [["생로랑", 1]], [["몽블랑", 1]], [["헤지스", 1]]);
    for (const x of r.responses) if (x.response_text) x.response_text = "무난해요";
    const same = result([["닥스", 1]], [["닥스", 1]], [["닥스", 1]]);
    const f = sureFact([tallyGift(same)!, tallyGift(r)!]);
    expect(f).toMatchObject({ all: 7, sure: 4, best: { kinds: 4, sure: 4, of: 4 } });
    // 예전에 받은 주에는 이 집계가 없다
    expect(sureFact([{ ...tallyGift(r)!, sure: undefined }])).toEqual({ all: 0, sure: 0, best: null });
  });
});
