// 예전 시험판 주소. 첫 화면으로 보낸다
import { permanentRedirect } from "next/navigation";

export default function OldGift() {
  permanentRedirect("/");
}
