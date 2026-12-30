// 받을 사람에게 보내는 링크 미리보기
import { OG_SIZE } from "@/lib/server/og-card";
import { keepCard } from "@/lib/server/og-keep";

export const alt = "선물 여섯 개가 놓인 진열장과 도둑. 하나만 지켜!";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default function OG() {
  return keepCard({ room: true });
}
