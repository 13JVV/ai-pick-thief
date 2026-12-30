// 몰래 떠보기 만들기: POST { who, gift, art?, cash?, kind? } → { id, until }
import { ensureGuest, handle, readJson } from "@/lib/server/http";
import { createKeep } from "@/lib/server/keep";

export async function POST(req: Request) {
  return handle(async () => {
    const body = await readJson<Record<string, unknown>>(req);
    return createKeep(await ensureGuest(), body);
  });
}
