// 저장된 스냅숏을 현재 매핑 규칙으로 다시 계산(API 호출 없음): npm run remap
import { remapSnapshot } from "../lib/genrank/mapping.ts";
import { getStore } from "../lib/server/store.ts";

const store = getStore();
const snap = await store.getSnapshot();
if (!snap) {
  console.error("저장된 스냅숏이 없습니다. 먼저 npm run sync");
  process.exit(1);
}
await store.saveSnapshot(remapSnapshot(snap));
console.log(`${snap.weekLabel} 스냅숏을 다시 계산했습니다`);
