import { GameError } from "@/lib/economy/core";
import { actions } from "@/lib/server/game";
import { handle, readJson, requirePlayer } from "@/lib/server/http";

export const dynamic = "force-dynamic";

type Body =
  | { type: "buy"; slot: number }
  | { type: "sell"; unitId: string }
  | { type: "bag"; code: string }
  | { type: "vault"; unitId: string; on: boolean }
  | { type: "move"; unitId: string; slot: number }
  | { type: "rebirth" }
  | { type: "rush" }
  | { type: "tutorial"; step: number }
  | { type: "nickname"; name: string }
  | { type: "defense"; action: "buy" | "remove" | "move"; defense?: string; index?: number; x?: number; y?: number };

export async function POST(req: Request) {
  return handle(async () => {
    const id = await requirePlayer();
    const b = await readJson<Body>(req);
    switch (b.type) {
      case "buy":
        return actions.buy(id, Number(b.slot));
      case "sell":
        return actions.sell(id, String(b.unitId));
      case "bag":
        return actions.bag(id, String(b.code ?? ""));
      case "vault":
        return actions.vault(id, String(b.unitId), !!b.on);
      case "move":
        return actions.move(id, String(b.unitId), Number(b.slot));
      case "rebirth":
        return actions.rebirth(id);
      case "rush":
        return actions.rush(id);
      case "tutorial":
        return actions.tutorial(id, Number(b.step));
      case "nickname":
        return actions.nickname(id, String(b.name ?? ""));
      case "defense":
        return actions.defense(id, { action: b.action, type: b.defense as never, index: b.index, x: b.x, y: b.y });
      default:
        throw new GameError("bad", "알 수 없는 행동이에요");
    }
  });
}
