import { dataStatus } from "@/lib/server/snapshot-service";
import { handle } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(() => dataStatus());
}
