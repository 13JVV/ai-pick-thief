// 선물 화면 링크 미리보기: 같은 상자를 든 두 손님과 직접 센 비율
import { ImageResponse } from "next/og";
import { Box } from "@/app/gift/BoxArt";
import { GuestFace } from "@/app/party/Guest";
import { clashOdds, giftDef, topBox } from "../gift.ts";
import { OG_SIZE } from "./og-card";
import { koreanFont } from "./og-font";
import { loadAnswers } from "./snapshot-service";

export async function giftCard({ slug, invite }: { slug?: string; invite?: string } = {}) {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { now } = await loadAnswers().catch(() => ({ now: null }));
  const asks = (now?.gifts ?? []).filter((a) => !slug || a.slug === slug);
  const sum = asks.map(clashOdds).reduce((a, b) => ({ clash: a.clash + b.clash, all: a.all + b.all }), { clash: 0, all: 0 });
  const top = slug && asks[0] ? topBox(asks[0]) : null;
  const pic = (el: React.ReactElement) => `data:image/svg+xml;base64,${Buffer.from(renderToStaticMarkup(el).replace(/^<svg /, '<svg xmlns="http://www.w3.org/2000/svg" ')).toString("base64")}`;
  const text = invite
    ? { a: `${invite} 선물,`, b: "겹치는지 보러 와", c: "뭘 샀는지는 비밀이에요", d: "겹쳤는지만 알려 줘요" }
    : {
        a: slug ? `${giftDef(slug).label} 선물,` : "이 선물,",
        b: slug ? "겹칠까?" : "AI가 골랐지?",
        c: top && top.n > 1 ? `AI ${top.of}곳 중 ${top.n}곳이 같은 상품` : "셋이 따로 AI한테 물어도",
        d: sum.all ? (slug ? `셋이 물으면 ${sum.all}가지 중 ${sum.clash}가지가 겹쳐요` : `100번 중 ${Math.round((sum.clash / sum.all) * 100)}번은 겹쳐요`) : "내 선물을 넣어 보세요",
      };
  const foot = now ? `${now.weekLabel} AI 추천 기준, 출처: GenRank.com` : "출처: GenRank.com";
  const brand = "AI 픽 도둑";
  const font = await koreanFont(Object.values(text).join("") + foot + brand);
  const guest = (n: number, left: number, up: number) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", position: "absolute", left, top: 150 + up, width: 230 }}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={pic(<GuestFace n={n} size={200} />)} width={200} height={206} />
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={pic(<Box tone={6} />)} width={210} height={184} style={{ marginTop: -36 }} />
    </div>
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#ffd77d", color: "#33231f", fontFamily: "KR" }}>
        {guest(1, 710, 0)}
        {guest(0, 935, 26)}
        <div style={{ display: "flex", flexDirection: "column", padding: "70px 0 0 60px" }}>
          <div style={{ fontSize: 72, lineHeight: 1.2 }}>{text.a}</div>
          <div style={{ fontSize: 72, lineHeight: 1.2 }}>{text.b}</div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 40, padding: "22px 30px", background: "#fffdf8", border: "5px solid #33231f", borderRadius: 26, fontSize: slug ? 31 : 38, lineHeight: 1.4, alignSelf: "flex-start" }}>
            <div>{text.c}</div>
            <div style={{ color: "#b8461f" }}>{text.d}</div>
          </div>
        </div>
        <div style={{ display: "flex", position: "absolute", left: 0, bottom: 0, width: 1200, height: 74, justifyContent: "space-between", alignItems: "center", background: "#33231f", color: "#fff6ea", padding: "0 60px" }}>
          <div style={{ fontSize: 25 }}>{foot}</div>
          <div style={{ fontSize: 33, color: "#ffb08a" }}>{brand}</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: [{ name: "KR", data: font, weight: 900, style: "normal" }], headers: { "Cache-Control": now ? "public, max-age=300, s-maxage=3600" : "no-store" } },
  );
}
