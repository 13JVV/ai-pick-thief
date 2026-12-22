// 경제 시뮬레이터: 실제 게임 규칙(lib/economy/core)을 그대로 써서 "욕심쟁이 AI 플레이어"를 여러 번 돌린다.
// 사용: npm run sim  (저장된 실제 스냅숏이 있으면 그것, 없으면 데모 스냅숏)
//       npm run sim -- --runs 300 --minutes 60 --no-raid
import { readFileSync, existsSync } from "node:fs";
import { demoSnapshot } from "../../lib/genrank/demo.ts";
import { brandIndex, type Snapshot } from "../../lib/genrank/snapshot.ts";
import { CONVEYOR, ECONOMY, RAID, type Rarity } from "../../lib/economy/constants.ts";
import { buy, collect, conveyorItem, freeSlot, incomeRate, makeUnit, refreshTickets, sell, unitIncome, unitPrice, visibleSlots } from "../../lib/economy/core.ts";
import { mulberry32 } from "../../lib/economy/random.ts";
import type { Player } from "../../lib/economy/types.ts";

const args = process.argv.slice(2);
const opt = (name: string, def: number) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : def;
};
const RUNS = opt("runs", 200);
const MINUTES = opt("minutes", 60);
const RAIDS = !args.includes("--no-raid");
const RAID_SUCCESS = 0.55;

const db = ".data/db.json";
const snap: Snapshot = existsSync(db) ? (JSON.parse(readFileSync(db, "utf8")).snapshot ?? demoSnapshot()) : demoSnapshot();
const idx = brandIndex(snap);

function newPlayer(t: number): Player {
  return {
    id: "sim", nickname: "sim", createdAt: t, coins: ECONOMY.startCoins, lastCollectedAt: t, lastSeenAt: t, rebirths: 0,
    tickets: RAID.maxTickets, ticketsAt: t, revengeTargets: [], shieldUntil: 0, units: [], defenses: [], collection: [],
    completedCategories: [], log: [], week: snap.week, weeklyRaidWins: 0, totalRaidWins: 0, dailyTargets: {}, boughtSlots: [],
    tutorialStep: 0, freeClaimed: false, seenEventWeek: snap.week, weekSetWeek: "", weekSet: [], weekSetDone: false, lossDay: "", lossCount: 0, rushWeek: "", rushFrom: 0, rushUntil: 0, version: 0,
  };
}

type Milestone = Rarity | "million";
const results: Record<Milestone, number[]> = { common: [], rare: [], epic: [], legendary: [], mythic: [], million: [] };

for (let run = 0; run < RUNS; run++) {
  const rand = mulberry32(run * 7919 + 1);
  const start = Date.UTC(2026, 11, 22, 0, 0, 0) + Math.floor(rand() * 7 * 86400) * 1000;
  const p = newPlayer(start);
  const seen = new Set<Milestone>();
  const mark = (m: Milestone, t: number) => {
    if (!seen.has(m)) {
      seen.add(m);
      results[m].push((t - start) / 60000);
    }
  };
  for (let t = start; t < start + MINUTES * 60000; t += CONVEYOR.intervalMs) {
    collect(p, idx, snap, t);
    refreshTickets(p, t);
    // 지금 벨트 위에서 "수입/가격"이 가장 좋은 걸 산다
    const items = visibleSlots(t)
      .filter((s) => !p.boughtSlots.includes(s))
      .map((s) => conveyorItem(snap, s)!)
      .filter((it) => it && (it.price <= p.coins || !p.freeClaimed));
    items.sort((a, b) => idx.get(b.brandKey)!.income - idx.get(a.brandKey)!.income);
    const best = items[0];
    if (best) {
      if (freeSlot(p) === null) {
        const worst = [...p.units].sort((a, b) => unitIncome(a, p, idx) - unitIncome(b, p, idx))[0];
        if (worst && idx.get(best.brandKey)!.income > unitIncome(worst, p, idx) * 1.5) sell(p, idx, worst.id);
      }
      if (freeSlot(p) !== null) {
        try {
          const u = buy(p, snap, idx, best.slot, t);
          mark(idx.get(u.brandKey)!.rarity, t);
        } catch {}
      }
    }
    // 털이: 티켓이 있으면 AI 창고에서 신화가 아닌 브랜드를 노린다(성공률 가정)
    if (RAIDS && p.tickets > 0 && freeSlot(p) !== null && Math.floor((t - start) / 60000) % 5 === 0 && (t - start) % 60000 === 0) {
      p.tickets -= 1;
      if (p.tickets === RAID.maxTickets - 1) p.ticketsAt = t;
      if (rand() < RAID_SUCCESS) {
        const v = snap.vaults[Math.min(5, Math.floor(rand() * 3))];
        const key = rand() < 0.15 ? v.brandKeys[0] : v.brandKeys[1 + Math.floor(rand() * (v.brandKeys.length - 1))];
        const b = idx.get(key)!;
        p.units.push(makeUnit(b, freeSlot(p)!, "none", "raid", t, snap.week));
        mark(b.rarity, t);
      }
    }
    if (p.coins >= 1_000_000) mark("million", t);
  }
}

const median = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : NaN);
console.log(`스냅숏 ${snap.weekLabel}(${snap.source}) · ${RUNS}회 · ${MINUTES}분 · 털이 ${RAIDS ? `포함(성공률 ${RAID_SUCCESS})` : "없음"}`);
for (const m of ["rare", "epic", "legendary", "mythic", "million"] as Milestone[]) {
  const a = results[m];
  console.log(`${m.padEnd(10)} 도달 ${String(a.length).padStart(4)}/${RUNS}  중앙값 ${median(a).toFixed(1)}분`);
}
void incomeRate;
void unitPrice;
