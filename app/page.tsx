// 첫 화면: 선물 몰래 떠보기
import type { Metadata } from "next";
import { PEOPLE } from "@/lib/keep";
import { KeepHome } from "./keep/Home";

export const dynamic = "force-dynamic";
const title = "하나만 지켜! 선물 몰래 떠보기 | AI 픽 도둑";
const description = "엄마가 진짜 갖고 싶은 선물, 안 묻고 알아내기. 살 선물을 AI 추천 속에 몰래 섞어 보내면 무엇을 끝까지 지키는지 나만 볼 수 있어요. 데이터 출처: GenRank.com";
export const metadata: Metadata = { title, description, openGraph: { title, description }, alternates: { canonical: "/" } };

// 달력 알림이나 결과 화면에서 ?who=엄마 로 들어오면 바로 숨기기부터 시작한다
export default async function Home({ searchParams }: { searchParams: Promise<{ who?: string | string[] }> }) {
  const { who } = await searchParams;
  return <KeepHome start={PEOPLE.find((p) => p === who)} />;
}
