// 파티 열기 화면: 같은 자리에 가는 사람들이 선물을 숨긴 채 겹쳤는지만 안다
import type { Metadata } from "next";
import { SiteFoot, SiteHead } from "@/app/_components/Site";
import { loadAnswers } from "@/lib/server/snapshot-service";
import { MAX_GUESTS, MAX_RINGS } from "@/lib/party";
import { Open } from "./Open";

export const dynamic = "force-dynamic";
const title = "선물은 비밀, 겹치면 신호 | AI 픽 도둑";
const description = "엄마 생신, 집들이, 친구 생일에 같은 선물이 두 개 오지 않게 해요. 저마다 선물을 적으면 뭘 샀는지는 숨기고 겹쳤는지만 알려 줘요. 가입이 없어요.";
export const metadata: Metadata = { title, description, openGraph: { title, description }, alternates: { canonical: "/party" } };

export default async function PartyPage() {
  const { now } = await loadAnswers();
  return (
    <main className="flex min-h-dvh flex-col text-fg">
      <Open head={<SiteHead />} />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-8">
        <section className="pt-12">
          <h2 className="title text-[26px] leading-tight">누가 겹쳤는지도 비밀이에요</h2>
          <ul className="lines mt-2 text-[15px] leading-relaxed">
            <li>
              <b>먼저 적은 사람이 우선이에요</b>
              <br />
              나중에 적은 사람에게만 바꾸라고 알려요. 다른 사람에게는 겹친 사람 수만 보여요.
            </li>
            <li>
              <b>선물 이름을 저장하지 않아요</b>
              <br />
              되돌릴 수 없는 표시로 바꿔서 같은지만 견줘요. 내 선물 이름은 내 휴대폰에만 남아요.
            </li>
            <li>
              <b>초인종은 {MAX_RINGS}번까지예요</b>
              <br />
              이름을 바꿔 가며 남의 선물을 알아맞히지 못하게 막았어요. 그래도 둘만 모인 파티에서 겹치면 상대가 뭘 샀는지 짐작할 수 있어요.
            </li>
            <li>
              <b>{MAX_GUESTS}명까지 와요</b>
              <br />
              선물 주는 날부터 30일이 지나면 파티를 지워요.
            </li>
          </ul>
        </section>
        <SiteFoot weekLabel={now?.weekLabel ?? null} demo={now?.source === "demo"} />
      </div>
    </main>
  );
}
