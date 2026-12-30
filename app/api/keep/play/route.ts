// 첫 화면에서 무엇을 지켰는지 세기: POST { order, week } → { rounds, same }
import { ensureGuest, handle, readJson } from "@/lib/server/http";
import { playRound } from "@/lib/server/keep";

export async function POST(req: Request) {
  return handle(async () => {
    const body = await readJson<Record<string, unknown>>(req);
    return playRound(await ensureGuest(), body);
  });
}
