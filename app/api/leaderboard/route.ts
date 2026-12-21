import { leaderboard } from "@/lib/server/game";
import { handle } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(() => leaderboard());
}
