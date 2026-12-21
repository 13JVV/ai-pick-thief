import { startRaid } from "@/lib/server/game";
import { handle, readJson, requirePlayer } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return handle(async () => {
    const id = await requirePlayer();
    const b = await readJson<{ target: string }>(req);
    return startRaid(id, String(b.target ?? ""));
  });
}
