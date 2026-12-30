// 첫 화면: 내 선물이 다른 사람과 겹치는지 상자를 열어 본다
import type { Metadata } from "next";
import { GiftHome } from "./gift/GiftHome";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "이 선물, AI가 골랐지? 선물이 겹치는지 미리 보기 | AI 픽 도둑",
  description: "선물을 적고 초인종을 누르면 AI에게 물어보고 온 손님 6명과 겹쳤는지 알려 줘요. 같이 갈 사람을 부르면 뭘 샀는지는 숨기고 겹쳤는지만 알 수 있어요.",
  alternates: { canonical: "/" },
};

export default function Home() {
  return <GiftHome />;
}
