// PostgREST(Supabase Data API)에서 이 게임이 쓰는 동작만 흉내 낸 시험용 서버. 새 비밀 키 형식, 정수 컬럼, 중복 키 규칙을 지킨다.
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

export const KEY = "sb_secret_test_only_not_a_real_key";
type Row = Record<string, unknown>;
const tables: Record<string, Row[]> = { players: [], raids: [], genrank_snapshot: [], app_meta: [] };
const PK: Record<string, string> = { players: "id", raids: "id", genrank_snapshot: "week", app_meta: "key" };
const INTS = ["version", "net_worth", "weekly_raid_wins", "collection_count"];
/** 스냅숏 본문을 읽은 횟수(전송량 확인용) */
export const stats = { snapshotBodyReads: 0 };

export async function startFakeSupabase(port = 0) {
  const server = createServer(async (req, res) => {
    let raw = "";
    for await (const c of req) raw += c;
    const send = (status: number, body?: unknown) => res.writeHead(status).end(body === undefined ? "" : JSON.stringify(body));
    // 새 비밀 키는 JWT 가 아니라 Bearer 로 보내면 안 된다
    if (req.headers.apikey !== KEY || req.headers.authorization) return send(401, { message: "Invalid JWT" });
    const url = new URL(req.url!, "http://x");
    const name = url.pathname.replace("/rest/v1/", "");
    const rows = tables[name];
    if (!rows) return send(404, { code: "PGRST205" });
    const filters = [...url.searchParams].filter(([k]) => !["select", "order", "limit"].includes(k));
    const match = (r: Row) =>
      filters.every(([k, v]) => {
        // a->>b 는 글자, a->b 는 숫자 그대로 견준다
        const [col, field] = k.split(/->>?/);
        const num = k.includes("->") && !k.includes("->>");
        const val = field ? (r[col] as Row | null)?.[field] : r[col];
        const [op, ...rest] = v.split(".");
        const want = rest.join(".");
        return op === "eq" ? String(val) === want : op === "lt" ? (num ? typeof val === "number" && val < Number(want) : String(val) < want) : op === "like" ? String(val).startsWith(want.replace("*", "")) : false;
      });
    const body = raw ? (JSON.parse(raw) as Row) : {};
    if (INTS.some((c) => c in body && !Number.isInteger(body[c]))) return send(400, { code: "22P02" });
    const select = url.searchParams.get("select")?.split(",");
    const project = (r: Row) => (select ? Object.fromEntries(select.map((c) => [c, r[c]])) : r);

    if (req.method === "GET") {
      if (name === "genrank_snapshot" && select?.includes("data")) stats.snapshotBodyReads++;
      return send(200, rows.filter(match).map(project));
    }
    if (req.method === "POST") {
      const i = rows.findIndex((r) => r[PK[name]] === body[PK[name]]);
      const prefer = String(req.headers.prefer);
      if (i >= 0 && prefer.includes("ignore-duplicates")) return send(200, []);
      if (i >= 0 && !prefer.includes("merge-duplicates")) return send(409, { code: "23505", message: "players_pkey" });
      if (name === "players" && rows.some((r) => r.nickname === body.nickname && r.id !== body.id)) return send(409, { code: "23505", message: "players_nickname_key" });
      if (i >= 0) rows[i] = { ...rows[i], ...body };
      else rows.push(body);
      return prefer.includes("return=representation") ? send(201, [project(body)]) : send(201);
    }
    const hit = rows.filter(match);
    if (req.method === "DELETE") {
      tables[name] = rows.filter((r) => !hit.includes(r));
      return send(204);
    }
    hit.forEach((r) => Object.assign(r, body));
    return send(200, hit.map(project));
  });
  await new Promise<void>((r) => server.listen(port, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, tables, close: () => server.close() };
}
