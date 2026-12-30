// 선물 종류별 화면: 같은 종류 여섯 개 중 하나를 지키고, 내 후보를 그 사이에 숨긴다
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KeepHome } from "@/app/keep/Home";
import { josa } from "@/lib/client/format";
import { KIND, kindPicks } from "@/lib/keep";
import { loadAnswers } from "@/lib/server/snapshot-service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!Object.hasOwn(KIND, slug)) return {};
  const { noun, who } = KIND[slug];
  const { now } = await loadAnswers();
  const ask = now?.gifts?.find((a) => a.slug === slug);
  const [a, b] = ask ? kindPicks(ask, 2) : [];
  const title = `${josa(who, ["은", "는"])} 어떤 ${josa(noun, ["을", "를"])} 고를까? 안 묻고 떠보기 | AI 픽 도둑`;
  const description = `${b && now ? `${now.weekLabel} AI ${a.of}곳 중 ${a.n}곳이 ${a.name}, ${b.n}곳이 ${josa(b.name, ["을", "를"])} 말했어요. ` : ""}사려던 ${josa(noun, ["을", "를"])} 몰래 섞어 보내고 무엇을 지키는지 보세요. 데이터 출처: GenRank.com`;
  return { title, description, openGraph: { title, description }, alternates: { canonical: `/gift/${slug}` } };
}

export default async function GiftKind({ params }: Props) {
  const { slug } = await params;
  if (!Object.hasOwn(KIND, slug)) notFound();
  return <KeepHome kind={slug} />;
}
