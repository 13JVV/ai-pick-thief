// 아기 입 구멍: 휴대폰 화면에 실제 크기 구멍을 띄워 장난감 조각이 들어가는지 본다.
// 크기 기준은 미국 작은 부품 시험(16 CFR 1501.4)의 원통 지름과 공 시험(16 CFR 1500.18(a)(17))의 구멍 지름이다.
import type { AnswerSnap } from "./genrank/answers.ts";
import { displayName } from "./genrank/names.ts";

export type Shape = "part" | "ball";
export const HOLE_MM: Record<Shape, number> = { part: 31.7, ball: 44.4 };

/** 크기를 맞출 때 화면에 대는 물건. 카드는 ISO/IEC 7810 ID-1 의 짧은 변, 동전은 한국은행 규격 */
export const RULERS = { card: { mm: 53.98, label: "카드" }, coin: { mm: 26.5, label: "500원 동전" } } as const;
export type Ruler = keyof typeof RULERS;

/** 지금 쓰는 동전의 지름(한국은행 현용 주화 규격) */
export const COINS = [
  { won: 500, mm: 26.5, tone: "#d3d6d8" },
  { won: 100, mm: 24, tone: "#dadcde" },
  { won: 50, mm: 21.6, tone: "#e3dcc6" },
  { won: 10, mm: 18, tone: "#dba27c" },
] as const;

// ── 화면 1px 이 몇 mm 인지 ──

/** 맞추기 전 어림값. 휴대폰은 1px 이 대략 0.16mm, 컴퓨터는 CSS 기준인 96dpi */
export const guessScale = (touch: boolean) => (touch ? 0.161 : 25.4 / 96);
const MIN = 0.08;
const MAX = 0.5;
export const okScale = (mm: number) => Number.isFinite(mm) && mm >= MIN && mm <= MAX;
export const toPx = (mm: number, scale: number) => mm / scale;
export const scaleFrom = (ruler: Ruler, px: number) => RULERS[ruler].mm / px;
/** 맞추기 막대의 범위(px). 화면보다 넓게는 못 그린다 */
export const rulerRange = (ruler: Ruler, room: number) => {
  const min = Math.ceil(RULERS[ruler].mm / MAX);
  return { min, max: Math.max(min + 1, Math.min(Math.floor(RULERS[ruler].mm / MIN), Math.floor(room))) };
};

/** 저장한 크기. 브라우저 확대 비율(dpr)이 달라졌으면 1px 의 크기도 달라서 버린다 */
export function parseScale(raw: string | null, dpr: number): number | null {
  try {
    const v = JSON.parse(raw ?? "null") as { mm?: unknown; dpr?: unknown } | null;
    return v && typeof v.mm === "number" && okScale(v.mm) && v.dpr === dpr ? v.mm : null;
  } catch {
    return null;
  }
}

// ── 검사 기록 ──

export interface Check {
  toy: string;
  part: string;
  shape: Shape;
  /** 어느 방향으로든 구멍 안에 다 들어갔나 */
  inside: boolean;
  at: number;
}

export function parseChecks(raw: string | null): Check[] {
  try {
    const v: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(v)) return [];
    return v.filter((c): c is Check => !!c && typeof c.toy === "string" && typeof c.part === "string" && (c.shape === "part" || c.shape === "ball") && typeof c.inside === "boolean" && typeof c.at === "number");
  } catch {
    return [];
  }
}

/** 같은 장난감의 같은 조각을 다시 재면 새 결과로 바꾼다 */
export const addCheck = (list: Check[], c: Check, max = 60): Check[] => [c, ...list.filter((x) => x.toy !== c.toy || x.part !== c.part)].slice(0, max);

export function shareText(list: Check[]): string {
  const bad = list.filter((c) => c.inside);
  return bad.length ? `아기 입에 들어가는 크기예요. 손이 닿지 않는 곳에 치워 주세요.\n${bad.map((c) => `${c.toy}: ${c.part}`).join("\n")}` : "";
}

// ── 검사할 장난감(이번 주 GenRank 답에서) ──

