// 이번 주 발견과 안내의 링크 미리보기. 발견은 AI마다 갈린 추천을 표로, 안내는 데이터가 화면까지 오는 길을 그린다.
import { ImageResponse } from "next/og";
import { AI_SERVICES } from "../genrank/config.ts";
import { askFact, sureFact } from "../gift.ts";
import { OG_SIZE } from "./og-card";
import { koreanFont } from "./og-font";
import { loadAnswers } from "./snapshot-service";

async function card(head: string[], big: string, note: string, rows: [string, string][]) {
  const { now } = await loadAnswers().catch(() => ({ now: null }));
  const foot = now ? `${now.weekLabel} AI 추천 기준, 출처: GenRank.com` : "출처: GenRank.com";
  const brand = "AI 픽 도둑";
  const font = await koreanFont([...head, big, note, foot, brand, ...rows.flat()].join(""));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#ffd9bd", color: "#33231f", fontFamily: "KR" }}>
        <div style={{ display: "flex", flexDirection: "column", padding: "56px 0 0 60px", width: 590 }}>
          {head.map((t) => (
            <div key={t} style={{ fontSize: 62, lineHeight: 1.2 }}>
              {t}
            </div>
          ))}
          {big && <div style={{ fontSize: 118, lineHeight: 1.1, marginTop: 34, color: "#b3361e" }}>{big}</div>}
          <div style={{ fontSize: 30, lineHeight: 1.35, marginTop: big ? 4 : 30, width: 490, wordBreak: "keep-all" }}>{note}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 640, top: 48, width: 500, background: "#fffefb", border: "6px solid #33231f", borderRadius: 14 }}>
          {rows.map(([a, b], i) => (
            <div key={a} style={{ display: "flex", alignItems: "center", height: 74, padding: "0 24px", borderTop: i ? "3px solid #ead3bf" : "none" }}>
              <div style={{ width: 200, fontSize: 24 }}>{a}</div>
              <div style={{ fontSize: 32 }}>{b}</div>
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

const cut = (s: string) => (s.length > 9 ? `${s.slice(0, 8)}…` : s);

export async function factsCard() {
  const { now } = await loadAnswers().catch(() => ({ now: null }));
  const { best } = sureFact(now?.gifts ?? []);
  const f = askFact(now?.gifts ?? []);
  if (!best) return aboutCard();
  const { ask } = best;
  return card(
    ["똑같이 물었는데", best.kinds === best.of ? "추천이 다 달라요" : `추천이 ${best.kinds}가지예요`],
    `${f.askThem}/${f.all}`,
    "받을 사람에게 물어보라고 한 선물 답",
    ask.boxes.map((b) => [AI_SERVICES.find((a) => a.id === b.ai)!.label, cut(ask.items.find((i) => i.slug === b.item)?.name.replace(/\s*\([^)]*\)/g, "") ?? "없음")]),
  );
}

export const aboutCard = () =>
  card(["AI 답이 게임이", "되기까지"], "", "무엇을 받아 어떻게 세는지, 어떤 AI 도구로 만들었는지 적어 두었어요", [
    ["받는 곳", "GenRank API"],
    ["묻는 AI", "6곳"],
    ["새로 받는 때", "매주 한 번"],
    ["저장하는 것", "센 숫자와 이름"],
    ["화면에서", "선물 떠보기"],
  ]);
