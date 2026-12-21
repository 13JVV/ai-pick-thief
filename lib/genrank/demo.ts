// CI·테스트·키 없는 로컬 실행용 데모 스냅숏. 실제 GenRank 데이터가 아니며 이름도 지어낸 것이다.
// 화면에는 "데모 데이터"라고 크게 표시한다.
import { AI_SERVICES, GAME_CATEGORIES, weekLabel } from "./config.ts";
import { buildCategory, buildVaults } from "./mapping.ts";
import type { Snapshot } from "./snapshot.ts";
import type { HistoryResponse, MatrixResponse, RankingItem } from "./types.ts";

const SYLLABLES = ["말랑", "반짝", "뽀송", "콩콩", "두근", "보들", "쫀득", "몽글", "바삭", "통통", "새콤", "포근"];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

export function demoSnapshot(week = "2026-12-20"): Snapshot {
  const rand = rng(52);
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const d = new Date(week + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - 7 * (7 - i));
    return d.toISOString().slice(0, 10);
  });
  const categories = GAME_CATEGORIES.map((config, ci) => {
    const n = 60;
    const rankings: RankingItem[] = Array.from({ length: n }, (_, i) => {
      const prev = rand() < 0.08 ? null : Math.max(1, i + 1 + Math.round((rand() - 0.5) * 12));
      const name = `${SYLLABLES[(ci + i) % SYLLABLES.length]}${config.label.replace(/[^가-힣]/g, "").slice(0, 2)} ${i + 1}호`;
      return { id: `demo-${ci}-${i}`, slug: `demo-${ci}-${i}`, name, rank: i + 1, score: Math.round((120 / (1 + i * 0.35)) * 100) / 100, previous_rank: prev };
    });
    const matrix: MatrixResponse = {
      meta: {} as MatrixResponse["meta"],
      window: { from_week: weeks[4], to_week: week },
      surfaces: [],
      rows: rankings.slice(0, 50).map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        rank: r.rank,
        cells: AI_SERVICES.map((a) => ({ model_id: modelIdFor(a.id), trials: 32, mentions: rand() < 0.55 - r.rank / 150 ? Math.ceil(rand() * 8) : 0 })),
        total: { trials: 192, mentions: 0 },
      })),
    };
    const history: HistoryResponse = {
      meta: {} as HistoryResponse["meta"],
      weeks: weeks.map((w) => ({ week_start: w, methodology_version: "demo" })),
      entities: [],
      points: rankings.slice(0, 30).flatMap((r) =>
        weeks.map((w, wi) => ({ week_start: w, entity_id: r.id, rank: Math.max(1, r.rank + Math.round((rand() - 0.5) * (8 - wi))), score: r.score })),
      ),
    };
    return buildCategory({
      config,
      rankings,
      total: n,
      matrix,
      citations: {
        meta: {} as never,
        week_start: week,
        types: [{ type: "portal", by_model: [{ model_id: "x", responses: 12, questions: 8, answers: 8 }] }],
        domains: [{ domain: "blog.example.com", type: "portal", responses: 12, questions: 8, models: 3 }],
      },
      history,
    });
  });
  return {
    source: "demo",
    week,
    weekLabel: weekLabel(week),
    previousWeek: weeks[6],
    historyWeeks: weeks,
    matrixWindow: { from: weeks[4], to: week },
    methodology: "demo",
    syncedAt: new Date(week + "T12:00:00Z").toISOString(),
    categories,
    vaults: buildVaults(categories, {}),
  };
}

function modelIdFor(aiId: string): string {
  return (
    {
      chatgpt: "openai/demo",
      "naver-briefing": "serpapi/naver-ai-overview",
      gemini: "google/gemini-demo",
      claude: "anthropic/demo",
      "google-overview": "serpapi/google-ai-overview",
      "naver-tab": "serpapi/naver-ai-mode",
    } as Record<string, string>
  )[aiId];
}
