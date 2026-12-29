// 링크 미리보기 카드: 매대 위에 물건 3~4개. 화면마다 제목과 물건만 바꿔 쓴다.
import { ImageResponse } from "next/og";
import type { Rarity } from "../economy/constants.ts";
import { GAME_CATEGORIES } from "../genrank/config.ts";
import { mascotDataUrl } from "./mascot-svg";
import { koreanFont } from "./og-font";

export const OG_SIZE = { width: 1200, height: 630 };

export interface OgGoods {
  cat: string;
  name: string;
  /** 이름 아래 한 줄. 예: "24번 중 10번" */
  label: string;
  rarity?: Rarity;
}

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export async function ogCard({ title, sub, goods, cta, weekLabel }: { title: string; sub: string; goods: OgGoods[]; cta: string; weekLabel: string | null }) {
  const items = await Promise.all(
    goods.slice(0, 4).map(async (g) => ({
      ...g,
      name: cut(g.name, 11),
      art: await mascotDataUrl({ category: g.cat, name: g.name, color: GAME_CATEGORIES.find((c) => c.key === g.cat)?.color ?? "#ff8d6a", rarity: g.rarity ?? "common", size: 200 }),
    })),
  );
  const head = cut(title, 34);
  const foot = `${weekLabel ? `${weekLabel} AI 추천 기준, ` : ""}출처: GenRank.com`;
  const brand = "AI 픽 도둑";
  const font = await koreanFont([head, sub, cta, foot, brand, ...items.flatMap((t) => [t.name, t.label])].join(""));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#fff6ea", color: "#33231f", fontFamily: "KR" }}>
        <div style={{ display: "flex", height: 46, borderBottom: "5px solid #33231f" }}>
          {Array.from({ length: 20 }, (_, i) => (
            <div key={i} style={{ width: 60, height: "100%", background: i % 2 ? "#fff8ee" : "#ff8d6a" }} />
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", padding: "26px 56px 0" }}>
          <div style={{ fontSize: head.length > 18 ? 54 : 72, lineHeight: 1.15 }}>{head}</div>
          <div style={{ fontSize: 30, marginTop: 8, color: "#6f4a3c" }}>{cut(sub, 44)}</div>
        </div>
        <div style={{ display: "flex", marginTop: "auto", padding: "0 40px", borderBottom: "14px solid #c98a55" }}>
          {items.map((t, i) => (
            <div key={i} style={{ display: "flex", flex: 1, flexDirection: "column", alignItems: "center" }}>
              <div style={{ fontSize: 31 }}>{t.name}</div>
              <div style={{ fontSize: 25, color: "#b8461f" }}>{t.label}</div>
              {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
              <img src={t.art} width={196} height={196} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#33231f", color: "#fff6ea", padding: "14px 56px 16px" }}>
          <div style={{ fontSize: 24 }}>{foot}</div>
          <div style={{ fontSize: 32, color: "#ffb08a" }}>{`${brand}, ${cta}`}</div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: font ? [{ name: "KR", data: font, weight: 900, style: "normal" }] : [],
      // 주가 바뀌면 그림도 바뀌어야 하므로 기본값(1년 고정 캐시)을 쓰지 않는다. 데이터를 못 읽은 카드는 캐시하지 않는다
      headers: { "Cache-Control": weekLabel ? "public, max-age=300, s-maxage=3600" : "no-store" },
    },
  );
}
