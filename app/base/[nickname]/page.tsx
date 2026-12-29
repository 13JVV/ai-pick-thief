import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CoinIcon } from "@/app/_components/CoinIcon";
import { BrandCharacter, RarityBadge } from "@/app/_components/BrandCharacter";
import { GameIcon, TraitIcon } from "@/app/_components/GameIcon";
import { StartButton } from "@/app/_components/StartButton";
import { DISCLAIMER, SourceLine } from "@/app/_components/Source";
import { GAME_CATEGORIES } from "@/lib/genrank/config";
import { TRAIT } from "@/lib/economy/constants";
import { publicBase } from "@/lib/server/game";
import * as fmt from "@/lib/client/format";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ nickname: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { nickname } = await params;
  const name = decodeURIComponent(nickname);
  return {
    title: `${name}의 창고 털어봐 | AI 픽 도둑`,
    description: `AI 6곳이 추천한 브랜드로 가득한 ${name}의 창고. 털 수 있으면 털어 봐! 데이터 출처: GenRank.com`,
  };
}

export default async function BasePage({ params }: Props) {
  const { nickname } = await params;
  const name = decodeURIComponent(nickname);
  const base = await publicBase(name).catch(() => null);
  if (!base) notFound();
  const cat = (k: string) => GAME_CATEGORIES.find((c) => c.key === k);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-10 pt-8 text-fg">
      <p className="text-sm font-semibold text-hl">AI 픽 도둑, 내 창고 털어봐</p>
      <h1 className="mt-1 text-[32px] font-black">{base.nickname}의 창고</h1>
      <p className="mt-1 text-fg/75">
        순자산 <CoinIcon size={16} className="align-[-3px]" /> {fmt.coins(base.netWorth)}, 브랜드 {base.unitCount}개, 방어물 {base.defenseCount}개{base.rebirths ? `, 환생 ${base.rebirths}회` : ""}
        {base.shielded && (
          <>
            , <GameIcon name="defense" size={18} className="align-[-4px]" /> 보호막
          </>
        )}
      </p>
      <div className="shop-wall mt-6 rounded-t-lg rounded-b-[14px] pb-3">
        <div className="awning awning-fit" aria-hidden />
      <ul className="mt-3 grid grid-cols-3 gap-y-4">
        {base.top.map((u, i) => {
          const c = cat(u.category);
          return (
            <li key={i} className="flex flex-col items-center px-1 text-center">
              <span className="relative z-[1] -mb-2.5">
              <BrandCharacter category={u.category} name={u.name} color={c?.color} rarity={u.rarity} cosmetic={u.cosmetic} size={70} seed={i} animate />
              </span>
              <span className="pedestal" />
              <span className="mt-2 line-clamp-1 text-[13px] font-bold">{u.name}</span>
              <span className="text-[12px] text-fg/75">{c?.label}</span>
              <span className="mt-0.5 flex items-center gap-0.5">
                <RarityBadge rarity={u.rarity} />
                {u.traits.map((t) => (
                  <TraitIcon key={t} trait={t} size={18} title={TRAIT[t].label} />
                ))}
              </span>
            </li>
          );
        })}
      </ul>
      </div>
      <div className="mt-4">
        <StartButton href={`/play?raid=${encodeURIComponent(base.nickname)}`} label="이 창고 털러 가기" tag="가입 없음" />
      </div>
      <p className="mt-6 text-center text-sm text-fg/75">AI 6곳이 이번 주 추천한 브랜드를 훔쳐 내 가게를 키우는 게임</p>
      <footer className="mt-auto space-y-1 pt-10 text-fg/75">
        <SourceLine weekLabel={base.weekLabel} />
        <p className="text-xs">{DISCLAIMER}</p>
      </footer>
    </main>
  );
}
