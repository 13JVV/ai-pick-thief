// 떠보기 링크 미리보기: 진열장 앞에 온 도둑. 받을 사람이 받는 그림에는 떠보는 중이라는 말을 넣지 않는다.
import { ImageResponse } from "next/og";
import { Thief } from "@/app/_components/Thief";
import { GiftArt, tones } from "@/app/keep/GiftArt";
import { KIND, SIZE, aiPicks, kindPicks, type Art } from "../keep.ts";
import { OG_SIZE } from "./og-card";
import { koreanFont } from "./og-font";
import { loadAnswers } from "./snapshot-service";

const ANY: Art[] = ["wallet", "ginseng", "tumbler", "scarf", "bread", "sweets"];

export async function keepCard({ kind, room }: { kind?: string; room?: boolean } = {}) {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { now } = await loadAnswers().catch(() => ({ now: null }));
  const gifts = now?.gifts ?? [];
  const ask = kind && gifts.find((g) => g.slug === kind);
  const picks = room ? [] : ask ? kindPicks(ask, SIZE) : aiPicks(gifts, "엄마", SIZE);
  const cells = Array.from({ length: SIZE }, (_, i) => ({ art: picks[i]?.art ?? (kind ? KIND[kind].art : ANY[i]), name: picks[i]?.name ?? "" }));
  const tone = tones(cells);
  const pic = (el: React.ReactElement) => `data:image/svg+xml;base64,${Buffer.from(renderToStaticMarkup(el).replace(/^<svg /, '<svg xmlns="http://www.w3.org/2000/svg" ')).toString("base64")}`;
  const text = room
    ? { a: "하나만", b: "지켜!", c: "선물 도둑이 왔어요", d: "덜 아까운 것부터 내주세요" }
    : { a: kind ? `${KIND[kind].noun},` : "하나만", b: kind ? "하나만 지켜!" : "지켜!", c: "받고 싶은 선물,", d: "안 묻고 알아내기" };
  const foot = now ? `${now.weekLabel} AI 추천 기준, 출처: GenRank.com` : "출처: GenRank.com";
  const brand = "AI 픽 도둑";
  const font = await koreanFont(Object.values(text).join("") + foot + brand + cells.map((c) => c.name).join(""));
  const big = kind ? 76 : 104;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#ffd9bd", color: "#33231f", fontFamily: "KR" }}>
        <div style={{ display: "flex", flexDirection: "column", padding: "52px 0 0 60px", width: 540 }}>
          <div style={{ fontSize: big, lineHeight: 1.12 }}>{text.a}</div>
          <div style={{ fontSize: big, lineHeight: 1.12 }}>{text.b}</div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 22, fontSize: 36, lineHeight: 1.35 }}>
            <div>{text.c}</div>
            <div style={{ color: "#a83a19" }}>{text.d}</div>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={pic(<Thief size={150} />)} width={150} height={177} style={{ position: "absolute", left: 455, top: 385 }} />
        <div style={{ display: "flex", flexWrap: "wrap", position: "absolute", left: 620, top: 40, width: 530, height: 478, padding: 12, background: "#c8663f", border: "6px solid #33231f", borderRadius: 20 }}>
          {cells.map((c, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 152, height: 206, margin: 5, padding: 6, background: "#fff6e6", border: "4px solid #33231f", borderRadius: 8 }}>
              {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
              <img src={pic(<GiftArt art={c.art} tone={tone[i]} size={108} />)} width={108} height={108} />
              {c.name && <div style={{ display: "flex", marginTop: 12, height: 56, alignItems: "center", textAlign: "center", fontSize: 21, lineHeight: 1.25, wordBreak: "keep-all" }}>{c.name}</div>}
            </div>
          ))}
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
