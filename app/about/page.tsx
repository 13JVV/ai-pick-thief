import Link from "next/link";
import { DISCLAIMER, GAME_VALUE_NOTE, SourceLine } from "../_components/Source";
import { AI_SERVICES, GAME_CATEGORIES, genrankCategoryUrl } from "@/lib/genrank/config";
import { dataStatus } from "@/lib/server/snapshot-service";

export const dynamic = "force-dynamic";

export const metadata = { title: "데이터·출처 안내 | AI 픽 도둑" };

export default async function About() {
  const status = await dataStatus();
  return (
    <main className="mx-auto max-w-md px-5 py-8 text-white/90">
      <Link href="/" className="text-sm underline">
        ← 처음으로
      </Link>
      <h1 className="mt-4 text-2xl font-black text-white">데이터 사용·출처 안내</h1>
      <SourceLine weekLabel={status.weekLabel} className="mt-2 text-white/70" demo={status.source === "demo"} />

      <section className="mt-6 space-y-2 text-[15px] leading-relaxed">
        <h2 className="text-lg font-bold text-white">어떤 데이터를 쓰나요?</h2>
        <p>
          <a className="underline" href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">
            GenRank.com
          </a>
          은 AI 서비스 6곳({AI_SERVICES.map((a) => a.label).join(", ")})에 매주 같은 질문을 하고, 답에 나온 브랜드로 순위를 만듭니다. 이 게임은 GenRank API로 주 1회 받은 순위를 서버에 저장해 게임 규칙으로 씁니다.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>등급 = 이번 주 순위 (1위 신화, 2~3위 전설, 4~10위 에픽, 11~30위 레어, 그 아래 일반)</li>
          <li>수입 = 순위 점수(같은 등급 안에서 정규화)</li>
          <li>🔥급상승·🆕신규·📉하락 = 지난주 대비 순위 변화</li>
          <li>🌈만장일치·🎯단독픽·AI 창고 6곳 = AI 서비스별 언급 수 차이</li>
          <li>소문 부스터 = 카테고리에서 AI가 가장 많이 인용한 출처</li>
        </ul>
        <p className="text-white/70">{DISCLAIMER}</p>
        <p className="text-white/70">{GAME_VALUE_NOTE}</p>
        <p className="text-white/70">지역 순위는 동네 사업자 이름을 &quot;훔치는&quot; 표현이 부정적으로 보일 수 있어 쓰지 않습니다.</p>
      </section>

      <section className="mt-6 text-[15px]">
        <h2 className="text-lg font-bold text-white">게임에 쓰는 카테고리 16개</h2>
        <ul className="mt-2 grid grid-cols-2 gap-1 text-sm">
          {GAME_CATEGORIES.map((c) => (
            <li key={c.key}>
              <a className="underline underline-offset-2" href={genrankCategoryUrl(c.key)} target="_blank" rel="noopener">
                {c.icon} {c.label}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 space-y-2 text-[15px] leading-relaxed">
        <h2 className="text-lg font-bold text-white">AI 도구 사용 공개</h2>
        <p>
          기획(규칙·밸런스·화면 흐름)은 개발자가 직접 했고, 코드 작성·테스트·리팩터링에 Anthropic의 Claude Code를 썼습니다. 자세한 범위는 저장소 README에 적었습니다.
        </p>
        <h2 className="pt-2 text-lg font-bold text-white">에셋 출처</h2>
        <p>캐릭터는 SVG로 직접 그렸고, 카테고리 소품은 기기의 시스템 이모지입니다. 효과음은 Web Audio로 직접 합성해 외부 음원이 없습니다. 브랜드 로고는 쓰지 않습니다.</p>
        <h2 className="pt-2 text-lg font-bold text-white">개인정보</h2>
        <p>가입 없이 익명으로 시작하며, 기기에 플레이어 식별 쿠키 하나만 저장합니다. 닉네임 외 개인정보를 받지 않고, 채팅·결제·광고가 없습니다.</p>
      </section>
    </main>
  );
}
