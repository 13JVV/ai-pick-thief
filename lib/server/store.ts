// 저장소. SUPABASE_URL·SUPABASE_SERVICE_ROLE_KEY 가 있으면 Supabase(Postgres), 없으면 로컬 파일(.data/db.json).
// 화면(브라우저)은 이 모듈을 직접 쓰지 않는다. 모든 접근은 서버 API 를 거친다(서버 권위).
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { AnswerSnap } from "../genrank/answers.ts";
import type { Snapshot } from "../genrank/snapshot.ts";
import type { Player } from "../economy/types.ts";
import type { Keep, Live, Tally } from "../keep.ts";
import type { RaidLayout, RaidTargetUnit } from "../economy/raid.ts";

export interface PlayerSummary {
  id: string;
  nickname: string;
  netWorth: number;
  weeklyRaidWins: number;
  collectionCount: number;
  week: string;
  shieldUntil: number;
  /** 하루 털림 상한 확인용 */
  lossDay?: string;
  lossCount?: number;
  rebirths: number;
  topUnits: { name: string; category: string; brandKey: string; cosmetic: string }[];
}

export interface RaidRecord {
  id: string;
  attacker: string;
  targetType: "ai" | "player" | "self";
  targetId: string;
  targetNickname: string;
  revenge: boolean;
  startedAt: number;
  layout: RaidLayout;
  units: RaidTargetUnit[];
  status: "active" | "won" | "lost";
  endedAt?: number;
  stolenUnitId?: string;
}

export interface SyncMeta {
  lastAttemptAt?: string;
  lastSuccessAt?: string;
  lastError?: string | null;
  latestRunWeek?: string | null;
  calls?: number;
  stale?: boolean;
}

export interface AnswerPair {
  now: AnswerSnap | null;
  prev: AnswerSnap | null;
}

export interface Store {
  kind: "file" | "supabase";
  getSnapshot(): Promise<Snapshot | null>;
  /** 스냅숏이 바뀌었는지만 가볍게 확인하는 값(본문은 60만 바이트가 넘어 매번 읽지 않는다) */
  getSnapshotVersion(): Promise<string | null>;
  saveSnapshot(s: Snapshot): Promise<void>;
  /** AI 답변 집계(이번 주와 지난주). 지난주 것은 "자리를 뺏긴 물건"을 보여 줄 때 쓴다 */
  getAnswers(): Promise<AnswerPair>;
  saveAnswers(a: AnswerPair): Promise<void>;
  getSyncMeta(): Promise<SyncMeta>;
  setSyncMeta(m: SyncMeta): Promise<void>;
  getPlayer(id: string): Promise<Player | null>;
  getPlayerByNickname(nickname: string): Promise<Player | null>;
  /** version 이 같을 때만 저장(동시 수정 방지). 저장되면 true */
  savePlayer(p: Player, summary: PlayerSummary, expectedVersion: number | null): Promise<boolean>;
  listSummaries(): Promise<PlayerSummary[]>;
  getRaid(id: string): Promise<RaidRecord | null>;
  saveRaid(r: RaidRecord): Promise<void>;
  /** 진행 중인 털이를 끝낸다. 같은 털이의 종료 요청이 동시에 와도 한 번만 true(보상 중복 방지) */
  finishRaid(r: RaidRecord): Promise<boolean>;
  /** 이 시각 전에 시작한 털이 기록을 지운다 */
  pruneRaids(before: number): Promise<void>;
  getKeep(id: string): Promise<Keep | null>;
  /** v 가 읽었을 때와 같을 때만 저장한다(두 사람이 동시에 답해도 먼저 온 것만 남는다). 새 것은 expected 가 null */
  saveKeep(k: Keep, expected: number | null): Promise<boolean>;
  /** 고르는 중인 자리. 순서를 다투지 않고 마지막에 쓴 것이 남는다 */
  getLive(id: string): Promise<Live | null>;
  saveLive(l: Live): Promise<void>;
  /** 무엇을 지켰는지 이름 없이 센 것 */
  getTally(id: string): Promise<Tally | null>;
  saveTally(t: Tally, expected: number | null): Promise<boolean>;
  /** 보관 기간이 지난 떠보기와 집계를 지운다 */
  pruneRooms(now: number): Promise<void>;
}

// ───────────── 로컬 파일 저장소 (개발·테스트용) ─────────────

interface FileDb {
  snapshot: Snapshot | null;
  answers?: AnswerPair;
  syncMeta: SyncMeta;
  players: Record<string, Player>;
  summaries: Record<string, PlayerSummary>;
  raids: Record<string, RaidRecord>;
  keeps?: Record<string, Keep>;
  tallies?: Record<string, Tally>;
  lives?: Record<string, Live>;
}

