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
          <b>하나만 지켜!</b>에 나오는 선물은 이번 주에 AI 6곳이 종류마다 맨 앞에 가장 많이 추천한 상품입니다. 종류별 화면에서는 답에서 많이 말한 차례로 여섯 개를 놓습니다. 주는 사람에게 되물은 답은 &quot;알려주시면&quot;, &quot;말씀해 주세요&quot; 같은 말끝으로 세고, 받을 사람에게 물어보라고 한 답은 &quot;물어보세요&quot;, &quot;여쭤보세요&quot;, &quot;직접 고르게&quot; 같은 말로 셉니다.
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
        <p>가입 없이 익명으로 시작합니다. 내 가게와 떠보기는 같은 기기인지 알아보려고 쿠키를 하나씩 저장합니다. 채팅, 결제, 광고가 없습니다.</p>
        <p>떠보기를 만들면 받을 사람(엄마, 아빠, 친구 중 하나), 숨긴 선물 이름, 내준 순서, 숨긴 기기의 번호를 서버에 저장합니다. 받을 사람이 고르는 동안에는 지금까지 내준 칸도 저장해 숨긴 사람 화면에 바로 보여 주며, 확정하지 않고 닫아도 2주까지 남습니다. 2주가 지나면 열 수 없고, 다음 데이터 갱신 때 지웁니다. 받을 사람에게는 AI 추천과 보낸 사람이 고른 선물이 섞여 있다는 것을 보내기 전에 알리고, 고르는 순서가 보낸 쪽에 바로 보인다는 것은 고르기 전에 알립니다.</p>
        <p>첫 화면과 떠보기에서 무엇을 지켰는지는 이름 없이 개수만 세고, 20명이 넘으면 이번 주 발견에 보여 줍니다. 한 사람을 두 번 세지 않으려고 되돌릴 수 없는 짧은 표시를 함께 두고, 1년 뒤에 지웁니다. 내가 숨긴 선물 목록은 이 기기의 브라우저에만 남습니다.</p>
        <p>생신이나 생일의 월과 일은 이 기기의 브라우저에만 적어 둡니다. 휴대폰 달력에 담기를 누르면 달력 파일을 만들려고 요청 주소에 넣어 서버로 보내고, 데이터베이스에는 저장하지 않습니다. 배포 서비스의 접속 기록에는 요청 주소가 남을 수 있습니다. 구글 달력을 고르면 받을 사람(엄마, 아빠, 친구 중 하나)과 알림 날짜가 구글로 전달됩니다. 태어난 해는 묻지 않습니다.</p>
      </section>
    </main>
  );
}
