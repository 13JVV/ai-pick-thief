// GenRank API 응답 구조 확인용 스크립트.
// 키는 .env.local 에서만 읽고, 어떤 출력·파일에도 남기지 않는다.
// 사용: node tools/genrank-probe.mjs <경로> [저장파일이름]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

function loadKey() {
  if (process.env.GENRANK_API_KEY) return process.env.GENRANK_API_KEY;
  const txt = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  const line = txt.split("\n").find((l) => l.startsWith("GENRANK_API_KEY="));
  return line ? line.slice("GENRANK_API_KEY=".length).trim() : "";
}

const key = loadKey();
if (!key) {
  console.error("GENRANK_API_KEY 가 비어 있음");
  process.exit(1);
}

const path = process.argv[2] ?? "/categories?language=ko";
const save = process.argv[3];
const url = `https://www.genrank.com/api/v2${path}`;
const res = await fetch(url, { headers: { Authorization: `Bearer ${key}` } });
const headers = {};
for (const [k, v] of res.headers) {
  if (/^(x-ratelimit|x-quota|x-genrank|etag|cache-control|content-type)/i.test(k)) headers[k] = v;
}
const body = await res.text();
console.log(JSON.stringify({ status: res.status, path, headers }, null, 2));
if (save) {
  mkdirSync(new URL("../docs/api-samples/", import.meta.url), { recursive: true });
  let out = body;
  try {
    out = JSON.stringify(JSON.parse(body), null, 2);
  } catch {}
  if (out.includes(key)) throw new Error("응답에 키가 섞여 있어 저장하지 않음");
  writeFileSync(new URL(`../docs/api-samples/${save}`, import.meta.url), out + "\n");
  console.log(`saved docs/api-samples/${save} (${out.length} bytes)`);
} else {
  console.log(body.slice(0, 3000));
}
