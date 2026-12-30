// 선물 종류별 화면: 그 질문이 골라진 채로 열린다
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GIFTS, clashOdds, topBox } from "@/lib/gift";
import { loadAnswers } from "@/lib/server/snapshot-service";
import { GiftHome } from "../GiftHome";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const def = GIFTS.find((g) => g.slug === slug);
  if (!def) return {};
  const { now } = await loadAnswers();
  const ask = now?.gifts?.find((a) => a.slug === slug);
  const top = ask && topBox(ask);
  const title = `${def.label} 선물, 다른 사람과 겹칠까? | AI 픽 도둑`;
  const odds = ask && clashOdds(ask);
  const description = `${top && top.n > 1 ? `AI ${top.of}곳 중 ${top.n}곳이 ${top.item.name} 상품을 맨 앞에 추천했어요. ` : ""}${odds ? `셋이 따로 물어보면 ${odds.all}가지 중 ${odds.clash}가지에서 겹쳐요. ` : ""}내 선물을 넣어 보세요. 데이터 출처: GenRank.com`;
  return { title, description, openGraph: { title, description }, alternates: { canonical: `/gift/${slug}` } };
}

export default async function GiftKind({ params }: Props) {
  const { slug } = await params;
  if (!GIFTS.some((g) => g.slug === slug)) notFound();
  return <GiftHome slug={slug} />;
}
