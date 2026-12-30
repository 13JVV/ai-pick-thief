// 떠보기 주소가 늦게 열릴 때. 받는 사람이 빈 화면을 보지 않게 한다
import { SiteHead } from "@/app/_components/Site";
import { Thief } from "@/app/_components/Thief";

export default function Loading() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-1 text-center text-fg" role="status">
      <SiteHead />
      <div className="mx-auto mt-16">
        <Thief size={96} carrying />
      </div>
      <p className="title mt-4 text-[25px]">진열장을 여는 중이에요</p>
      <p className="mt-2 text-[15px] text-fg/80">10초가 넘으면 새로고침해 주세요.</p>
    </main>
  );
}
