// 주간 동기화가 Vercel 함수 제한(300초) 안에 끝나는지: 분당 20회 한도를 지키는 가짜 API 와 가상 시계로 잰다.
import { expect, it } from "vitest";
import { GenRankClient } from "./client";
import { syncGenRank } from "./sync";

it("응답이 1초씩 걸려도 전체 동기화가 300초 안에 끝나고 한도를 넘지 않는다", async () => {
  const start = Date.UTC(2026, 11, 22, 1, 0, 30);
  let t = start;
  let windowAt = Math.floor(t / 60_000);
  let used = 0;
  let limited = 0;
  const fetchImpl = (async (input: string) => {
    t += 1000;
    const w = Math.floor(t / 60_000);
    if (w !== windowAt) [windowAt, used] = [w, 0];
    const over = ++used > 20;
    if (over) limited++;
    const path = String(input);
    const body = path.includes("/runs")
      ? { runs: [{ status: "completed", week_start: "2026-12-20" }] }
      : path.includes("/rankings")
        ? { week_start: "2026-12-20", previous_week: "2026-12-13", methodology_version: "t", total: 1, rankings: [{ rank: 1, previous_rank: 1, name: "가", slug: "a" }] }
        : {};
    // 부가 데이터는 내용 없이 오류로 돌려도 호출 수와 시간은 같다
    const status = over ? 429 : path.includes("/runs") || path.includes("/rankings") ? 200 : 404;
    return new Response(JSON.stringify(body), {
      status,
      headers: { "x-ratelimit-remaining": String(Math.max(0, 20 - used)), "x-ratelimit-reset": String(((w + 1) * 60_000) / 1000), "retry-after": "60" },
    });
  }) as unknown as typeof fetch;
  const client = new GenRankClient({ apiKey: "test", fetchImpl, now: () => new Date(t), sleep: async (ms) => void (t += ms) });
  await syncGenRank(client);
  console.log(`가상 시간 ${Math.round((t - start) / 1000)}초, 호출 ${client.calls}회, 한도 초과 응답 ${limited}회`);
  expect(client.calls).toBeGreaterThanOrEqual(65);
  expect((t - start) / 1000).toBeLessThan(300);
});