type Kind = "block" | "toy" | "doll" | "game";
const ASKS: { slug: string; kind: Kind; label: string }[] = [
  { slug: "baby-toys-best-educational-blocks", kind: "block", label: "돌 블록" },
  { slug: "baby-toys-best-general", kind: "toy", label: "국민 장난감" },
  { slug: "baby-dolls-best-baby-doll", kind: "doll", label: "애착인형" },
  { slug: "baby-boardgames-best-toddler-boardgames", kind: "game", label: "첫 보드게임" },
  { slug: "baby-toys-best-general-2", kind: "toy", label: "어린이날 선물" },
];

/** 종류마다 먼저 볼 조각 */
export const PARTS: Record<Kind, string[]> = {
  block: ["가장 작은 블록", "떨어진 장식", "그 밖의 조각"],
  toy: ["가장 작은 조각", "건전지 뚜껑", "떨어진 장식", "그 밖의 조각"],
  doll: ["눈이나 단추", "리본", "작은 소품", "그 밖의 조각"],
  game: ["말", "주사위", "토큰", "그 밖의 조각"],
};

/** 구멍 화면에서 재 볼 수 있는 질문과 카테고리 */
export const HOLE_ASKS = ASKS.map((a) => a.slug);
export const TOY_CATS = ["products-baby-toys", "products-baby-dolls", "products-baby-boardgames"];

export interface ToyAsk {
  slug: string;
  /** 고르는 창의 짧은 이름 */
  label: string;
  text: string;
  asks: number;
  kind: Kind;
  toys: { id: string; name: string; n: number }[];
}

export function toysToCheck(a: AnswerSnap, max = 8): ToyAsk[] {
  const real = ASKS.flatMap(({ slug, kind, label }) => {
    const q = a.questions.find((x) => x.slug === slug);
    return q ? [{ q, kind, label }] : [];
  });
  const qs = real.length ? real : a.questions.filter((q) => q.cat === "products-baby-toys").map((q, i) => ({ q, kind: "toy" as Kind, label: `장난감 ${i + 1}` }));
  return qs
    .map(({ q, kind, label }) => ({
      slug: q.slug,
      label,
      text: q.text,
      asks: q.asks,
      kind,
      toys: q.items
        .map((i) => ({ id: i.id, name: displayName(i.name).replace(/(?<=[가-힣]) \([A-Za-z'’ ]+\)$/, ""), n: i.n }))
        .filter((t) => t.n > 1 && t.name.length <= 22)
        .slice(0, max),
    }))
    .filter((q) => q.toys.length > 0);
}

/**
 * 2026-53주 장난감, 교육용 완구, 인형, 보드게임 질문 32개의 답 192개를 2026-12-30에 센 값.
 * GenRank 가 측정을 끝낸(retired) 질문은 옛 주의 답이라 뺀다
 * warned: 삼킴, 삼키, 삼킬, 질식, 목에 걸, 작은 부품/조각/부속/피스/구슬 가운데 하나라도 있는 답
 * sized: 그 27개 가운데 몇 cm 부터 위험한지, 또는 견줄 물건(휴지심, 동전)을 말한 답. 걸린 문장은 직접 읽고 확인했다
 */
export const SIZE_FACT = {
  weekLabel: "2026-53주",
  questions: 32,
  answers: 192,
  warned: 27,
  sized: 0,
} as const;

/** 이번 주에 센 값. 삼킴 집계를 넣기 전에 받은 주라면 직접 확인한 2026-53주 값을 그 주 이름과 함께 쓴다 */
export const sizeFact = (a: AnswerSnap | null) => (a?.sizes ? { weekLabel: a.weekLabel, ...a.sizes } : SIZE_FACT);

/** 2026-53주 답에서 Gemini 와 ChatGPT 가 듀플로를 다르게 말한 질문(직접 읽고 확인) */
export const DUPLO = { weekLabel: "2026-53주", slug: "baby-toys-best-educational-blocks", text: "돌 아기 블록 교구 추천해 줘" };
