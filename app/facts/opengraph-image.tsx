// 이번 주 발견 링크 미리보기: AI마다 갈린 추천
import { OG_SIZE } from "@/lib/server/og-card";
import { factsCard } from "@/lib/server/og-facts";

export const alt = "같은 질문에 AI마다 다르게 추천한 상품을 적은 표";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default function OG() {
  return factsCard();
}
