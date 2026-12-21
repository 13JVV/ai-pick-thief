import { NextResponse } from "next/server";
import { loadSnapshot } from "@/lib/server/snapshot-service";
import { fail, requirePlayer } from "@/lib/server/http";
import { toClientSnapshot } from "@/lib/genrank/client-snapshot";

export const dynamic = "force-dynamic";

// 게임 화면용 데이터. 지수 재배포를 막기 위해 세션이 있는 플레이어에게만, 게임에 필요한 필드만 준다.
export async function GET(req: Request) {
  try {
    await requirePlayer();
    const { snap } = await loadSnapshot();
    if (!snap) return NextResponse.json({ error: "이번 주 AI 추천 데이터를 아직 받지 못했어요", code: "no_data" }, { status: 503 });
    const etag = `"${snap.week}-${snap.syncedAt}"`;
    if (req.headers.get("if-none-match") === etag) return new NextResponse(null, { status: 304, headers: { ETag: etag } });
    return NextResponse.json(toClientSnapshot(snap), { headers: { ETag: etag, "Cache-Control": "private, max-age=300" } });
  } catch (e) {
    return fail(e);
  }
}
