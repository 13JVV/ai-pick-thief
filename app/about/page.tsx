import Link from "next/link";
import { CategoryIcon, TraitIcon } from "../_components/GameIcon";
import { DISCLAIMER, GAME_VALUE_NOTE, SourceLine } from "../_components/Source";
import { AI_SERVICES, GAME_CATEGORIES, genrankCategoryUrl } from "@/lib/genrank/config";
import { dataStatus } from "@/lib/server/snapshot-service";

export const dynamic = "force-dynamic";

export const metadata = { title: "데이터와 AI 도구 안내 | AI 픽 도둑", description: "AI 픽 도둑이 GenRank 데이터를 어떻게 세고 규칙으로 바꾸는지, 개발에 어떤 AI 도구를 썼는지 안내합니다.", alternates: { canonical: "/about" } };

export default async function About() {
  const status = await dataStatus();
  return (
    <main className="mx-auto max-w-md px-5 py-8 text-fg/75">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm underline">
        처음으로
      </Link>
      <h1 className="mt-4 text-2xl font-black text-fg">데이터와 AI 도구 안내</h1>
      <SourceLine weekLabel={status.weekLabel} className="mt-2 text-fg/75" demo={status.source === "demo"} />

      <section className="mt-6 space-y-2 text-[15px] leading-relaxed">
        <h2 className="text-lg font-bold text-fg">어떤 데이터를 쓰나요?</h2>
        <p>
          <a className="-my-3.5 inline-block py-3.5 underline" href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">
            GenRank.com
          </a>
          은 AI 서비스 6곳({AI_SERVICES.map((a) => a.label).join(", ")})에 매주 같은 질문을 하고, 답에 나온 브랜드로 순위를 만듭니다. 이 게임은 GenRank API로 주 1회 받은 순위와 답을 서버에서 세어 저장하고, 화면은 저장된 숫자만 읽습니다.
        </p>
        <p>
          <b>이 선물, AI가 골랐지?</b>에 나오는 상자에는 이번 주에 AI 6곳이 맨 앞에 추천한 상품이 들어 있습니다. 앞의 세 자리에 상품 이름이 없으면 이름표 없는 상자로 둡니다. 겹치는 비율은 AI 6곳 중 3곳을 고르는 모든 경우에서 두 곳 이상이 같은 상품을 말한 경우를 센 값입니다.
        </p>
        <p>
          <b>조각 재기</b>에 나오는 장난감은 최근 4주 답에 많이 나온 차례입니다. 삼킴이나 작은 부품을 말한 답과, 그 문장에서 몇 cm인지 말한 답을 매주 셉니다. 구멍 지름은 미국의 작은 부품 시험(31.7mm)과 공 시험(44.4mm) 기준이며, 화면은 납작해서 진짜 시험을 대신하지 못합니다. 맞춘 크기와 잰 기록은 이 기기에만 저장합니다.
        </p>
        <p>
          <b>모임 털이</b>는 최근 4주 답에서 물건이 몇 번 나왔는지 셉니다. 절반 이상 나오면 대세 픽, 한 번만 나오면 숨은 픽입니다. 빠진 정보를 세는 방법과 근거 질문은{" "}
          <Link href="/facts" className="-my-3.5 inline-block py-3.5 underline">
            이번 주 발견
          </Link>
          에 적었습니다. 답변 원문은 저장하지 않습니다.
        </p>
        <p>
          <b>내 가게</b>는 카테고리 순위를 규칙으로 씁니다.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>등급 = 이번 주 순위 (1위 신화, 2~3위 전설, 4~10위 에픽, 11~30위 레어, 그 아래 일반)</li>
          <li>수입 = 순위 점수(같은 등급 안에서 정규화)</li>
          <li>
            {(["rising", "new", "falling"] as const).map((t) => (
              <TraitIcon key={t} trait={t} size={20} />
            ))}{" "}
            급상승, 신규, 하락 = 지난주 대비 순위 변화
          </li>
          <li>
            {(["unanimous", "solo"] as const).map((t) => (
              <TraitIcon key={t} trait={t} size={20} />
            ))}{" "}
            만장일치, 단독픽, AI 창고 6곳 = AI 서비스별 언급 수 차이
          </li>
          <li>소문 부스터 = 카테고리에서 AI가 가장 많이 인용한 출처</li>
        </ul>
        <p className="text-fg/75">{DISCLAIMER}</p>
        <p className="text-fg/75">{GAME_VALUE_NOTE}</p>
        <p className="text-fg/75">지역 순위는 동네 사업자 이름을 &quot;훔치는&quot; 표현이 부정적으로 보일 수 있어 쓰지 않습니다.</p>
      </section>

      <section className="mt-6 text-[15px]">
        <h2 className="text-lg font-bold text-fg">게임에 쓰는 카테고리 16개</h2>
        <ul className="mt-2 grid grid-cols-2 gap-1 text-sm">
          {GAME_CATEGORIES.map((c) => (
            <li key={c.key}>
              <a className="flex min-h-11 items-center gap-1.5 underline underline-offset-2" href={genrankCategoryUrl(c.key)} target="_blank" rel="noopener">
                <CategoryIcon category={c.key} color={c.color} size={30} />
                {c.label}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 space-y-2 text-[15px] leading-relaxed">
        <h2 className="text-lg font-bold text-fg">AI 도구 사용 공개</h2>
        <p>
          방향, 데이터 사용 원칙, 보안 규칙은 개발자가 정했습니다. 기획안 초안 작성과 수치 검토, 코드 작성과 테스트에는 AI를 썼고, 코드는 Anthropic의 Claude Code로 만들었습니다. 자세한 범위는 저장소 README에 적었습니다.
        </p>
        <h2 className="pt-2 text-lg font-bold text-fg">에셋 출처</h2>
        <p>캐릭터, 아이콘, 내 가게의 제목 글자는 모두 SVG로 직접 그렸습니다. 글꼴은 Pretendard와 Bagel Fat One(둘 다 SIL Open Font License)입니다. 효과음은 Web Audio로 직접 합성해 외부 음원이 없습니다. 브랜드 로고는 쓰지 않습니다.</p>
        <h2 className="pt-2 text-lg font-bold text-fg">개인정보</h2>
        <p>가입 없이 익명으로 시작합니다. 내 가게와 파티는 같은 기기인지 알아보려고 쿠키를 하나씩 저장합니다. 채팅, 결제, 광고가 없습니다.</p>
        <p>파티에서는 자리 이름, 날짜, 부를 이름을 서버에 저장합니다. 적은 선물 이름은 저장하지 않고, 겹쳤는지 견줄 때만 쓰는 되돌릴 수 없는 표시로 바꿉니다. 선물 주는 날에서 30일이 지난 파티는 지웁니다. 날짜가 없으면 만든 날부터 셉니다.</p>
        <p>내가 연 파티 목록과 내가 적은 선물은 이 기기의 브라우저에만 남습니다.</p>
      </section>
    </main>
  );
}
