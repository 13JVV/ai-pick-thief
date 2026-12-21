// GenRank API v2 서버 전용 클라이언트.
// - 키는 process.env.GENRANK_API_KEY 에서만 읽는다(브라우저 번들에 들어가면 안 됨).
// - ETag/If-None-Match 로 바뀌지 않은 응답은 다시 받지 않는다.
// - X-RateLimit-* 를 보고 분당 한도 안에서 속도를 맞춘다.
// - 일요일(KST)에는 호출하지 않는다(공모전 키 한도 안내).

const BASE = "https://www.genrank.com/api/v2";

export class GenRankError extends Error {
  readonly status: number;
  readonly path: string;
  constructor(message: string, status: number, path: string) {
    super(message);
    this.status = status;
    this.path = path;
  }
}

export interface CallInfo {
  path: string;
  status: number;
  fromCache: boolean;
  stale: boolean;
  quotaRemaining: number | null;
}

interface CacheEntry {
  etag: string;
  body: unknown;
}

export interface GenRankClientOptions {
  apiKey?: string;
  fetchImpl?: typeof fetch;
  /** ETag 캐시(동기화 사이에 유지하고 싶으면 바깥에서 넘긴다) */
  cache?: Map<string, CacheEntry>;
  now?: () => Date;
  sleep?: (ms: number) => Promise<void>;
  allowSunday?: boolean;
  log?: (info: CallInfo) => void;
}

export function isSundayKst(d: Date): boolean {
  const kst = new Date(d.getTime() + 9 * 3600 * 1000);
  return kst.getUTCDay() === 0;
}

export class GenRankClient {
  private apiKey: string;
  private fetchImpl: typeof fetch;
  private cache: Map<string, CacheEntry>;
  private now: () => Date;
  private sleep: (ms: number) => Promise<void>;
  private allowSunday: boolean;
  private log?: (info: CallInfo) => void;
  private remaining = Infinity;
  private resetAt = 0;
  calls = 0;
  staleSeen = false;

  constructor(opts: GenRankClientOptions = {}) {
    const key = opts.apiKey ?? process.env.GENRANK_API_KEY ?? "";
    if (!key) throw new GenRankError("GENRANK_API_KEY 가 설정되지 않았습니다", 0, "");
    this.apiKey = key;
    this.fetchImpl = opts.fetchImpl ?? fetch;
    this.cache = opts.cache ?? new Map();
    this.now = opts.now ?? (() => new Date());
    this.sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.allowSunday = opts.allowSunday ?? false;
    this.log = opts.log;
  }

  async get<T>(path: string): Promise<T> {
    if (!this.allowSunday && isSundayKst(this.now())) {
      throw new GenRankError("일요일에는 GenRank API를 호출하지 않습니다(한도 보호)", 0, path);
    }
    for (let attempt = 0; attempt < 4; attempt++) {
      await this.waitForBudget();
      const cached = this.cache.get(path);
      const headers: Record<string, string> = { Authorization: `Bearer ${this.apiKey}`, Accept: "application/json" };
      if (cached) headers["If-None-Match"] = cached.etag;
      const res = await this.fetchImpl(BASE + path, { headers, cache: "no-store" });
      this.calls++;
      this.readLimits(res.headers);
      const stale = res.headers.get("x-genrank-stale");
      if (stale && stale !== "0" && stale !== "false") this.staleSeen = true;
      const quota = num(res.headers.get("x-quota-remaining"));

      if (res.status === 304 && cached) {
        this.log?.({ path, status: 304, fromCache: true, stale: !!stale, quotaRemaining: quota });
        return cached.body as T;
      }
      if (res.status === 429 || res.status >= 500) {
        this.log?.({ path, status: res.status, fromCache: false, stale: !!stale, quotaRemaining: quota });
        const retryAfter = num(res.headers.get("retry-after"));
        await this.sleep(retryAfter ? retryAfter * 1000 : 2000 * (attempt + 1));
        continue;
      }
      if (!res.ok) {
        throw new GenRankError(`GenRank API 오류 ${res.status}`, res.status, path);
      }
      const body = (await res.json()) as T;
      const etag = res.headers.get("etag");
      if (etag) this.cache.set(path, { etag, body });
      this.log?.({ path, status: res.status, fromCache: false, stale: !!stale, quotaRemaining: quota });
      return body;
    }
    throw new GenRankError("GenRank API 재시도 한도 초과", 429, path);
  }

  private readLimits(h: Headers) {
    const rem = num(h.get("x-ratelimit-remaining"));
    const reset = num(h.get("x-ratelimit-reset"));
    if (rem !== null) this.remaining = rem;
    if (reset !== null) this.resetAt = reset < 1e12 ? reset * 1000 : reset;
  }

  private async waitForBudget() {
    // 분당 한도에 여유 2회를 남겨 둔다.
    if (this.remaining > 2) return;
    const wait = Math.max(1000, this.resetAt - this.now().getTime() + 500);
    await this.sleep(Math.min(wait, 65_000));
    this.remaining = Infinity;
  }
}

function num(v: string | null): number | null {
  if (v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
