// 로컬에서 GenRank 동기화 실행: npm run sync  (강제로 다시 받기: npm run sync -- --force)
// 키는 .env.local 의 GENRANK_API_KEY 에서만 읽고 출력하지 않는다.
import { runSync } from "../lib/server/snapshot-service.ts";

const force = process.argv.includes("--force");
const started = Date.now();
const res = await runSync({ force, log: (s) => console.log(s) });
console.log(
  JSON.stringify(
    {
      status: res.status,
      week: res.week,
      calls: res.calls,
      categories: res.snapshot?.categories.map((c) => `${c.label}(${c.brands.length})`),
      vaults: res.snapshot?.vaults.map((v) => `${v.label}:${v.brandKeys.length}`),
      errors: res.errors,
      seconds: Math.round((Date.now() - started) / 1000),
    },
    null,
    2,
  ),
);
