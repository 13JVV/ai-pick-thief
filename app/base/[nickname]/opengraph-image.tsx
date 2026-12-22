// 공유 카드(OG 이미지) "이번 주 내 가게": 상위 브랜드 마스코트 3개, 등급 격자, 이번 주 기록, 이번 주 AI 1위, 측정 주·출처
import { ImageResponse } from "next/og";
import { GAME_CATEGORIES } from "@/lib/genrank/config";
import { RARITY } from "@/lib/economy/constants";
import { publicBase } from "@/lib/server/game";
import { mascotDataUrl } from "@/lib/server/mascot-svg";
import * as fmt from "@/lib/client/format";

export const alt = "AI 픽 도둑 이번 주 내 가게 카드";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

async function koreanFont(text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@900&text=${encodeURIComponent(text)}`)).text();
    const url = css.match(/src: url\((.+?)\) format/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export default async function OG({ params }: { params: Promise<{ nickname: string }> }) {
  const { nickname } = await params;
  const base = await publicBase(decodeURIComponent(nickname)).catch(() => null);
  const title = base ? `${base.nickname}의 가게` : "AI 픽 도둑";
  const sub = base ? `${base.weekLabel} 이번 주 내 가게` : "AI 6곳이 추천한 브랜드를 훔쳐라";
  const top = await Promise.all(
    (base?.top ?? []).map(async (u) => ({
      name: cut(u.name, 10),
      label: RARITY[u.rarity].label,
      color: RARITY[u.rarity].color,
      art: await mascotDataUrl({ category: u.category, name: u.name, color: GAME_CATEGORIES.find((c) => c.key === u.category)?.color, rarity: u.rarity, cosmetic: u.cosmetic, size: 220 }),
    })),
  );
  const stats = base
    ? [
        ["순자산", `${fmt.coins(base.netWorth)}코인`],
        ["주간 세트", `${base.weekSet.got}/${base.weekSet.total}`],
        ["이번 주 털이", `${base.weeklyRaidWins}회`],
        ["신화", `${base.rarities.filter((r) => r === "mythic").length}개`],
      ]
    : [];
  const leader = base?.leader ? `이번 주 ${base.leader.label} AI 추천 1위: ${cut(base.leader.name, 16)}` : "";
  const cta = "털 수 있으면 털어 봐!";
  const foot = `${base?.weekLabel ?? ""} AI 추천 기준(품질·판매 순위 아님) · 출처: GenRank.com`;
  const text = [title, sub, cta, leader, foot, "AI 픽 도둑", ...stats.flat(), ...top.flatMap((t) => [t.name, t.label])].join("");
  const font = await koreanFont([...new Set(text)].join(""));
  const cells = base ? [...base.rarities.map((r) => RARITY[r].color), ...Array.from({ length: Math.max(0, base.slotCount - base.rarities.length) }, () => "")].slice(0, 25) : [];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "linear-gradient(160deg, #4a3a7a, #241d3e 70%)", color: "white", padding: "44px 56px 32px", fontFamily: "KR" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, color: "#fcd34d" }}>
          <div>{sub}</div>
          <div>AI 픽 도둑</div>
        </div>
        <div style={{ fontSize: 68, marginTop: 4 }}>{title}</div>

        <div style={{ display: "flex", marginTop: 20, justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 18 }}>
            {top.map((u, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 214, background: "rgba(0,0,0,0.28)", borderRadius: 26, padding: "14px 6px 12px", border: `5px solid ${u.color}` }}>
                {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
                <img src={u.art} width={170} height={170} />
                <div style={{ fontSize: 24, marginTop: 6 }}>{u.name}</div>
                <div style={{ fontSize: 22, color: u.color }}>{u.label}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", width: 360 }}>
            {stats.map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 28, marginBottom: 6 }}>
                <div style={{ color: "rgba(255,255,255,0.7)" }}>{k}</div>
                <div>{v}</div>
              </div>
            ))}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
              {cells.map((c, i) => {
                const s = cells.length > 15 ? 22 : 34;
                return <div key={i} style={{ width: (360 - 24) / 5, height: s, borderRadius: 8, background: c || "rgba(0,0,0,0.35)" }} />;
              })}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto" }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 22, color: "rgba(255,255,255,0.75)" }}>
            <div>{leader}</div>
            <div style={{ marginTop: 4 }}>{foot}</div>
          </div>
          <div style={{ display: "flex", background: "#fbbf24", color: "#1e1b2e", fontSize: 30, borderRadius: 20, padding: "12px 24px" }}>{cta}</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: font ? [{ name: "KR", data: font, weight: 900, style: "normal" }] : [],
      // 기본값(1년 고정 캐시)이면 가게가 바뀌어도 옛 카드가 나온다
      headers: { "Cache-Control": "public, max-age=60, s-maxage=300" },
    },
  );
}
