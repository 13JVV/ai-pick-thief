// 없는 주소로 들어왔을 때. 길을 잃지 않게 첫 화면으로 보낸다.
import { Lost } from "./_components/Lost";

export const metadata = { title: "페이지를 찾을 수 없어요 | AI 픽 도둑" };

export default function NotFound() {
  return <Lost title="페이지를 찾을 수 없어요" text="주소가 바뀌었거나 잘못 입력된 것 같아요." />;
}
