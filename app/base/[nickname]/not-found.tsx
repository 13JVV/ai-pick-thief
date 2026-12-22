// 친구 링크의 가게가 없을 때(닉네임을 바꿨거나 기록을 지움)
import { Lost } from "@/app/_components/Lost";

export default function BaseNotFound() {
  return <Lost title="이 가게를 찾을 수 없어요" text="친구가 닉네임을 바꾼 것 같아요. 새 링크를 받거나 AI 창고부터 털어 보세요." />;
}
