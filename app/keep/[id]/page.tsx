// 떠보기 방. 링크를 받은 사람만 여는 주소라 검색에는 내놓지 않는다.
import type { Metadata } from "next";
import Link from "next/link";
import { GameIcon } from "@/app/_components/GameIcon";
import { SiteHead } from "@/app/_components/Site";
import { DISCLAIMER } from "@/app/_components/Source";
import { GameError } from "@/lib/economy/core";
import { guestId } from "@/lib/server/http";
import { readKeep } from "@/lib/server/keep";
import { loadAnswers } from "@/lib/server/snapshot-service";
import { Room } from "./Room";

export const dynamic = "force-dynamic";
// 받을 사람이 보는 미리보기 글에는 떠보는 중이라는 말을 넣지 않는다
const title = "선물 도둑이 왔어요. 뭐 하나 지킬래요?";
const description = "여섯 가지 중에 하나만 지킬 수 있어요. 덜 아까운 것부터 내주세요.";
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ join?: string | string[] }> };
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const t = (await searchParams).join ? { title: "선물 하나, 여기 몰래 숨길래요?", description: "서로 뭘 숨겼는지는 안 보여요. 똑같은 선물일 때만 알려 줘요." } : { title, description };
  return { title: `${t.title} | AI 픽 도둑`, description: t.description, openGraph: t, robots: { index: false } };
}

const load = async (id: string, viewer: string | null, join?: string) => {
  try {
    return await readKeep(id, viewer, join);
  } catch (e) {
    if (e instanceof GameError) return null;
    throw e;
  }
};

export default async function KeepRoom({ params, searchParams }: Props) {
  const [viewer, { now }, { id }, { join }] = await Promise.all([guestId(), loadAnswers(), params, searchParams]);
  const keep = await load(id, viewer, typeof join === "string" ? join : undefined);
  return (
    <main className="flex min-h-dvh flex-col text-fg">
      {keep ? (
        <Room first={keep} demo={now?.source === "demo"} head={<SiteHead />} />
      ) : (
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-1 text-center" data-testid="no-keep">
          <SiteHead />
          <GameIcon name="dizzy" size={84} className="mx-auto mt-14" />
          <h1 className="title mt-4 text-[27px]">진열장이 비었어요</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-fg/80">주소가 잘렸거나, 만든 지 2주가 지나 지워졌어요.</p>
          <Link href="/" className="gbtn mt-6 h-14 text-[18px]">
            새로 해 보기
          </Link>
        </div>
      )}
      <p className="mx-auto w-full max-w-md px-5 py-6 text-xs text-fg/80">{DISCLAIMER}</p>
    </main>
  );
}
