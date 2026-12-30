// 시험판 주소. 첫 화면이 되면서 옮겼다
import { permanentRedirect } from "next/navigation";

export default function OldKeep() {
  permanentRedirect("/");
}
