// 떠보기 보기(GET), 함께 숨기기(POST { join, gift, art? }), 고르는 중 알리기(POST { gone, v }), 내준 순서 보내기(POST { order, v }). 결과는 숨긴 사람에게만 준다.
import { ensureGuest, guestId, handle, readJson } from "@/lib/server/http";
import { answerKeep, followKeep, joinKeep, readKeep } from "@/lib/server/keep";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  return handle(async () => readKeep((await params).id, await guestId()));
}

export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const body = await readJson<Record<string, unknown>>(req);
    const { id } = await params;
    if ("join" in body) return joinKeep(id, await ensureGuest(), body);
    return "gone" in body ? followKeep(id, await guestId(), body) : answerKeep(id, await guestId(), body);
  });
}
