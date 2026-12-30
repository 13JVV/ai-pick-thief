// 파티 보기(GET)와 초인종 누르기(POST { name, gift }). 다른 사람의 선물은 응답에 넣지 않는다.
import { ensureGuest, guestId, handle, readJson } from "@/lib/server/http";
import { readParty, ringParty } from "@/lib/server/party";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  return handle(async () => readParty((await params).id, await guestId()));
}

export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const body = await readJson<{ name?: unknown; gift?: unknown }>(req);
    return ringParty((await params).id, await ensureGuest(), body);
  });
}
