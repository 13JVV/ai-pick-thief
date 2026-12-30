// 첫 화면 링크 미리보기
import { OG_SIZE } from "@/lib/server/og-card";
import { giftCard } from "@/lib/server/og-gift";

export const alt = "이 선물, AI가 골랐지? 똑같은 선물 상자를 든 두 손님";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default function OG() {
  return giftCard();
}
