// 조각 재기 링크 미리보기: 입을 벌린 아기와 500원 동전, 그리고 직접 센 숫자
import { ImageResponse } from "next/og";
import { BabyFace } from "@/app/_hole/Baby";
import { HOLE_MM, RULERS, sizeFact } from "../hole.ts";
import { OG_SIZE } from "./og-card";
import { koreanFont } from "./og-font";
import { loadAnswers } from "./snapshot-service";

const R = 118;

export async function holeCard() {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { now } = await loadAnswers().catch(() => ({ now: null }));
  const f = sizeFact(now);
  const face = renderToStaticMarkup(<BabyFace r={R} worried />).replace(/^<svg /, '<svg xmlns="http://www.w3.org/2000/svg" ');
  const art = `data:image/svg+xml;base64,${Buffer.from(face).toString("base64")}`;
  const coin = (R * 2 * RULERS.coin.mm) / HOLE_MM.part;
  const text = {
    a: "이 장난감,",
    b: "아기 입에 들어갈까?",
    c: `조심하라는 AI 답 ${f.warned}개`,
    d: `크기를 알려 준 답 ${f.sized}개`,
    foot: `${f.weekLabel} AI 답 ${f.answers}개를 센 값, 출처: GenRank.com`,
    brand: "AI 픽 도둑",
  };
  const font = await koreanFont(Object.values(text).join("") + "500");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#ffb8a4", color: "#33231f", fontFamily: "KR" }}>
        <div style={{ display: "flex", position: "absolute", left: 885 - 260, top: 330 - 360 }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img src={art} width={520} height={720} />
        </div>
        <div style={{ display: "flex", position: "absolute", left: 885 - R - 11, top: 330 - R - 11, width: R * 2 + 22, height: R * 2 + 22, borderRadius: 999, background: "#1d0f0d", border: "11px solid #ee7f70", alignItems: "center", justifyContent: "center" }}>
          <div style={{ display: "flex", width: coin, height: coin, borderRadius: 999, background: "#d3d6d8", border: "5px solid #f4f5f6", alignItems: "center", justifyContent: "center", fontSize: 58 }}>500</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", padding: "64px 0 0 60px" }}>
          <div style={{ fontSize: 60, lineHeight: 1.2 }}>{text.a}</div>
          <div style={{ fontSize: 60, lineHeight: 1.2 }}>{text.b}</div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 44, padding: "24px 30px", background: "#fffdf8", border: "5px solid #33231f", borderRadius: 26, fontSize: 38, lineHeight: 1.4 }}>
            <div>{text.c}</div>
            <div style={{ color: "#b8461f" }}>{text.d}</div>
          </div>
        </div>
        <div style={{ display: "flex", position: "absolute", left: 0, bottom: 0, width: 1200, height: 74, justifyContent: "space-between", alignItems: "center", background: "#33231f", color: "#fff6ea", padding: "0 60px" }}>
          <div style={{ fontSize: 25 }}>{text.foot}</div>
          <div style={{ fontSize: 33, color: "#ffb08a" }}>{text.brand}</div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [{ name: "KR", data: font, weight: 900, style: "normal" }],
      headers: { "Cache-Control": now ? "public, max-age=300, s-maxage=3600" : "no-store" },
    },
  );
}
