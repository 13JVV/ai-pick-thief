import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GAME_CATEGORIES, aiIdForModel, weekLabel } from "./config";
import { demoSnapshot } from "./demo";
import {
  buildCategory,
  buildVaults,
  incomeFor,
  mentionsByAi,
  priceFor,
  rarityFromRank,
  topCitation,
  traitsFor,
} from "./mapping";
import type { CitationsResponse, MatrixResponse, RankingsResponse } from "./types";

const sample = <T>(name: string): T => JSON.parse(readFileSync(`docs/api-samples/${name}`, "utf8"));

describe("등급(순위 → 등급)", () => {
  it("기획안 5장 경계값", () => {
    expect(rarityFromRank(1)).toBe("mythic");
    expect(rarityFromRank(2)).toBe("legendary");
    expect(rarityFromRank(3)).toBe("legendary");
    expect(rarityFromRank(4)).toBe("epic");
    expect(rarityFromRank(10)).toBe("epic");
    expect(rarityFromRank(11)).toBe("rare");
    expect(rarityFromRank(30)).toBe("rare");
    expect(rarityFromRank(31)).toBe("common");
    expect(rarityFromRank(500)).toBe("common");
  });
});

describe("특성(순위 변화·AI별 차이)", () => {
  const six = { chatgpt: 1, "naver-briefing": 2, gemini: 1, claude: 3, "google-overview": 1, "naver-tab": 1 };
  it("3계단 이상(그리고 지난 순위의 25% 이상) 상승은 급상승", () => {
    expect(traitsFor({ rank: 4, previous_rank: 7 }, null)).toEqual(["rising"]);
    expect(traitsFor({ rank: 4, previous_rank: 6 }, null)).toEqual([]);
    expect(traitsFor({ rank: 80, previous_rank: 84 }, null)).toEqual([]);
    expect(traitsFor({ rank: 60, previous_rank: 84 }, null)).toEqual(["rising"]);
  });
  it("지난주 없으면 신규", () => {
    expect(traitsFor({ rank: 20, previous_rank: null }, null)).toEqual(["new"]);
  });
  it("5계단 이상 하락", () => {
    expect(traitsFor({ rank: 12, previous_rank: 7 }, null)).toEqual(["falling"]);
    expect(traitsFor({ rank: 11, previous_rank: 7 }, null)).toEqual([]);
    expect(traitsFor({ rank: 60, previous_rank: 50 }, null)).toEqual([]);
  });
  it("AI 6곳 모두 언급하면 만장일치, 1곳만이면 단독픽", () => {
    expect(traitsFor({ rank: 1, previous_rank: 1 }, six)).toEqual(["unanimous"]);
    // 질문 192번(AI당 32번)이면 AI마다 4번 이상 추천해야 만장일치
    expect(traitsFor({ rank: 1, previous_rank: 1 }, six, 192)).toEqual([]);
    const strong = { chatgpt: 4, "naver-briefing": 5, gemini: 9, claude: 4, "google-overview": 6, "naver-tab": 4 };
    expect(traitsFor({ rank: 1, previous_rank: 1 }, strong, 192)).toEqual(["unanimous"]);
    const solo = { ...six, chatgpt: 0, "naver-briefing": 0, gemini: 0, "google-overview": 0, "naver-tab": 0 };
    expect(traitsFor({ rank: 1, previous_rank: 1 }, solo)).toEqual(["solo"]);
  });
});

describe("수입·가격", () => {
  it("등급 기본 수입 × (0.8~1.2) × 특성 배수", () => {
    expect(incomeFor("common", 0, [])).toBe(0.8);
    expect(incomeFor("common", 1, [])).toBe(1.2);
    expect(incomeFor("epic", 0.5, ["rising"])).toBe(50);
    expect(incomeFor("mythic", 0.5, ["unanimous", "rising"])).toBe(3000);
  });
  it("특성이 붙으면 가격 ×1.5, 하락만 있으면 그대로", () => {
    expect(priceFor("rare", [])).toBe(300);
    expect(priceFor("rare", ["new"])).toBe(450);
    expect(priceFor("rare", ["unanimous"])).toBe(900);
    expect(priceFor("rare", ["falling"])).toBe(300);
  });
});

describe("실제 응답 샘플로 매핑", () => {
  it("AI 서비스 이름을 model_id 로 찾는다", () => {
    const m = sample<MatrixResponse>("products-baby-toys.matrix.json");
    const ids = m.surfaces.map((s) => aiIdForModel(s.model_id));
    expect(ids.sort()).toEqual(["chatgpt", "claude", "gemini", "google-overview", "naver-briefing", "naver-tab"]);
    const lego = mentionsByAi(m.rows[0])!;
    expect(lego.claude).toBe(9);
  });
  it("장난감 카테고리 스냅숏을 만든다", () => {
    const r = sample<RankingsResponse>("products-baby-toys.rankings.json");
    const cat = buildCategory({
      config: GAME_CATEGORIES[0],
      rankings: r.rankings,
      total: r.total,
      matrix: sample<MatrixResponse>("products-baby-toys.matrix.json"),
      citations: sample<CitationsResponse>("products-baby-toys.citations.json"),
      history: null,
    });
    const first = cat.brands[0];
    expect(first.rarity).toBe("mythic");
    expect(first.key).toBe(`products-baby-toys:${first.id}`);
    expect(first.traits).toContain("unanimous");
    const newcomer = cat.brands.find((b) => b.previousRank === null)!;
    expect(newcomer.traits).toContain("new");
    expect(cat.topCitation?.domain).toBe("blog.naver.com");
  });
  it("인용 출처 유형 합계 1위", () => {
    const c = sample<CitationsResponse>("products-baby-toys.citations.json");
    expect(topCitation(c).type?.type).toBe("portal");
  });
});

describe("AI 창고", () => {
  it("6곳이 만들어지고 0번은 신화, 카테고리당 2개까지", () => {
    const snap = demoSnapshot();
    const vaults = buildVaults(snap.categories, {});
    expect(vaults).toHaveLength(6);
    const idx = new Map(snap.categories.flatMap((c) => c.brands).map((b) => [b.key, b]));
    for (const v of vaults) {
      expect(v.brandKeys.length).toBeGreaterThan(3);
      expect(idx.get(v.brandKeys[0])?.rarity).toBe("mythic");
      const cats = v.brandKeys.map((k) => k.split(":")[0]);
      for (const c of new Set(cats)) expect(cats.filter((x) => x === c).length).toBeLessThanOrEqual(2);
    }
  });
});

describe("측정 주 표기", () => {
  it("주 시작일(일요일) → ISO 주차", () => {
    expect(weekLabel("2026-12-20")).toBe("2026-52주");
    expect(weekLabel("2026-12-27")).toBe("2026-53주");
    expect(weekLabel("2027-01-03")).toBe("2027-01주");
  });
});
