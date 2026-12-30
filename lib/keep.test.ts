import { describe, expect, it } from "vitest";
import { GIFTS, type GiftAsk } from "./gift";
import { aiPicks, artOf, cardText, hideMore, isLate, kindPicks, reportOf, sameName, tellText, validOrder, viewOf, type GiverItem, type Keep, type KeepItem } from "./keep";

const ask = (slug: string, name: string): GiftAsk => ({ slug, text: slug, boxes: ["a", "b", "c"].map((ai) => ({ ai, item: "x" })), items: [{ slug: "x", name, by: ["a", "b", "c"] }] });
const NAMES: Record<string, string> = { "long-wallets-gifts-mom": "닥스", "health-vitamins-best-red-ginseng": "정관장", "regional-specialty-bread-gifts": "성심당", "food-tea-best-gift-set": "오설록 프리미엄 티 컬렉션" };
const asks = GIFTS.map((g) => ask(g.slug, NAMES[g.slug] ?? `${g.common[0]} 하나`));

describe("섞을 선물", () => {
  it("종류가 붙은 이름으로 서로 다른 그림만 뽑는다", () => {
    const p = aiPicks(asks, "엄마", 6);
    expect(p.map((x) => x.name)).toEqual(expect.arrayContaining(["닥스 장지갑", "정관장 홍삼", "성심당 빵"]));
    expect(new Set(p.map((x) => x.art)).size).toBe(6);
  });
  it("이미 종류가 들어 있는 이름에는 덧붙이지 않는다", () => {
    expect(aiPicks(asks, "친구", 6).find((x) => x.art === "tea")?.name).toBe("오설록 프리미엄 티 컬렉션");
  });
  it("내 후보와 같은 종류는 뺀다. 브랜드만 적어도 알아챈다", () => {
    expect(aiPicks(asks, "엄마", 6, "가죽 장지갑").some((x) => x.art === "wallet")).toBe(false);
    expect(aiPicks(asks, "엄마", 6, "성심당").some((x) => x.art === "bread")).toBe(false);
  });
  it("적은 말로 그림을 고르고, 모르는 것은 모른다고 한다", () => {
    expect(artOf("수면 양말")).toBe("socks");
    expect(artOf("손마사지기")).toBe("massager");
    expect(artOf("화투")).toBeNull();
  });
});

const items: KeepItem[] = [
  { name: "수면 양말", art: "socks", from: "me", by: ["me"] },
  { name: "정관장 홍삼", art: "ginseng", from: "ai", ask: "q", slug: "s", n: 4, of: 6 },
  { name: "용돈 봉투", art: "envelope", from: "cash" },
];
const keep: Keep = { id: "a", v: 0, givers: ["me"], join: "J", who: "엄마", week: "2026-53주", items, order: [1, 0, 2], createdAt: 0, until: 9 };

describe("함께 숨기기", () => {
  const open: Keep = { ...keep, order: null };
  it("AI 추천 하나와 바꾸고, 서로의 선물은 이름도 그림도 모른다", () => {
    const k = hideMore(open, "sis", "안마 쿠션", "massager") as Keep;
    expect(k.items.map((i) => i.from)).toEqual(["me", "me", "cash"]);
    const mine = JSON.stringify(viewOf(k, "me"));
    expect(mine).not.toContain("안마");
    expect(mine).toContain("같이 숨긴 선물");
    expect(JSON.stringify(viewOf(k, "sis"))).not.toContain("수면");
    // 받을 사람은 여전히 모두 본다
    expect(JSON.stringify(viewOf(k, null))).toContain("안마 쿠션");
  });
  it("같은 선물은 상자 하나로 합치고 둘 다 알게 한다", () => {
    const k = hideMore(open, "sis", "양말 수면", "socks") as Keep;
    expect(k.items).toHaveLength(3);
    for (const g of ["me", "sis"]) expect((viewOf(k, g) as { items: { twins?: number }[] }).items[0].twins).toBe(1);
  });
  it("초대 주소로 오면 진열장 속은 안 보이고, 끝났거나 꽉 차면 못 숨긴다", () => {
    expect(viewOf(open, "sis", "J")).toMatchObject({ role: "join", givers: 1 });
    expect(JSON.stringify(viewOf(open, "sis", "J"))).not.toContain("양말");
    expect(viewOf(open, "sis", "X").role).toBe("guest");
    expect(hideMore(keep, "sis", "책", "book")).toBe("done");
    expect(hideMore({ ...open, givers: ["a", "b", "c"] }, "sis", "책", "book")).toBe("full");
  });
  it("표기가 달라도 같은 이름으로 본다", () => {
    expect(sameName("디올 립스틱", "Dior 립스틱")).toBe(true);
    expect(sameName("정관장 홍삼", "홍삼 정관장")).toBe(true);
    expect(sameName("정관장 홍삼", "한삼인 홍삼")).toBe(false);
  });
});

