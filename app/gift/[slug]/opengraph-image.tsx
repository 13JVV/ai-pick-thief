// 선물 종류별 화면 링크 미리보기
import { KIND } from "@/lib/keep";
import { OG_SIZE } from "@/lib/server/og-card";
import { keepCard } from "@/lib/server/og-keep";

export const alt = "선물 여섯 개가 놓인 진열장과 도둑. 하나만 지켜!";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function OG({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return keepCard(Object.hasOwn(KIND, slug) ? { kind: slug } : {});
}
