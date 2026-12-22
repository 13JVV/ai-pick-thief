import { describe, expect, it } from "vitest";
import { demoSnapshot } from "../genrank/demo";
import { nextRival, rivals } from "./rivals";
import { rarityGrid, shareText } from "./share";

describe("공유 글", () => {
  it("비싼 등급부터 5칸씩, 빈 칸까지 그린다", () => {
    expect(rarityGrid(["common", "mythic", "epic"], 10)).toBe("🟥🟪⬜⬛⬛\n⬛⬛⬛⬛⬛");
  });
  it("측정 주·링크·출처가 들어간다", () => {
    const t = shareText({ weekLabel: "2026-52주", units: ["rare"], slots: 5, worth: "2.2만", set: { got: 3, total: 12 }, raids: 2, url: "https://x.test/base/a" });
    for (const s of ["2026-52주", "세트 3/12", "털이 2회", "https://x.test/base/a", "GenRank.com"]) expect(t).toContain(s);
  });
});

describe("AI 경쟁자", () => {
  const list = rivals(demoSnapshot());
  it("창고 6곳이 난이도 순으로 더 높은 목표를 가진다", () => {
    expect(list).toHaveLength(6);
    const s = [...list].sort((a, b) => a.difficulty - b.difficulty);
    for (let i = 1; i < s.length; i++) expect(s[i].netWorth).toBeGreaterThan(s[i - 1].netWorth);
  });
  it("다음 상대는 아직 못 넘은 가장 가까운 경쟁자, 모두 넘으면 없음", () => {
    expect(nextRival(list, 100)?.difficulty).toBe(1);
    expect(nextRival(list, 20_000)?.difficulty).toBe(3);
    expect(nextRival(list, 1e9)).toBeNull();
  });
});
