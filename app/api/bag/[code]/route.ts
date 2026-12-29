// 보따리 주소 풀기: 고른 물건, 횟수, 이번 주에 사라졌는지
import { NextResponse } from "next/server";
import { resolveBag } from "@/lib/bag";
import { loadAnswers } from "@/lib/server/snapshot-service";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  try {
    const { now, prev } = await loadAnswers();
    if (!now) return NextResponse.json({ error: "이번 주 AI 답을 아직 받지 못했어요" }, { status: 503 });
    const bag = resolveBag(code, now, prev);
    if (!bag) return NextResponse.json({ error: "이 보따리를 찾을 수 없어요" }, { status: 404 });
    return NextResponse.json(bag, { headers: { "Cache-Control": "public, max-age=60, s-maxage=600" } });
  } catch {
    return NextResponse.json({ error: "보따리를 여는 데 실패했어요. 잠시 뒤 다시 시도해 주세요" }, { status: 503 });
  }
}
