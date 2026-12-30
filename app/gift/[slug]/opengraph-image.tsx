// 선물 종류별 화면 링크 미리보기
import { OG_SIZE } from "@/lib/server/og-card";
import { GIFTS } from "@/lib/gift";
import { giftCard } from "@/lib/server/og-gift";

export const alt = "똑같은 선물 상자를 든 두 손님";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function OG({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return giftCard(GIFTS.some((g) => g.slug === slug) ? { slug } : {});
}
