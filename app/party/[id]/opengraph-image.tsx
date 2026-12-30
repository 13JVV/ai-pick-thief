// 파티 초대 링크 미리보기
import { OG_SIZE } from "@/lib/server/og-card";
import { giftCard } from "@/lib/server/og-gift";
import { readParty } from "@/lib/server/party";

export const alt = "선물이 겹치는지 보러 오라는 초대장";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function OG({ params }: { params: Promise<{ id: string }> }) {
  const p = await readParty((await params).id, null).catch(() => null);
  return giftCard({ invite: p?.title ?? "우리" });
}
