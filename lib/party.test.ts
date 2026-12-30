import { describe, expect, it } from "vitest";
import type { GiftAsk } from "./gift";
import { MAX_GUESTS, MAX_RINGS, clashOf, giftWords, inferDef, keepUntil, ring, validDate, viewOf, type Party } from "./party";

const ask: GiftAsk = {
  slug: "health-vitamins-best-red-ginseng",
  text: "홍삼 브랜드 어디가 좋아?",
  boxes: [{ ai: "chatgpt", item: "jkj" }],
  items: [{ slug: "jkj", name: "정관장", by: ["chatgpt"] }, { slug: "everytime", name: "정관장 에브리타임", by: ["claude"] }],
};
const empty: Party = { id: "p", v: 0, title: "엄마 생신", date: null, createdAt: 0, until: 1e15, guests: [] };
const put = (p: Party, id: string, gift: string, at: number) => {
  const w = giftWords(gift, [ask])!;
  const r = ring(p, { id, name: id, keys: w.keys, kind: w.kind }, at);
  if (typeof r === "string") throw new Error(r);
  return r;
};
const clash = (p: Party, id: string) => clashOf(p, p.guests.find((g) => g.id === id)!);

describe("파티에서 견주기", () => {
  it("나중에 적은 사람에게만 겹쳤다고 알린다", () => {
    const p = put(put(empty, "a", "정관장 홍삼", 1), "b", "홍삼 정관장", 2);
    expect(clash(p, "a")).toBe("clear");
    expect(clash(p, "b")).toBe("same");
  });
  it("앞사람이 바꾸면 뒷사람은 안 겹치게 되고, 바꾼 사람이 뒤로 간다", () => {
    let p = put(put(empty, "a", "정관장 홍삼", 1), "b", "정관장 홍삼", 2);
    p = put(p, "a", "손편지", 3);
    expect(clash(p, "b")).toBe("clear");
    p = put(p, "a", "정관장 홍삼", 4);
    expect(clash(p, "a")).toBe("same");
    expect(clash(p, "b")).toBe("clear");
  });
  it("한글과 영어, 말의 순서가 달라도 같은 선물로 본다", () => {
    for (const [a, b] of [["버버리 목도리", "burberry 머플러"], ["디올 장지갑", "장지갑 Dior"], ["샤넬 향수", "Chanel 향수"], ["에르메스 스카프", "스카프 Hermes"], ["정관장 에브리타임 홍삼", "홍삼 정관장 에브리타임"]]) {
      expect(clash(put(put(empty, "a", a, 1), "b", b, 2), "b"), a).toBe("same");
    }
  });
  it("상품이 달라도 종류가 같으면 알려 준다", () => {
    const p = put(put(empty, "a", "정관장 홍삼", 1), "b", "한삼인 홍삼", 2);
    expect(clash(p, "b")).toBe("kind");
    expect(clash(put(p, "c", "홍삼", 3), "c")).toBe("kind");
  });
  it("AI 질문에 없는 선물도 끝말로 종류를 견준다", () => {
    const swap = put(put(empty, "a", "록시땅 핸드크림", 1), "b", "핸드크림 록시땅", 2);
    expect(clashOf(swap, swap.guests[1])).toBe("same");
    const p = put(put(put(empty, "a", "록시땅 핸드크림", 1), "b", "핸드크림 세트", 2), "c", "록시땅핸드크림", 3);
    expect(clash(p, "b")).toBe("kind");
    expect(clash(p, "c")).toBe("same");
    expect(clash(put(p, "d", "꽃다발", 4), "d")).toBe("clear");
  });
  it("같은 브랜드라도 종류가 다르면 다른 선물이다", () => {
    const p = put(put(empty, "a", "닥스 장지갑", 1), "b", "닥스 목도리", 2);
    expect(clash(p, "b")).toBe("clear");
  });
  it("직접 적은 글에서 종류를 알아채고, 빈 말은 받지 않는다", () => {
    expect(inferDef("정관장 홍삼 스틱")?.label).toBe("홍삼");
    expect(inferDef("꽃다발")).toBeNull();
    for (const x of ["", " ", "선물", "꽃", "선물 세트"]) expect(giftWords(x, [ask]), x).toBeNull();
  });
  it("초인종은 다섯 번까지, 같은 선물을 다시 넣는 것은 세지 않는다", () => {
    let p = put(empty, "a", "선물1호", 1);
    p = put(p, "a", "선물1호", 2);
    expect(p.guests[0].rings).toBe(1);
    for (let i = 2; i <= MAX_RINGS; i++) p = put(p, "a", `물건${i}`, i);
    expect(() => put(p, "a", "여섯째", 9)).toThrow("rings");
  });
  it("열두 명까지 받는다", () => {
    let p = empty;
    for (let i = 0; i < MAX_GUESTS; i++) p = put(p, `g${i}`, `물건${i}`, i);
    expect(() => put(p, "늦은이", "꽃다발", 99)).toThrow("full");
  });
  it("보내는 정보에 남의 표시와 겹친 사람 이름이 없다", () => {
    const p = put(put(empty, "a", "정관장 홍삼", 1), "b", "정관장 홍삼", 2);
    const v = viewOf(p, "a");
    expect(v).toEqual({ id: "p", title: "엄마 생신", date: null, guests: [{ name: "a", me: true }, { name: "b", me: false }], clashes: 1, mine: { clash: "clear", ringsLeft: 4 } });
    expect(JSON.stringify(viewOf(p, null))).not.toMatch(/홍삼|정관장|jkj/);
  });
  it("날짜는 오늘부터 1년 안, 보관은 그날부터 30일", () => {
    const now = Date.parse("2026-12-30T12:00:00+09:00");
    expect(validDate("2026-12-30", now)).toBe("2026-12-30");
    for (const d of ["2026-12-29", "2028-01-01", "내일", 3, "2027-13-01"]) expect(validDate(d, now)).toBeNull();
    expect(new Date(keepUntil("2027-02-07", now)).toISOString().slice(0, 10)).toBe("2027-03-09");
  });
});
