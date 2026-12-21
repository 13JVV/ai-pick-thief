import { GameError } from "@/lib/economy/core";
import { publicBase } from "@/lib/server/game";
import { handle } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ nickname: string }> }) {
  return handle(async () => {
    const { nickname } = await ctx.params;
    const base = await publicBase(decodeURIComponent(nickname));
    if (!base) throw new GameError("not_found", "그 기지를 찾을 수 없어요", 404);
    return base;
  });
}