describe("한 종류 안에서 고르기", () => {
  const items = ["닥스", "루이 비통", "루이비통 (Louis Vuitton)", "구찌", "헤지스"].map((name, i) => ({ slug: `s${i}`, name, by: ["a", "b", "c", "d", "e"].slice(i) }));
  const wallets: GiftAsk = { slug: "long-wallets-gifts-mom", text: "", boxes: [], items };
  it("많이 말한 차례로, 표기만 다른 것과 내 후보는 뺀다", () => {
    expect(kindPicks(wallets, 6).map((i) => i.name)).toEqual(["닥스 장지갑", "루이 비통 장지갑", "구찌 장지갑", "헤지스 장지갑"]);
    expect(kindPicks(wallets, 6, "닥스").map((i) => i.name)).not.toContain("닥스 장지갑");
  });
});

describe("결과", () => {
  it("받을 사람에게는 누가 고른 것인지도, AI 수도, 숨긴 사람 번호도 보내지 않는다", () => {
    const text = JSON.stringify(viewOf(keep, null));
    for (const leak of ["from", "slug", '"n"', "givers", "join", "order", '"by"']) expect(text).not.toContain(leak);
    expect(viewOf(keep, "me").role).toBe("giver");
  });
  it("내준 순서대로 자리를 말한다", () => {
    expect(reportOf(items, [1, 2, 0], "엄마")).toMatchObject({ place: 1, title: "끝까지 지키셨어요", buy: 0 });
    expect(reportOf(items, [2, 0, 1], "친구")).toMatchObject({ place: 2, buy: 0 });
    expect(reportOf(items, [1, 0, 2], "엄마").text).toContain("용돈 봉투와 둘만");
  });
  it("빠지거나 겹친 순서는 받지 않는다", () => {
    expect(validOrder([0, 1, 2], 3)).toEqual([0, 1, 2]);
    for (const bad of [[0, 1], [0, 0, 1], [0, 1, 3], "012", [0, 1, 1.5]]) expect(validOrder(bad, 3)).toBeNull();
  });
});

it("새 주 답을 8일 넘게 못 받았을 때만 늦었다고 한다", () => {
  const at = "2026-12-28T02:00:00Z";
  expect(isLate(at, Date.parse("2027-01-04T02:10:00Z"))).toBe(false);
  expect(isLate(at, Date.parse("2027-01-06T02:00:00Z"))).toBe(true);
});

describe("결과 뒤에 쓰는 말", () => {
  const six: GiverItem[] = [
    { name: "수면 양말", art: "socks", from: "me" },
    { name: "닥스 장지갑", art: "wallet", from: "ai", ask: "a", n: 3, of: 6 },
    { name: "정관장 홍삼", art: "ginseng", from: "ai", ask: "b", n: 4, of: 6 },
    { name: "같이 숨긴 선물", art: null, from: "other" },
  ];
  it("끝까지 지킨 선물이면 쪽지에서 떠본 사실을 털어놓는다", () => {
    expect(cardText(six, [1, 2, 3, 0], "엄마")).toBe("도둑한테도 수면 양말은 안 내주셨죠? 진짜로 가져왔어요.");
    expect(tellText(six, [1, 2, 3, 0], "엄마")).toContain("이걸로 살까?");
  });
  it("내 것이 밀리고 AI 추천이 남았으면 그 선물로 쪽지를 쓴다", () => {
    expect(cardText(six, [0, 1, 3, 2], "친구")).toContain("정관장 홍삼은");
    expect(tellText(six, [0, 1, 3, 2], "엄마")).toContain("정관장 홍삼을 지키셨어");
  });
  it("중간에 내준 선물은 화면과 알리는 말이 같다", () => {
    expect(reportOf(six, [1, 3, 0, 2], "엄마").place).toBe(2);
    const five: GiverItem[] = [...six, { name: "용돈 봉투", art: "envelope", from: "cash" }];
    expect(reportOf(five, [1, 3, 0, 4, 2], "엄마").text).toContain("딱 중간");
    expect(tellText(five, [1, 3, 0, 4, 2], "엄마")).toContain("딱 중간이었어");
  });
  it("함께 숨긴 사람의 선물이 남았으면 쪽지를 권하지 않는다", () => {
    expect(cardText(six, [0, 1, 2, 3], "엄마")).toBeNull();
    expect(reportOf(six, [0, 1, 2, 3], "엄마").buy).toBeNull();
  });
});
