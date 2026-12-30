// Vercel Cron: 월~토 하루 1회(vercel.json). /runs 로 새 주가 완료됐을 때만 전체 동기화한다.
import { NextResponse } from "next/server";
import { isSundayKst } from "@/lib/genrank/client";
import { getStore } from "@/lib/server/store";
import { runSync } from "@/lib/server/snapshot-service";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (isSundayKst(new Date())) return NextResponse.json({ status: "skipped", reason: "일요일에는 동기화하지 않음" });
  try {
    await getStore().pruneRaids(Date.now() - 24 * 3600_000);
    await getStore().pruneParties(Date.now());
    const force = new URL(req.url).searchParams.get("force") === "1";
    const res = await runSync({ force });
    return NextResponse.json({ status: res.status, week: res.week, calls: res.calls, errors: res.errors });
  } catch (e) {
    return NextResponse.json({ status: "error", error: (e as Error).message }, { status: 500 });
  }
}
