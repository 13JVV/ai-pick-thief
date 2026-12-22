// 스냅숏 읽기(메모리 캐시, 60초마다 바뀌었는지만 확인)와 동기화 실행. 게임은 DB에 저장된 주별 스냅숏만 읽는다.
import { GenRankClient } from "../genrank/client.ts";
import { demoSnapshot } from "../genrank/demo.ts";
import { brandIndex, type BrandSnap, type Snapshot } from "../genrank/snapshot.ts";
import { syncGenRank, type SyncResult } from "../genrank/sync.ts";
import { getStore, type SyncMeta } from "./store.ts";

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

export function clearSnapshotCache() {
  cache = null;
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
