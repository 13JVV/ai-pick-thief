// 스냅숏 읽기(메모리 캐시, 60초마다 바뀌었는지만 확인)와 동기화 실행. 게임은 DB에 저장된 주별 스냅숏만 읽는다.
import { demoAnswers, fetchGifts, syncAnswers, type AnswerSnap } from "../genrank/answers.ts";
import { GenRankClient } from "../genrank/client.ts";
import { demoSnapshot } from "../genrank/demo.ts";
import { brandIndex, type BrandSnap, type Snapshot } from "../genrank/snapshot.ts";
import { latestCompletedWeek, syncGenRank, type SyncResult } from "../genrank/sync.ts";
import { getStore, type AnswerPair, type SyncMeta } from "./store.ts";

let cache: { at: number; version: string | null; snap: Snapshot | null; idx: Map<string, BrandSnap> } | null = null;

export function demoMode() {
  return process.env.GAME_DEMO_DATA === "1";
}

export async function loadSnapshot(): Promise<{ snap: Snapshot | null; idx: Map<string, BrandSnap> }> {
  if (cache && Date.now() - cache.at < 60_000) return cache;
  const version = await getStore().getSnapshotVersion();
  if (cache?.snap && version && cache.version === version) {
    cache.at = Date.now();
    return cache;
  }
  let snap = version ? await getStore().getSnapshot() : null;
  if (!snap && demoMode()) snap = demoSnapshot();
  cache = { at: Date.now(), version, snap, idx: snap ? brandIndex(snap) : new Map() };
  return cache;
}

let answerCache: { at: number; pair: AnswerPair } | null = null;

/** AI 답변 집계. 하루에 한 번도 바뀌지 않으므로 10분 동안 메모리에 둔다 */
export async function loadAnswers(): Promise<AnswerPair> {
  if (answerCache && Date.now() - answerCache.at < 600_000) return answerCache.pair;
  let pair = await getStore().getAnswers();
  if (!pair.now && demoMode()) {
    const { snap } = await loadSnapshot();
    if (snap) pair = { now: demoAnswers(snap), prev: null };
  }
  // 아직 집계가 없으면 짧게만 기억해서 동기화가 끝나면 바로 보이게 한다
  answerCache = { at: pair.now ? Date.now() : Date.now() - 570_000, pair };
  return pair;
}

export function clearSnapshotCache() {
  cache = null;
  answerCache = null;
}

export interface AnswerSyncResult {
  status: "updated" | "unchanged" | "skipped";
  week: string | null;
  calls: number;
  errors: string[];
  answers?: AnswerSnap;
}

/** 답변 집계 동기화. 순위 동기화와 따로 돌려서 서버 제한 시간을 넘지 않게 한다. 실패하면 지난 집계를 그대로 쓴다 */
export async function runAnswerSync(opts: { force?: boolean; log?: (s: string) => void } = {}): Promise<AnswerSyncResult> {
  const store = getStore();
  const client = new GenRankClient({ log: (i) => opts.log?.(`${i.status} ${i.path.slice(0, 80)} 남은 하루 한도 ${i.quotaRemaining ?? "?"}`) });
  const week = await latestCompletedWeek(client);
  const old = await store.getAnswers();
  if (!week) return { status: "skipped", week, calls: client.calls, errors: ["완료된 주간 수집이 없음"] };
  if (!opts.force && old.now?.week === week && !old.now.gifts?.some((g) => g.askedMe)) {
    // 선물 집계를 넣거나 늘리기 전에 받은 주: 선물 질문만 더 받아 채운다(호출 2번)
    const { gifts, errors } = await fetchGifts(client, week);
    if (!gifts.length) return { status: "skipped", week, calls: client.calls, errors };
    const now = { ...old.now, gifts };
    await store.saveAnswers({ ...old, now });
    clearSnapshotCache();
    return { status: "updated", week, calls: client.calls, errors, answers: now };
  }
  if (!opts.force && old.now?.week === week) return { status: "unchanged", week, calls: client.calls, errors: [] };
  const { answers, errors } = await syncAnswers(client, week);
  if (!answers) return { status: "skipped", week, calls: client.calls, errors };
  await store.saveAnswers({ now: answers, prev: old.now && old.now.week < week ? old.now : old.prev });
  clearSnapshotCache();
  return { status: "updated", week, calls: client.calls, errors, answers };
}

export interface DataStatus {
  week: string | null;
  weekLabel: string | null;
  source: "genrank" | "demo" | "none";
  syncedAt: string | null;
  /** 지난주 데이터로 운영 중인지(새 주 수집이 끝났는데 아직 못 받았거나, 8일 넘게 갱신 못 함) */
  stale: boolean;
  lastError: string | null;
  latestRunWeek: string | null;
}

export async function dataStatus(): Promise<DataStatus> {
  const { snap } = await loadSnapshot();
  const meta = await getStore().getSyncMeta();
  const old = snap ? Date.now() - new Date(snap.syncedAt).getTime() > 8 * 86400_000 : false;
  const behind = !!(snap && meta.latestRunWeek && meta.latestRunWeek > snap.week);
  return {
    week: snap?.week ?? null,
    weekLabel: snap?.weekLabel ?? null,
    source: snap?.source ?? "none",
    syncedAt: snap?.syncedAt ?? null,
    stale: snap?.source === "genrank" && (old || behind || !!meta.stale),
    lastError: meta.lastError ?? null,
    latestRunWeek: meta.latestRunWeek ?? null,
  };
}

/** 동기화 실행 후 결과 저장. 실패해도 지난 스냅숏은 그대로 두고 오류만 기록한다. */
export async function runSync(opts: { force?: boolean; log?: (s: string) => void } = {}): Promise<SyncResult> {
  const store = getStore();
  const current = await store.getSnapshot();
  const meta: SyncMeta = { ...(await store.getSyncMeta()), lastAttemptAt: new Date().toISOString() };
  try {
    const client = new GenRankClient({
      log: (i) => opts.log?.(`${i.status}${i.fromCache ? "(캐시)" : ""} ${i.path} 남은 하루 한도 ${i.quotaRemaining ?? "?"}`),
    });
    const res = await syncGenRank(client, { currentWeek: current?.source === "genrank" ? current.week : null, force: opts.force });
    meta.latestRunWeek = res.week;
    meta.calls = res.calls;
    meta.stale = res.stale;
    if (res.status === "updated" && res.snapshot) {
      await store.saveSnapshot(res.snapshot);
      meta.lastSuccessAt = new Date().toISOString();
      meta.lastError = res.errors.length ? res.errors.join(" / ").slice(0, 500) : null;
    } else if (res.status === "unchanged") {
      meta.lastSuccessAt = new Date().toISOString();
      meta.lastError = null;
    } else {
      meta.lastError = res.errors.join(" / ").slice(0, 500);
    }
    await store.setSyncMeta(meta);
    clearSnapshotCache();
    return res;
  } catch (e) {
    meta.lastError = (e as Error).message;
    await store.setSyncMeta(meta);
    throw e;
  }
}
