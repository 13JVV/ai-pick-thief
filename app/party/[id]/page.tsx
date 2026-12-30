// 파티 방. 초대받은 사람만 여는 주소라 검색에는 내놓지 않는다.
import type { Metadata } from "next";
import Link from "next/link";
import { GameIcon } from "@/app/_components/GameIcon";
import { SiteFoot, SiteHead } from "@/app/_components/Site";
import { GameError } from "@/lib/economy/core";
import { guestId } from "@/lib/server/http";
import { readParty } from "@/lib/server/party";
import { loadAnswers } from "@/lib/server/snapshot-service";
import { Party } from "./Party";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

const load = async (id: string, guest: string | null) => {
  try {
    return await readParty(id, guest);
  } catch (e) {
    if (e instanceof GameError) return null;
    throw e;
  }
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).id, null);
  const title = p ? `${p.title} 선물, 겹치는지 보러 와` : "파티를 찾을 수 없어요";
  const description = "뭘 샀는지는 아무에게도 안 보여요. 이름과 선물을 적으면 겹쳤는지만 알려 줘요.";
  return { title: `${title} | AI 픽 도둑`, description, openGraph: { title, description }, robots: { index: false } };
}

export default async function PartyRoom({ params }: Props) {
  const [party, { now }] = await Promise.all([guestId().then(async (g) => load((await params).id, g)), loadAnswers()]);
  const demo = now?.source === "demo";
  return (
    <main className="flex min-h-dvh flex-col text-fg">
      {party ? (
        <Party first={party} asks={now?.gifts ?? []} weekLabel={now?.weekLabel ?? null} demo={demo} head={<SiteHead />} />
      ) : (
        <div className="mx-auto flex w-full max-w-md flex-col px-4 pt-1 text-center" data-testid="no-party">
          <SiteHead />
          <GameIcon name="dizzy" size={84} className="mx-auto mt-14" />
          <h1 className="title mt-4 text-[27px]">문이 잠겨 있어요</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-fg/80">주소가 잘렸거나, 끝난 지 30일이 지나 지워진 파티예요.</p>
          <Link href="/party" className="gbtn mt-6 h-14 text-[18px]">
            새 파티 열기
          </Link>
        </div>
      )}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-8">
        <SiteFoot weekLabel={now?.weekLabel ?? null} demo={demo} />
      </div>
    </main>
  );
}
