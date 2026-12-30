// 게임 밖 화면(모임 털이, 보따리, 발견, 카테고리, 질문, 브랜드)의 공통 머리말과 꼬리말
import Link from "next/link";
import { AI_SERVICES, GENRANK_SITE } from "@/lib/genrank/config";
import { GameIcon } from "./GameIcon";
import { DISCLAIMER, SourceLine } from "./Source";

export function SiteHead() {
  return (
    <header className="flex h-12 items-center justify-between gap-2">
      <Link href="/" className="title flex min-h-11 items-center gap-1.5 text-[19px]">
        <GameIcon name="raid" size={30} />
        AI 픽 도둑
      </Link>
      <nav className="flex items-center text-[14px] font-bold" aria-label="주요 메뉴">
        <Link href="/" className="flex min-h-11 items-center px-2.5 underline-offset-4 hover:underline">
          떠보기
        </Link>
        <Link href="/facts" className="flex min-h-11 min-w-11 items-center justify-center px-2.5 underline-offset-4 hover:underline">
          발견
        </Link>
        <Link href="/tycoon" className="flex min-h-11 items-center pl-2.5 underline-offset-4 hover:underline">
          내 가게
        </Link>
      </nav>
    </header>
  );
}

export function SiteFoot({ weekLabel, demo = false }: { weekLabel: string | null; demo?: boolean }) {
  return (
    <footer className="mt-auto space-y-1 pt-12 text-fg/75">
      <p className="pb-2 text-[13px] leading-relaxed">
        {AI_SERVICES.map((a) => a.label).join(", ")}에 매주 같은 질문을 한 결과(GenRank.com)를 세어 만들었어요.
      </p>
      <SourceLine weekLabel={weekLabel} demo={demo} />
      <p className="text-xs">{DISCLAIMER}</p>
      <p className="flex flex-wrap gap-x-4 text-xs">
        <Link href="/" className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-2">
          선물 떠보기
        </Link>
        <Link href="/hole" className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-2">
          장난감 조각 재기
        </Link>
        <Link href="/gather/party" className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-2">
          모임 털이
        </Link>
        <Link href="/facts" className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-2">
          이번 주 발견
        </Link>
        <Link href="/tycoon" className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-2">
          내 가게 키우기
        </Link>
        <Link href="/about" className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-2">
          데이터와 AI 도구 안내
        </Link>
      </p>
    </footer>
  );
}

/** GenRank 의 해당 화면으로 바로 가는 링크 */
export function GenRankLink({ href = GENRANK_SITE, children, className = "" }: { href?: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className={`inline-flex min-h-11 items-center underline underline-offset-2 ${className}`}>
      {children}
    </a>
  );
}

/** 데이터가 비었거나 아직 못 받았을 때 */
export function NoData({ title = "이번 주 AI 답을 아직 받지 못했어요", text = "GenRank에서 새 주 답을 받는 중이에요. 잠시 뒤 다시 열어 주세요." }: { title?: string; text?: string }) {
  return (
    <div className="my-8 flex flex-col items-center text-center" data-testid="no-data">
      <GameIcon name="dizzy" size={76} />
      <h2 className="mt-3 text-xl font-black">{title}</h2>
      <p className="mt-1 text-fg/75">{text}</p>
      <Link href="/tycoon" className="gbtn gbtn-plain mt-5 h-12 px-6">
        그동안 내 가게 키우기
      </Link>
    </div>
  );
}
