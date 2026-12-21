import { actions } from "@/lib/server/game";
import { ensurePlayer, handle } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => (await actions.state(await ensurePlayer())).state);
}
