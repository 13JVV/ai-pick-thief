import { describe, expect, it } from "vitest";
import { GATHERINGS, buildShelves, encodeBag, parseBag, pickOf, resolveBag, shoppingList, verdict, weekCode, weekFromCode, type BagRef } from "./bag";
import { demoAnswers } from "./genrank/answers";
import { demoSnapshot } from "./genrank/demo";

const now = demoAnswers(demoSnapshot());
const shelves = buildShelves(GATHERINGS[0], now);
const ref = (corner = false): BagRef => ({
  gathering: "party",
  week: weekCode(now.weekLabel),
  picks: shelves.map((s) => [s.asks[0].qid, (corner && s.asks[0].corner[0] ? s.asks[0].corner : s.asks[0].front)[0].id]),
});

describe("매대", () => {
  it("모임마다 매대 4칸이 채워지고 앞줄은 여러 번, 구석은 한 번 나온 물건이다", () => {
    for (const g of GATHERINGS) {
      const s = buildShelves(g, now);
      expect(s).toHaveLength(4);
      for (const a of s.flatMap((x) => x.asks)) {
        expect(a.front.every((x) => x.n > 1)).toBe(true);
        expect(a.corner.every((x) => x.n === 1)).toBe(true);
      }
    }
  });
  it("절반 이상이면 대세, 한 번이면 숨은 픽", () => {
    expect([pickOf(12, 24), pickOf(11, 24), pickOf(1, 24), pickOf(1, 1)]).toEqual(["common", "split", "hidden", "hidden"]);
  });
});

describe("보따리 주소", () => {
  it("주소로 바꿨다가 되돌려도 같다", () => {
    const r: BagRef = { ...ref(), swap: { at: 2, was: ref().picks[2] } };
    expect(parseBag(encodeBag(r))).toEqual(r);
    expect(weekFromCode(weekCode("2026-53주"))).toBe("2026-53주");
  });
  it("고친 주소는 거절한다", () => {
    const code = encodeBag(ref());
    for (const bad of ["", "party", "nope-2653-abc", code + "-xx", code.replace("party", "partyx"), `${code}-${code.split("-")[2]}`, code + "-s9" + code.split("-")[2]]) expect(parseBag(bad)).toBeNull();
    expect(resolveBag(`party-2653-${"0".repeat(13)}`, now, null)).toBeNull();
  });
});

describe("보따리", () => {
  it("고른 물건, 횟수, 질문이 들어 있고 장보기 목록에 출처가 있다", () => {
    const b = resolveBag(encodeBag(ref()), now, null)!;
    expect(b.items).toHaveLength(4);
    expect(b.items[0].goods.n).toBe(shelves[0].asks[0].front[0].n);
    expect(b.old).toBe(false);
    expect(shoppingList(b, "https://x.test")).toContain("출처 GenRank.com");
  });
  it("친구가 바꿔치기한 칸의 원래 물건을 보여 준다", () => {
    const r = ref();
    const was = r.picks[1];
    const next: BagRef = { ...r, picks: r.picks.map((p, i) => (i === 1 ? [p[0], shelves[1].asks[0].front[1].id] : p)), swap: { at: 1, was } };
    expect(resolveBag(encodeBag(next), now, null)!.swapped).toEqual({ at: 1, was: shelves[1].asks[0].front[0].name });
  });
  it("주가 바뀌면 이번 주 답에서 사라진 물건을 알려 준다", () => {
    const code = encodeBag(ref());
    const [qid, id] = ref().picks[0];
    const next = structuredClone(now);
    next.weekLabel = "2027-01주";
    const q = next.questions.find((x) => x.id === qid)!;
    q.items = q.items.filter((i) => i.id !== id);
    const b = resolveBag(code, next, now)!;
    expect(b.old).toBe(true);
    expect(b.items[0]).toMatchObject({ gone: true, before: shelves[0].asks[0].front[0].n });
    expect(b.items[0].goods.n).toBe(0);
    expect(b.items[1].gone).toBe(false);
  });
  it("무엇을 고르느냐에 따라 보따리 성격이 달라진다", () => {
    const t = (...p: ("common" | "split" | "hidden")[]) => verdict(p.map((pick) => ({ pick }))).title;
    const all = [t("hidden", "hidden"), t("hidden", "hidden", "common"), t("hidden", "common", "common", "common"), t("common", "common"), t("split", "split")];
    expect(new Set(all).size).toBe(5);
  });
});