class FileStore implements Store {
  kind = "file" as const;
  private db: FileDb | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private dir: string;
  constructor(dir: string) {
    this.dir = dir;
  }

  private get file() {
    return join(this.dir, "db.json");
  }

  /** 마지막으로 읽거나 쓴 파일 시각. 다른 프로세스(npm run sync 등)가 바꾸면 다시 읽는다 */
  private mtime = -1;
  /** 내 쓰기가 진행 중이면 다시 읽지 않는다(아직 안 쓴 메모리 변경을 잃지 않게) */
  private pending = 0;

  private async mtimeOf(): Promise<number> {
    try {
      return (await stat(this.file)).mtimeMs;
    } catch {
      return 0;
    }
  }

  private async load(): Promise<FileDb> {
    const m = await this.mtimeOf();
    if (this.db && (m === this.mtime || this.pending > 0)) return this.db;
    try {
      this.db = JSON.parse(await readFile(this.file, "utf8")) as FileDb;
    } catch {
      this.db ??= { snapshot: null, syncMeta: {}, players: {}, summaries: {}, raids: {} };
    }
    this.mtime = m;
    return this.db;
  }

  private persist() {
    this.pending++;
    const run = async () => {
      try {
        await this.write();
      } finally {
        this.pending--;
      }
    };
    this.queue = this.queue.then(run, run);
    return this.queue;
  }

  private async write() {
    await mkdir(this.dir, { recursive: true });
    const tmp = this.file + ".tmp";
    await writeFile(tmp, JSON.stringify(this.db));
    await rename(tmp, this.file);
    this.mtime = await this.mtimeOf();
  }

  async getSnapshot() {
    return (await this.load()).snapshot;
  }
  async getSnapshotVersion() {
    const s = (await this.load()).snapshot;
    return s ? `${s.week}|${s.syncedAt}` : null;
  }
  async saveSnapshot(s: Snapshot) {
    (await this.load()).snapshot = s;
    await this.persist();
  }
  async getAnswers() {
    return (await this.load()).answers ?? { now: null, prev: null };
  }
  async saveAnswers(a: AnswerPair) {
    (await this.load()).answers = a;
    await this.persist();
  }
  async getSyncMeta() {
    return (await this.load()).syncMeta;
  }
  async setSyncMeta(m: SyncMeta) {
    (await this.load()).syncMeta = m;
    await this.persist();
  }
  async getPlayer(id: string) {
    const p = (await this.load()).players[id];
    return p ? structuredClone(p) : null;
  }
  async getPlayerByNickname(nickname: string) {
    const db = await this.load();
    const p = Object.values(db.players).find((x) => x.nickname === nickname);
    return p ? structuredClone(p) : null;
  }
  async savePlayer(p: Player, summary: PlayerSummary, expectedVersion: number | null) {
    const db = await this.load();
    const cur = db.players[p.id];
    if (expectedVersion === null ? !!cur : cur?.version !== expectedVersion) return false;
    if (Object.values(db.players).some((x) => x.id !== p.id && x.nickname === p.nickname)) throw new Error("nickname_taken");
    db.players[p.id] = structuredClone({ ...p, version: (expectedVersion ?? -1) + 1 });
    db.summaries[p.id] = summary;
    await this.persist();
    return true;
  }
  async listSummaries() {
    return Object.values((await this.load()).summaries);
  }
  async getRaid(id: string) {
    const r = (await this.load()).raids[id];
    return r ? structuredClone(r) : null;
  }
  async saveRaid(r: RaidRecord) {
    const db = await this.load();
    db.raids[r.id] = structuredClone(r);
    await this.pruneRaids(Date.now() - 24 * 3600_000);
  }
  async finishRaid(r: RaidRecord) {
    const db = await this.load();
    if (db.raids[r.id]?.status !== "active") return false;
    db.raids[r.id] = structuredClone(r);
    await this.persist();
    return true;
  }
  async pruneRaids(before: number) {
    const db = await this.load();
    for (const [k, v] of Object.entries(db.raids)) if (v.startedAt < before) delete db.raids[k];
    await this.persist();
  }
  async getKeep(id: string) {
    const k = (await this.load()).keeps?.[id];
    return k ? structuredClone(k) : null;
  }
  async saveKeep(k: Keep, expected: number | null) {
    return this.saveRoom((await this.load()).keeps ??= {}, k, expected);
  }
  async getTally(id: string) {
    const t = (await this.load()).tallies?.[id];
    return t ? structuredClone(t) : null;
  }
  async saveTally(t: Tally, expected: number | null) {
    return this.saveRoom((await this.load()).tallies ??= {}, t, expected);
  }
  async getLive(id: string) {
    const l = (await this.load()).lives?.[id];
    return l ? structuredClone(l) : null;
  }
  async saveLive(l: Live) {
    ((await this.load()).lives ??= {})[l.id] = structuredClone(l);
    await this.persist();
  }
  private async saveRoom<T extends { id: string; v: number }>(rooms: Record<string, T>, x: T, expected: number | null) {
    const cur = rooms[x.id];
    if (expected === null ? !!cur : cur?.v !== expected) return false;
    rooms[x.id] = structuredClone({ ...x, v: (expected ?? -1) + 1 });
    await this.persist();
    return true;
  }
  async pruneRooms(now: number) {
    const db = await this.load();
    for (const rooms of [db.keeps ?? {}, db.tallies ?? {}, db.lives ?? {}]) for (const [k, x] of Object.entries(rooms)) if (x.until < now) delete rooms[k];
    await this.persist();
  }
}

