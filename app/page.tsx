// 첫 화면: 모임 털이. 들어오자마자 매대에서 하나씩 훔칠 수 있다.
import type { Metadata } from "next";
import { HeistPage } from "./_heist/HeistPage";
import { GATHERINGS } from "@/lib/bag";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "친구 집에 뭐 사 가지? AI 픽 도둑",
  description: "모임 전에 뭘 살지 못 고를 때, AI 6곳이 실제로 추천한 과자, 음료, 아이스크림, 보드게임을 매대에서 하나씩 훔쳐 장보기 목록을 만드는 게임. 몇 번 추천됐는지까지 GenRank 데이터로 세어 보여 줘요.",
  alternates: { canonical: "/" },
};

export default function Home() {
  return <HeistPage gathering={GATHERINGS[0]} />;
}
