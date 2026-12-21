import { endRaid } from "@/lib/server/game";
import { handle, readJson, requirePlayer } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return handle(async () => {
    const id = await requirePlayer();
    const b = await readJson<{ raidId: string; pedestal: number | null; outcome: "escaped" | "caught" | "timeout" }>(req);
    const outcome = ["escaped", "caught", "timeout"].includes(b.outcome) ? b.outcome : "caught";
    return endRaid(id, { raidId: String(b.raidId), pedestal: b.pedestal === null || b.pedestal === undefined ? null : Number(b.pedestal), outcome });
  });
}
