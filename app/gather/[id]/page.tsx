import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HeistPage } from "@/app/_heist/HeistPage";
import { gatheringById } from "@/lib/bag";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = gatheringById((await params).id);
  if (!g) return {};
  const title = `${g.title} ${g.label} 털이 | AI 픽 도둑`;
  return { title, description: `${g.moment} 쓰세요. ${g.desc}`, openGraph: { title, description: g.desc }, alternates: { canonical: `/gather/${g.id}` } };
}

export default async function GatherPage({ params }: Props) {
  const g = gatheringById((await params).id);
  if (!g) notFound();
  return <HeistPage gathering={g} />;
}
