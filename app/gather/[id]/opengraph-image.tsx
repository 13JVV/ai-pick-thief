import { gatheringById } from "@/lib/bag";
import { OG_SIZE } from "@/lib/server/og-card";
import { gatheringCard } from "@/lib/server/og-gathering";

export const alt = "AI 6곳이 추천한 물건을 훔쳐 목록을 만드는 모임 털이";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function OG({ params }: { params: Promise<{ id: string }> }) {
  return gatheringCard(gatheringById((await params).id) ?? undefined);
}
