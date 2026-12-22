import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CoinIcon } from "@/app/_components/CoinIcon";
import { BrandCharacter, RarityBadge } from "@/app/_components/BrandCharacter";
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
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-10 pt-8 text-white">
      <p className="text-sm font-semibold text-amber-300">AI 픽 도둑 · 내 창고 털어봐</p>
      <h1 className="mt-1 text-3xl font-black">{base.nickname}의 창고</h1>
      <p className="mt-1 text-white/80">
        순자산 <CoinIcon size={16} className="align-[-3px]" /> {fmt.coins(base.netWorth)} · 브랜드 {base.unitCount}개 · 방어물 {base.defenseCount}개{base.rebirths ? ` · 환생 ${base.rebirths}회` : ""}
        {base.shielded ? " · 🛡️ 보호막" : ""}
      </p>
      <ul className="mt-5 grid grid-cols-3 gap-2">
        {base.top.map((u, i) => {
          const c = cat(u.category);
          return (
            <li key={i} className="flex flex-col items-center rounded-2xl bg-white/10 p-2 text-center">
              <BrandCharacter category={u.category} name={u.name} color={c?.color} rarity={u.rarity} cosmetic={u.cosmetic} size={64} seed={i} animate />
              <span className="mt-1 line-clamp-1 text-[13px] font-bold">{u.name}</span>
              <span className="text-[11px] text-white/60">{c?.label}</span>
              <span className="mt-0.5 flex items-center gap-0.5">
                <RarityBadge rarity={u.rarity} />
                {u.traits.map((t) => TRAIT[t].badge).join("")}
              </span>
            </li>
          );
        })}
      </ul>
      <Link
        href={`/play?raid=${encodeURIComponent(base.nickname)}`}
        className="mt-8 flex h-16 items-center justify-center rounded-2xl bg-amber-400 text-xl font-black text-ink shadow-[0_6px_0_#b45309]"
      >
        🦝 이 창고 털러 가기
      </Link>
      <p className="mt-3 text-center text-sm text-white/70">가입 없이 바로 시작 · AI 6곳이 이번 주 추천한 브랜드를 훔쳐 내 가게를 키우는 게임</p>
      <footer className="mt-auto space-y-1 pt-10 text-white/60">
        <SourceLine weekLabel={base.weekLabel} />
        <p className="text-xs">{DISCLAIMER}</p>
      </footer>
    </main>
  );
}
