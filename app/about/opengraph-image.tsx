// 데이터 안내 링크 미리보기
import { OG_SIZE } from "@/lib/server/og-card";
import { aboutCard } from "@/lib/server/og-facts";

export const alt = "GenRank API로 받은 AI 답이 게임 화면이 되기까지";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default function OG() {
  return aboutCard();
}
