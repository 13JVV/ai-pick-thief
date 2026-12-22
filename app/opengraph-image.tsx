// 첫 화면 링크 미리보기: 이번 주 AI 추천 1위 브랜드 캐릭터 3개. 스냅숏이 바뀌면 그림도 바뀐다.
import { ImageResponse } from "next/og";
import { RARITY } from "@/lib/economy/constants";
import { mascotDataUrl } from "@/lib/server/mascot-svg";
import { koreanFont } from "@/lib/server/og-font";
import { loadSnapshot } from "@/lib/server/snapshot-service";

export const alt = "AI 픽 도둑: AI 6곳이 이번 주 추천한 브랜드를 훔쳐 내 가게를 키우는 게임";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export default async function OG() {
  // DB 를 못 읽어도 제목 카드는 나오게 한다
  const { snap } = await loadSnapshot().catch(() => ({ snap: null }));
  const firsts = (snap?.categories ?? []).filter((c) => c.brands[0]).map((c) => ({ c, b: c.brands[0] }));
  // 첫 화면과 같은 기준: 특성이 있는 1위를 먼저
  const top = await Promise.all(
    [...firsts.filter((x) => x.b.traits.length), ...firsts.filter((x) => !x.b.traits.length)].slice(0, 3).map(async ({ c, b }) => ({
      name: cut(b.name, 12),
      label: `${c.label} AI 추천 1위`,
      art: await mascotDataUrl({ category: c.key, name: b.name, color: c.color, rarity: "mythic", size: 220 }),
    })),
  );
  const title = "AI 픽 도둑";
  const lines = ["AI 6곳이 이번 주 추천한 브랜드를", "훔쳐 내 가게를 키우는 게임"];
  const cta = "가입 없이 바로 시작";
  const foot = [snap ? `${snap.weekLabel} AI 추천 기준(품질·판매 순위 아님)` : "", "출처: GenRank.com"].filter(Boolean).join(" · ");
  const font = await koreanFont([title, ...lines, cta, foot, ...top.flatMap((t) => [t.name, t.label])].join(""));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "linear-gradient(160deg, #4a3a7a, #241d3e 70%)", color: "white", padding: "40px 56px 32px", fontFamily: "KR" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 92, color: "#fcd34d" }}>{title}</div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", fontSize: 32 }}>
            {lines.map((l) => (
              <div key={l}>{l}</div>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", gap: 24, marginTop: 24 }}>
          {top.map((t) => (
            <div key={t.label} style={{ display: "flex", flex: 1, flexDirection: "column", alignItems: "center", background: "rgba(0,0,0,0.28)", borderRadius: 28, padding: "12px 6px 14px", border: `5px solid ${RARITY.mythic.color}` }}>
              {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
              <img src={t.art} width={200} height={200} />
              <div style={{ fontSize: 32, marginTop: 4 }}>{t.name}</div>
              <div style={{ fontSize: 24, color: "#fcd34d" }}>{t.label}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto" }}>
          <div style={{ fontSize: 22, color: "rgba(255,255,255,0.75)" }}>{foot}</div>
          <div style={{ display: "flex", background: "#fbbf24", color: "#1e1b2e", fontSize: 30, borderRadius: 20, padding: "12px 24px" }}>{cta}</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: font ? [{ name: "KR", data: font, weight: 900, style: "normal" }] : [],
      // 주가 바뀌면 그림도 바뀌어야 하므로 기본값(1년 고정 캐시)을 쓰지 않는다
      // 데이터를 못 읽은 카드는 캐시하지 않는다
      headers: { "Cache-Control": snap ? "public, max-age=300, s-maxage=3600" : "no-store" },
    },
  );
}