// ───────────── Supabase 저장소 (배포용) ─────────────

class SupabaseStore implements Store {
  kind = "supabase" as const;
  private url: string;
  private key: string;
  constructor(url: string, key: string) {
    this.url = url;
    this.key = key;
  }

  private async req<T>(path: string, init: RequestInit & { prefer?: string } = {}): Promise<T> {
    const res = await fetch(`${this.url}/rest/v1/${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        apikey: this.key,
        // 예전 service_role 키(JWT)만 Bearer 로도 보낸다. 새 sb_secret_ 키는 JWT 가 아니라 apikey 헤더로만 보낸다
        ...(this.key.startsWith("eyJ") ? { Authorization: `Bearer ${this.key}` } : {}),
        "Content-Type": "application/json",
        ...(init.prefer ? { Prefer: init.prefer } : {}),
      },
    });
    if (!res.ok) {
      const text = await res.text();
      if (res.status === 409 && text.includes("nickname")) throw new Error("nickname_taken");
      // 코드만 남긴다(본문에는 저장하려던 값이 섞일 수 있음). 42501 = 권한 없음, 42P01·PGRST205 = 테이블 없음
      const code = /"code"\s*:\s*"([A-Z0-9]+)"/.exec(text)?.[1];
      throw new Error(`DB 오류 ${res.status}${code ? ` (${code})` : ""}`);
    }
    const t = await res.text();
    return (t ? JSON.parse(t) : null) as T;
  }

  async getSnapshot() {
    const rows = await this.req<{ data: Snapshot }[]>("genrank_snapshot?select=data&order=week.desc&limit=1");
    return rows[0]?.data ?? null;
  }
  async getSnapshotVersion() {
    const rows = await this.req<{ week: string; synced_at: string }[]>("genrank_snapshot?select=week,synced_at&order=week.desc&limit=1");
    return rows[0] ? `${rows[0].week}|${rows[0].synced_at}` : null;
  }
  async saveSnapshot(s: Snapshot) {
    await this.req("genrank_snapshot", {
      method: "POST",
      prefer: "resolution=merge-duplicates",
      body: JSON.stringify({ week: s.week, data: s, synced_at: s.syncedAt }),
    });
  }
  async getAnswers() {
    const rows = await this.req<{ value: AnswerPair }[]>("app_meta?select=value&key=eq.answers");
    return rows[0]?.value ?? { now: null, prev: null };
  }
  async saveAnswers(a: AnswerPair) {
    await this.req("app_meta", { method: "POST", prefer: "resolution=merge-duplicates", body: JSON.stringify({ key: "answers", value: a }) });
  }
  async getSyncMeta() {
    const rows = await this.req<{ value: SyncMeta }[]>("app_meta?select=value&key=eq.sync");
    return rows[0]?.value ?? {};
  }
  async setSyncMeta(m: SyncMeta) {
    await this.req("app_meta", { method: "POST", prefer: "resolution=merge-duplicates", body: JSON.stringify({ key: "sync", value: m }) });
  }
  async getPlayer(id: string) {
    const rows = await this.req<{ data: Player; version: number }[]>(`players?select=data,version&id=eq.${encodeURIComponent(id)}`);
    return rows[0] ? { ...rows[0].data, version: rows[0].version } : null;
  }
  async getPlayerByNickname(nickname: string) {
    const rows = await this.req<{ data: Player; version: number }[]>(`players?select=data,version&nickname=eq.${encodeURIComponent(nickname)}`);
    return rows[0] ? { ...rows[0].data, version: rows[0].version } : null;
  }
  async savePlayer(p: Player, s: PlayerSummary, expectedVersion: number | null) {
    const version = (expectedVersion ?? -1) + 1;
    const row = {
      id: p.id,
      nickname: p.nickname,
      data: { ...p, version },
      version,
      summary: s,
      net_worth: s.netWorth,
      weekly_raid_wins: s.weeklyRaidWins,
      collection_count: s.collectionCount,
      week: s.week,
      updated_at: new Date().toISOString(),
    };
    if (expectedVersion === null) {
      await this.req("players", { method: "POST", body: JSON.stringify(row) });
      return true;
    }
    const rows = await this.req<unknown[]>(`players?id=eq.${encodeURIComponent(p.id)}&version=eq.${expectedVersion}&select=id`, {
      method: "PATCH",
      prefer: "return=representation",
      body: JSON.stringify(row),
    });
    return rows.length > 0;
  }
  async listSummaries() {
    const rows = await this.req<{ summary: PlayerSummary }[]>("players?select=summary&order=net_worth.desc&limit=500");
    return rows.map((r) => r.summary);
  }
  async getRaid(id: string) {
    const rows = await this.req<{ data: RaidRecord }[]>(`raids?select=data&id=eq.${encodeURIComponent(id)}`);
    return rows[0]?.data ?? null;
  }
  async saveRaid(r: RaidRecord) {
    await this.req("raids", {
      method: "POST",
      prefer: "resolution=merge-duplicates",
      body: JSON.stringify({ id: r.id, attacker: r.attacker, data: r, started_at: new Date(r.startedAt).toISOString() }),
    });
  }
  async finishRaid(r: RaidRecord) {
    const rows = await this.req<unknown[]>(`raids?id=eq.${encodeURIComponent(r.id)}&data->>status=eq.active&select=id`, {
      method: "PATCH",
      prefer: "return=representation",
      body: JSON.stringify({ data: r }),
    });
    return rows.length > 0;
  }
  async pruneRaids(before: number) {
    await this.req(`raids?started_at=lt.${encodeURIComponent(new Date(before).toISOString())}`, { method: "DELETE" });
  }
  // 떠보기와 집계는 app_meta 에 keep:번호, tally:번호, live:번호 로 둔다(작고, 번호로만 찾고, 기한이 지나면 지운다)
  getKeep = (id: string) => this.getRoom<Keep>("keep", id);
  saveKeep = (k: Keep, expected: number | null) => this.saveRoom("keep", k, expected);
  getTally = (id: string) => this.getRoom<Tally>("tally", id);
  saveTally = (t: Tally, expected: number | null) => this.saveRoom("tally", t, expected);
  getLive = (id: string) => this.getRoom<Live>("live", id);
  async saveLive(l: Live) {
    await this.req("app_meta", { method: "POST", prefer: "resolution=merge-duplicates", body: JSON.stringify({ key: `live:${l.id}`, value: l }) });
  }
  private async getRoom<T>(kind: "keep" | "tally" | "live", id: string) {
    const rows = await this.req<{ value: T }[]>(`app_meta?select=value&key=eq.${encodeURIComponent(`${kind}:${id}`)}`);
    return rows[0]?.value ?? null;
  }
  private async saveRoom(kind: "keep" | "tally", x: { id: string; v: number }, expected: number | null) {
    const row = { key: `${kind}:${x.id}`, value: { ...x, v: (expected ?? -1) + 1 } };
    if (expected === null) {
      const rows = await this.req<unknown[]>("app_meta?select=key", { method: "POST", prefer: "resolution=ignore-duplicates,return=representation", body: JSON.stringify(row) });
      return rows.length > 0;
    }
    const rows = await this.req<unknown[]>(`app_meta?key=eq.${encodeURIComponent(row.key)}&value->>v=eq.${expected}&select=key`, {
      method: "PATCH",
      prefer: "return=representation",
      body: JSON.stringify({ value: row.value }),
    });
    return rows.length > 0;
  }
  async pruneRooms(now: number) {
    for (const kind of ["keep", "tally", "live"]) await this.req(`app_meta?key=like.${kind}:*&value->until=lt.${now}`, { method: "DELETE" });
  }
}

/**
 * 저장소는 프로세스에 하나만 둔다. 프로덕션 빌드에선 라우트마다 이 모듈이 따로 묶일 수 있어서
 * 모듈 변수만 쓰면 FileStore 가 라우트별로 서로 다른 메모리 사본을 들고 서로의 기록을 덮어쓴다.
 */
const g = globalThis as unknown as { __aptStore?: Store };
export function getStore(): Store {
  if (g.__aptStore) return g.__aptStore;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // Vercel 은 파일을 저장할 수 없다. 설정이 빠졌으면 알 수 없는 쓰기 오류 대신 바로 이유를 알린다
  if (process.env.VERCEL && !(url && key)) throw new Error("배포 환경에는 SUPABASE_URL 과 SUPABASE_SERVICE_ROLE_KEY 가 필요합니다");
  // DATA_DIR 이 절대 경로(테스트 임시 폴더)면 그대로 쓴다
  const dir = resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DATA_DIR ?? ".data");
  g.__aptStore = url && key ? new SupabaseStore(url.replace(/\/$/, ""), key) : new FileStore(dir);
  return g.__aptStore;
}
