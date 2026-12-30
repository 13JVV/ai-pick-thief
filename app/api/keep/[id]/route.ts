// 떠보기 보기(GET)와 내준 순서 보내기(POST { order }). 결과는 보낸 사람에게만 준다.
import { guestId, handle, readJson } from "@/lib/server/http";
import { answerKeep, readKeep } from "@/lib/server/keep";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  return handle(async () => readKeep((await params).id, await guestId()));
}

export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { order } = await readJson<{ order?: unknown }>(req);
    return answerKeep((await params).id, await guestId(), order);
  });
}
