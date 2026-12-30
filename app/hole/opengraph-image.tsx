// 조각 재기 링크 미리보기. 집계가 바뀌면 그림도 바뀐다.
import { OG_SIZE } from "@/lib/server/og-card";
import { holeCard } from "@/lib/server/og-hole";

export const alt = "이 장난감, 아기 입에 들어갈까? 입을 벌린 아기와 500원 동전";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default function OG() {
  return holeCard();
}
