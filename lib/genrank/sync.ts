// GenRank 주간 동기화: /runs 로 새 주가 완료됐는지 보고, 새 주면 카테고리별 데이터를 받아 스냅숏을 만든다.
// 호출량(주 1회 전체): runs 1 + 카테고리 16 × (rankings + matrix + citations + history) = 65회.
import { AI_SERVICES, GAME_CATEGORIES, aiIdForModel, weekLabel } from "./config.ts";
import { GenRankClient } from "./client.ts";
import { buildCategory, buildVaults } from "./mapping.ts";
import type { CategorySnap, Snapshot } from "./snapshot.ts";
import type { CitationsResponse, HistoryResponse, MatrixResponse, RankingsResponse, RunsResponse } from "./types.ts";

export interface SyncResult {
  status: "updated" | "unchanged" | "skipped";
  week: string | null;
  calls: number;
  snapshot?: Snapshot;
  errors: string[];
  stale: boolean;
}

/** 가장 최근 수집 완료 주 */
export async function latestCompletedWeek(client: GenRankClient): Promise<string | null> {
  const runs = await client.get<RunsResponse>("/runs?language=ko");
  const done = runs.runs.filter((r) => r.status === "completed").sort((a, b) => b.week_start.localeCompare(a.week_start));
  return done[0]?.week_start ?? null;
}

export async function syncGenRank(
  client: GenRankClient,
  opts: { currentWeek?: string | null; force?: boolean } = {},
): Promise<SyncResult> {
  const errors: string[] = [];
  const week = await latestCompletedWeek(client);
  if (!week) return { status: "skipped", week: null, calls: client.calls, errors: ["완료된 주간 수집이 없음"], stale: client.staleSeen };
  if (!opts.force && opts.currentWeek === week) {
    return { status: "unchanged", week, calls: client.calls, errors, stale: client.staleSeen };
  }

  const categories: CategorySnap[] = [];
  const modelNames: Record<string, string> = {};
  let previousWeek: string | null = null;
  let historyWeeks: string[] = [];
  let matrixWindow: Snapshot["matrixWindow"] = null;
  let methodology = "";

  for (const config of GAME_CATEGORIES) {
    const k = encodeURIComponent(config.key);
    try {
      const rankings = await client.get<RankingsResponse>(`/categories/${k}/rankings?language=ko&limit=100`);
      if (rankings.week_start !== week) errors.push(`${config.key}: 순위 주(${rankings.week_start})가 최신 주(${week})와 다름`);
      if (!rankings.rankings.length) {
        errors.push(`${config.key}: 순위가 비어 있어 제외`);
        continue;
      }
      const [matrix, citations, history] = await Promise.all([
        client.get<MatrixResponse>(`/categories/${k}/matrix?language=ko&limit=50`).catch((e) => fail(errors, config.key, "matrix", e)),
        client.get<CitationsResponse>(`/categories/${k}/citations?language=ko`).catch((e) => fail(errors, config.key, "citations", e)),
        client.get<HistoryResponse>(`/categories/${k}/history?language=ko&weeks=8&top=30`).catch((e) => fail(errors, config.key, "history", e)),
      ]);
      previousWeek ??= rankings.previous_week;
      methodology ||= rankings.methodology_version;
      if (history && !historyWeeks.length) historyWeeks = history.weeks.map((w) => w.week_start);
      if (matrix) {
        matrixWindow ??= { from: matrix.window.from_week, to: matrix.window.to_week };
        for (const s of matrix.surfaces) {
          const id = aiIdForModel(s.model_id);
          if (id) modelNames[id] = s.name;
        }
      }
      categories.push(buildCategory({ config, rankings: rankings.rankings, total: rankings.total, matrix, citations, history }));
    } catch (e) {
      errors.push(`${config.key}: ${(e as Error).message}`);
    }
  }

  if (categories.length < 4) {
    return { status: "skipped", week, calls: client.calls, errors: [...errors, "카테고리가 너무 적어 이번 동기화를 버림(지난 데이터로 운영)"], stale: client.staleSeen };
  }

  const snapshot: Snapshot = {
    source: "genrank",
    week,
    weekLabel: weekLabel(week),
    previousWeek,
    historyWeeks,
    matrixWindow,
    methodology,
    syncedAt: new Date().toISOString(),
    categories,
    vaults: buildVaults(categories, modelNames),
  };
  for (const ai of AI_SERVICES) modelNames[ai.id] ??= ai.label;
  return { status: "updated", week, calls: client.calls, snapshot, errors, stale: client.staleSeen };
}

function fail(errors: string[], key: string, what: string, e: unknown): null {
  errors.push(`${key}/${what}: ${(e as Error).message}`);
  return null;
}
