// 파티를 읽어 오는 동안
import { Thief } from "@/app/_components/Thief";

export default function Loading() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center text-fg" role="status">
      <Thief size={92} carrying />
      <p className="title mt-3 text-[25px]">문을 여는 중이에요</p>
      <p className="mt-1 text-[15px] text-fg/80">오래 걸리면 인터넷 연결을 확인하고 새로 고쳐 주세요.</p>
    </main>
  );
}
