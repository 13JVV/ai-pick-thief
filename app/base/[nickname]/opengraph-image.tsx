// 공유 카드(OG 이미지): 내 상위 브랜드 3개, 순자산, 측정 주, 출처 표기
import { ImageResponse } from "next/og";
import { GAME_CATEGORIES } from "@/lib/genrank/config";
import { RARITY } from "@/lib/economy/constants";
import { publicBase } from "@/lib/server/game";
import * as fmt from "@/lib/client/format";

export const alt = "AI 픽 도둑 창고 카드";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function koreanFont(text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@900&text=${encodeURIComponent(text)}`)).text();
    const url = css.match(/src: url\((.+?)\) format/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

export default async function OG({ params }: { params: Promise<{ nickname: string }> }) {
  const { nickname } = await params;
  const base = await publicBase(decodeURIComponent(nickname)).catch(() => null);
  const title = base ? `${base.nickname}의 창고 털어봐!` : "AI 픽 도둑";
  const lines = base?.top.map((u) => `${RARITY[u.rarity].label} ${u.name}`) ?? [];
  const foot = `${base?.weekLabel ?? ""} AI 추천 기준 · 출처: GenRank.com`;
  const worth = base ? `순자산 ${fmt.coins(base.netWorth)}코인` : "";
  const font = await koreanFont(title + lines.join("") + foot + worth + "AI 6곳이 추천한 브랜드를 훔쳐라");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#2a2340", color: "white", padding: 64, fontFamily: "KR" }}>
        <div style={{ fontSize: 34, color: "#fcd34d" }}>AI 6곳이 추천한 브랜드를 훔쳐라 · AI 픽 도둑</div>
        <div style={{ fontSize: 76, marginTop: 12 }}>{title}</div>
        <div style={{ fontSize: 38, marginTop: 8, color: "#d1fae5" }}>{worth}</div>
        <div style={{ display: "flex", gap: 24, marginTop: 36 }}>
          {(base?.top ?? []).map((u, i) => {
            const c = GAME_CATEGORIES.find((x) => x.key === u.category);
            return (
              <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "rgba(255,255,255,0.1)", borderRadius: 28, padding: 20, width: 330, border: `6px solid ${RARITY[u.rarity].color}` }}>
                <div style={{ width: 110, height: 110, borderRadius: 60, background: c?.color ?? "#999", display: "flex" }} />
                <div style={{ fontSize: 30, marginTop: 12, textAlign: "center" }}>{u.name.slice(0, 12)}</div>
                <div style={{ fontSize: 26, color: RARITY[u.rarity].color }}>{RARITY[u.rarity].label}</div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: "auto", fontSize: 26, color: "rgba(255,255,255,0.7)" }}>{foot}</div>
      </div>
    ),
    { ...size, fonts: font ? [{ name: "KR", data: font, weight: 900, style: "normal" }] : [] },
  );
}
