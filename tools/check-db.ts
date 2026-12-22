// Supabase 연결 점검: npm run check:db
// 게임 서버와 같은 저장소 코드로 읽기·쓰기·버전 충돌·털이 종료를 해 보고, 만든 점검용 행은 지운다. 키 값은 출력하지 않는다.
import { getStore, type RaidRecord } from "../lib/server/store.ts";
import type { Player } from "../lib/economy/types.ts";

const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
const store = getStore();
if (store.kind !== "supabase" || !url) {
  console.error("SUPABASE_URL 과 SUPABASE_SERVICE_ROLE_KEY 를 .env.deploy.local 에 넣어 주세요");
  process.exit(1);
}
let failed = 0;
async function step(name: string, fn: () => Promise<boolean>) {
  let detail = "";
  const pass = await fn().catch((e: Error) => ((detail = `: ${e.message}`), false));
  if (!pass) failed++;
  console.log(`${pass ? "통과" : "실패"}  ${name}${detail}`);
}

const id = `check-${Date.now()}`;
// 저장 형식만 확인하므로 게임 규칙에 맞는 플레이어일 필요는 없다
const p = { id, nickname: id, version: 0 } as Player;
const sum = { id, nickname: id, netWorth: 0, weeklyRaidWins: 0, collectionCount: 0, week: "", shieldUntil: 0, rebirths: 0, topUnits: [] };
const raid = { id: `${id}-raid`, attacker: id, status: "active", startedAt: Date.now() } as RaidRecord;
const headers = { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY! };

try {
  await step("플레이어 만들기", () => store.savePlayer(p, sum, null));
  await step("플레이어 읽기", async () => (await store.getPlayer(id))?.version === 0);
  await step("버전이 맞으면 저장", () => store.savePlayer(p, sum, 0));
  await step("버전이 다르면 거절", async () => !(await store.savePlayer(p, sum, 0)));
  await step("털이 저장·종료 한 번만", async () => {
    await store.saveRaid(raid);
    const r = await Promise.all([1, 2, 3].map(() => store.finishRaid({ ...raid, status: "won" })));
    return r.filter(Boolean).length === 1;
  });
  await step("키 없이는 읽을 수 없음", async () => !(await fetch(`${url}/rest/v1/players?select=id&limit=1`)).ok);
  await step("이번 주 스냅숏 있음(없으면 npm run sync:deploy)", async () => !!(await store.getSnapshotVersion()));
} finally {
  // 털이 기록은 플레이어를 지우면 함께 지워진다(on delete cascade)
  await step("점검용 행 지우기", async () => (await fetch(`${url}/rest/v1/players?id=eq.${id}`, { method: "DELETE", headers })).ok);
}
process.exit(failed ? 1 : 0);
