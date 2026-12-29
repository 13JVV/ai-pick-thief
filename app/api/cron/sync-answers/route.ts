// Vercel Cron: 월~토 하루 1회(vercel.json). 새 주가 완료됐을 때만 질문별 AI 답을 받아 횟수를 센다.
import { NextResponse } from "next/server";
import { isSundayKst } from "@/lib/genrank/client";
import { runAnswerSync } from "@/lib/server/snapshot-service";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (isSundayKst(new Date())) return NextResponse.json({ status: "skipped", reason: "일요일에는 동기화하지 않음" });
  try {
    const { status, week, calls, errors } = await runAnswerSync();
    return NextResponse.json({ status, week, calls, errors });
  } catch (e) {
    return NextResponse.json({ status: "error", error: (e as Error).message }, { status: 500 });
  }
}
