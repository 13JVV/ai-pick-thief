// 파티 열기 링크 미리보기
import { OG_SIZE } from "@/lib/server/og-card";
import { giftCard } from "@/lib/server/og-gift";

export const alt = "뭘 샀는지는 비밀, 겹쳤는지만 알려 줘요";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default function OG() {
  return giftCard({ invite: "우리" });
}
