// 첫 화면 링크 미리보기. 집계가 바뀌면 그림도 바뀐다.
import { OG_SIZE } from "@/lib/server/og-card";
import { gatheringCard } from "@/lib/server/og-gathering";

export const alt = "AI 픽 도둑: AI 6곳이 추천한 물건을 훔쳐 장보기 목록을 만드는 게임";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default function OG() {
  return gatheringCard();
}
