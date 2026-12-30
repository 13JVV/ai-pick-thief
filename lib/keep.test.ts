import { describe, expect, it } from "vitest";
import { GIFTS, type GiftAsk } from "./gift";
import { aiPicks, artOf, reportOf, validOrder, viewOf, type Keep, type KeepItem } from "./keep";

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
  { name: "수면 양말", art: "socks", from: "me" },
  { name: "정관장 홍삼", art: "ginseng", from: "ai", ask: "q", slug: "s", n: 4, of: 6 },
  { name: "용돈 봉투", art: "envelope", from: "cash" },
];
const keep: Keep = { id: "a", v: 0, owner: "me", who: "엄마", week: "2026-53주", items, order: [1, 0, 2], createdAt: 0, until: 9 };

describe("결과", () => {
  it("받을 사람에게는 누가 고른 것인지도, AI 수도, 보낸 사람 번호도 보내지 않는다", () => {
    const text = JSON.stringify(viewOf(keep, null));
    for (const leak of ["from", "slug", '"n"', "owner\":", "order"]) expect(text).not.toContain(leak);
    expect(viewOf(keep, "me").role).toBe("owner");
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
