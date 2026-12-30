// 파티 열기: POST { title, date? } → { id }
import { createParty } from "@/lib/server/party";
import { handle, readJson } from "@/lib/server/http";

export async function POST(req: Request) {
  return handle(async () => createParty(await readJson(req)));
}
