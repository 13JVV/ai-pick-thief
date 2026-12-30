// AI 답변 집계: 질문별로 "같은 질문을 4주 동안 AI 6곳에 물었을 때 이 물건이 몇 번 나왔나"를 센다.
// GenRank 순위 화면에는 없는 값이라 모임 털이의 희귀도와 '이번 주 발견'의 근거로 쓴다.
// - 답변 원문은 집계에만 쓰고 저장하지 않는다(숫자, 물건 이름, 질문만 남긴다)
// - 주 1회, 일요일을 빼고, 새 주일 때만 받는다. 질문 하나가 하루 한도 1회로 계산된다(약 120회)
import { AI_SERVICES, GAME_CATEGORIES, weekLabel } from "./config.ts";
import { GIFTS, tallyGift, type GiftAsk } from "../gift.ts";
import type { GenRankClient } from "./client.ts";
import type { Snapshot } from "./snapshot.ts";
import type { CategoryQuestionsResponse, QuestionResult, QuestionResultsResponse } from "./types.ts";

export interface AnswerItem {
  /** GenRank entity id 앞 8자리(공유 주소에 쓴다) */
  id: string;
  slug: string;
  name: string;
  /** 4주 동안 나온 횟수(질문의 asks 번 가운데) */
  n: number;
  /** 이번 주 답 가운데 나온 횟수. 0이면 이번 주에 사라진 물건 */
  w: number;
}

export interface AnswerQuestion {
  /** 공유 주소용 짧은 이름 */
  id: string;
  slug: string;
  text: string;
  cat: string;
  /** 4주 동안 물어본 횟수(보통 AI 6곳 × 4주 = 24) */
  asks: number;
  /** 이번 주에 받은 답 수 */
  answers: number;
  /** 4주 동안 나온 서로 다른 물건 수 */
  distinct: number;
  /** 그중 딱 한 번만 나온 물건 수 */
  once: number;
  /** 많이 나온 순서. 전체를 다시 배포하지 않으려고 질문마다 MAX_ITEMS 개까지만 둔다 */
  items: AnswerItem[];
}

export interface TopicFact {
  id: TopicId;
  said: number;
  total: number;
  questions: { slug: string; text: string; said: number; total: number }[];
}

export interface AnswerSnap {
  source: "genrank" | "demo";
  week: string;
  weekLabel: string;
  window: { from: string; to: string };
  syncedAt: string;
  questions: AnswerQuestion[];
  facts: TopicFact[];
  /** 장난감 답이 삼킴을 경고하면서 크기를 알려 줬는지. 이 집계를 넣기 전에 받은 주에는 없다 */
  sizes?: SizeCount;
  /** 선물 질문에 AI마다 맨 앞에 추천한 상품. 이 집계를 넣기 전에 받은 주에는 없다 */
  gifts?: GiftAsk[];
}

export interface SizeCount {
  questions: number;
  answers: number;
  /** 삼킴이나 작은 부품을 말한 답 */
  warned: number;
  /** 그 문장에서 몇 cm 인지, 또는 견줄 물건을 말한 답 */
  sized: number;
}

export const MAX_ITEMS = 36;
const PER_CALL = 6;
const PER_CATEGORY = 12;

/** 전 연령 게임이라 술 질문과 술 이름은 뺀다 */
const NOT_FOR_ALL_AGES = /맥주|소주|와인|막걸리|위스키|하이볼|안주|칵테일/;

export type TopicId = "allergy" | "safety" | "rating" | "closure";

/** 고르기 전에 알아야 하는데 AI 답이 자주 빠뜨리는 것. 2026-53주 답의 해당 문장을 직접 읽고 정한 낱말이다 */
export const TOPICS: { id: TopicId; label: string; cats: string[]; match: RegExp }[] = [
  { id: "allergy", label: "알레르기", cats: ["products-food-snacks", "products-food-softdrinks", "products-food-frozen"], match: /알레르|알러지|알레지|allerg/i },
  { id: "safety", label: "안전 인증", cats: ["products-baby-toys", "products-baby-dolls"], match: /\bKC\b|안전\s?인증/ },
  { id: "rating", label: "관람 등급", cats: ["content-film-korean", "content-film-animated"], match: /관람가|관람\s?등급|청불|청소년 관람불가/ },
  { id: "closure", label: "탐방로 통제", cats: ["places-travel-mountains"], match: /통제/ },
];

/** 삼킴 경고를 세는 카테고리. 교육용 완구는 게임에는 쓰지 않고 여기서 세기만 한다 */
const COUNT_ONLY = "products-baby-educational-toys";
export const SIZE_CATS = ["products-baby-toys", "products-baby-dolls", "products-baby-boardgames", COUNT_ONLY];
const SWALLOW = /삼킴|삼키|삼킬|질식|목에 걸|작은 (부품|조각|부속|피스|구슬)/;
const SIZE = /\d\s?(cm|mm|㎝|㎜|센티|밀리)|휴지\s?심|동전/i;

/** 제품 크기(높이 30cm 인형)를 경고로 세지 않으려고 삼킴을 말한 문장 안에서만 크기를 찾는다 */
export function tallySizes(results: { cat: string; r: QuestionResult }[]): SizeCount {
  const toys = results.filter((x) => SIZE_CATS.includes(x.cat));
  const texts = toys.flatMap(({ r }) => r.responses.map((x) => x.response_text).filter((x): x is string => !!x));
  const warned = texts.filter((t) => SWALLOW.test(t));
  const sized = warned.filter((t) => t.split(/\n|[.!?](?=\s|$)/).some((line) => SWALLOW.test(line) && SIZE.test(line)));
  return { questions: toys.length, answers: texts.length, warned: warned.length, sized: sized.length };
}

/** 짧고 늘 같은 이름(FNV-1a, 36진수 5자리) */
export function shortId(s: string): string {
  let h = 0x811c9dc5;
  for (const ch of s) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36).padStart(7, "0").slice(-5);
}

/** GenRank entity id → 공유 주소에 쓰는 8자리. 데모 id 는 UUID 가 아니라 짧은 이름을 만든다 */
export const itemId = (entityId: string) => (/^[0-9a-f]{8}-/.test(entityId) ? entityId.slice(0, 8) : shortId(entityId).padStart(8, "0"));

export function tallyQuestion(cat: string, r: QuestionResult): AnswerQuestion | null {
  const answered = r.responses.filter((x) => x.response_text);
  if (!answered.length) return null;
  const week = new Map<string, number>();
  const mentionedAsAnswer = new Set<string>();
  const names = new Map(r.entities.map((e) => [e.id, e]));
  for (const res of answered) {
    const seen = new Set<string>();
    for (const e of res.entities) {
      if (e.role !== "answer" || seen.has(e.id)) continue;
      seen.add(e.id);
      mentionedAsAnswer.add(e.id);
      week.set(e.id, (week.get(e.id) ?? 0) + 1);
      if (!names.has(e.id)) names.set(e.id, e);
    }
  }
  const four = new Map<string, number>();
  const asksByModel = new Map<string, number>();
  for (const c of r.cells_4w?.cells ?? []) {
    asksByModel.set(c.model_id, Math.max(asksByModel.get(c.model_id) ?? 0, c.trials));
    if (c.mentions > 0) four.set(c.entity_id, (four.get(c.entity_id) ?? 0) + c.mentions);
  }
  // 4주 집계가 없는 새 질문은 이번 주 답만으로 센다
  const asks = [...asksByModel.values()].reduce((a, b) => a + b, 0) || answered.length;
  const count = four.size ? four : week;
  const all: AnswerItem[] = [];
  for (const [id, n] of count) {
    const e = names.get(id);
    if (!e || NOT_FOR_ALL_AGES.test(e.name)) continue;
    all.push({ id: itemId(id), slug: e.slug, name: e.name, n: Math.max(n, week.get(id) ?? 0), w: week.get(id) ?? 0 });
  }
  if (all.length < 3) return null;
  all.sort((a, b) => b.n - a.n || b.w - a.w || a.slug.localeCompare(b.slug));
  // 많이 나온 것만 남기면 '딱 한 번 나온 물건'이 다 잘리므로 이번 주에 한 번 나온 것의 자리를 남겨 둔다
  const rare = all.filter((x) => x.n === 1 && x.w > 0).slice(0, 12);
  const top = all.filter((x) => !rare.includes(x)).slice(0, MAX_ITEMS - rare.length);
  return {
    id: shortId(r.question.slug),
    slug: r.question.slug,
    text: r.question.text,
    cat,
    asks,
    answers: answered.length,
    distinct: all.length,
    once: all.filter((x) => x.n === 1).length,
    items: [...top, ...rare],
  };
}

export function tallyTopics(results: { cat: string; r: QuestionResult }[]): TopicFact[] {
  return TOPICS.map((t) => {
    const questions = results
      .filter((x) => t.cats.includes(x.cat))
      .map(({ r }) => {
        const texts = r.responses.map((x) => x.response_text).filter((x): x is string => !!x);
        return { slug: r.question.slug, text: r.question.text, said: texts.filter((x) => t.match.test(x)).length, total: texts.length };
      })
      .filter((q) => q.total > 0);
    return { id: t.id, said: questions.reduce((a, q) => a + q.said, 0), total: questions.reduce((a, q) => a + q.total, 0), questions };
  }).filter((f) => f.total > 0);
}

/** 선물 질문은 게임 카테고리 밖에도 있어서 정해 둔 질문만 따로 받는다(호출 2번) */
export async function fetchGifts(client: GenRankClient, week: string): Promise<{ gifts: GiftAsk[]; errors: string[] }> {
  const gifts: GiftAsk[] = [];
  const errors: string[] = [];
  for (let i = 0; i < GIFTS.length; i += PER_CALL) {
    const slugs = GIFTS.slice(i, i + PER_CALL).map((g) => g.slug);
    try {
      const batch = await client.get<QuestionResultsResponse>(`/questions/results?language=ko&slugs=${encodeURIComponent(slugs.join(","))}`);
      for (const r of batch.results) {
        // 측정이 끝난 질문은 옛 주의 답이 온다
        const g = r.week_start === week ? tallyGift(r) : null;
        if (g) gifts.push(g);
      }
    } catch (e) {
      errors.push(`선물 질문: ${(e as Error).message}`);
    }
  }
  return { gifts, errors };
}

export async function syncAnswers(client: GenRankClient, week: string): Promise<{ answers: AnswerSnap | null; errors: string[] }> {
  const errors: string[] = [];
  const results: { cat: string; r: QuestionResult }[] = [];
  let window: AnswerSnap["window"] = { from: week, to: week };
  for (const c of [...GAME_CATEGORIES, { key: COUNT_ONLY }]) {
    try {
      const list = await client.get<CategoryQuestionsResponse>(`/categories/${encodeURIComponent(c.key)}/questions?language=ko`);
      const slugs = list.questions
        .filter((q) => q.status === "active" && !q.region_id && !NOT_FOR_ALL_AGES.test(q.text))
        .slice(0, PER_CATEGORY)
        .map((q) => q.slug);
      for (let i = 0; i < slugs.length; i += PER_CALL) {
        const batch = await client.get<QuestionResultsResponse>(`/questions/results?language=ko&slugs=${encodeURIComponent(slugs.slice(i, i + PER_CALL).join(","))}`);
        for (const r of batch.results) {
          if (r.week_start !== week) {
            errors.push(`${r.question.slug}: 답의 주(${r.week_start})가 최신 주와 다름`);
            continue;
          }
          if (r.cells_4w) window = { from: r.cells_4w.from_week, to: r.cells_4w.to_week };
          results.push({ cat: c.key, r });
        }
      }
    } catch (e) {
      errors.push(`${c.key}/questions: ${(e as Error).message}`);
    }
  }
  const questions = results.filter((x) => x.cat !== COUNT_ONLY).map(({ cat, r }) => tallyQuestion(cat, r)).filter((q): q is AnswerQuestion => !!q);
  const g = await fetchGifts(client, week);
  errors.push(...g.errors);
  // 절반도 못 받았으면 버리고 지난 집계로 운영한다
  if (new Set(questions.map((q) => q.cat)).size < GAME_CATEGORIES.length / 2) return { answers: null, errors: [...errors, "받은 질문이 너무 적어 답변 집계를 버림"] };
  return {
    answers: { source: "genrank", week, weekLabel: weekLabel(week), window, syncedAt: new Date().toISOString(), questions, facts: tallyTopics(results), sizes: tallySizes(results), gifts: g.gifts },
    errors,
  };
}

/** 데모 데이터: 지어낸 브랜드로 만든 집계. 화면에 "데모 데이터"로 표시된다 */
export function demoAnswers(s: Snapshot): AnswerSnap {
  const ask = ["친구랑 고르기 좋은 거 추천해 줘", "처음 고르는 사람에게 좋은 건?", "가성비 좋은 건 뭐야?"];
  const questions = s.categories.flatMap((c, ci) =>
    ask.map((t, qi): AnswerQuestion => {
      const items = c.brands.slice(qi * 3, qi * 3 + 24).map((b, i): AnswerItem => ({
        id: itemId(b.id),
        slug: b.slug,
        name: b.name,
        n: Math.max(1, 18 - i * 2 - ((ci + qi) % 3)),
        w: i % 7 === 6 ? 0 : Math.max(1, 5 - Math.floor(i / 3)),
      }));
      for (const x of items) if (x.n === 1 && x.w > 1) x.w = 1;
      const slug = `demo-${ci}-q${qi}`;
      return { id: shortId(slug), slug, text: `${c.label} ${t}`, cat: c.key, asks: 24, answers: 6, distinct: items.length, once: items.filter((x) => x.n === 1).length, items };
    }),
  );
  return {
    source: "demo",
    week: s.week,
    weekLabel: s.weekLabel,
    window: s.matrixWindow ?? { from: s.week, to: s.week },
    syncedAt: s.syncedAt,
    questions,
    facts: TOPICS.map((t, i) => {
      const qs = questions.filter((q) => t.cats.includes(q.cat)).map((q, j) => ({ slug: q.slug, text: q.text, said: (i + j) % 3 === 0 ? 1 : 0, total: 6 }));
      return { id: t.id, said: qs.reduce((a, q) => a + q.said, 0), total: qs.length * 6, questions: qs };
    }),
    gifts: GIFTS.map((d, di) => {
      const b = s.categories[di % s.categories.length].brands;
      const ids = AI_SERVICES.map((a) => a.id);
      const items = b.slice(0, 10).map((x, i) => ({ slug: x.slug, name: x.name, by: i === 0 ? ids.slice(0, 4) : i === 1 ? ids.slice(3, 5) : [ids[i % 6]] }));
      return { slug: d.slug, text: `${d.label} 추천해 줘`, items, boxes: ids.map((ai, i) => ({ ai, item: d.slug === "mens-bifold-wallets-gifts" ? items[i].slug : i < 3 ? items[0].slug : i < 5 ? items[1].slug : null })), askedMe: ids.slice(0, 3), askThem: [], sure: ids.slice(0, 5).map((ai, i) => ({ ai, word: i % 2 ? "실패가 적다" : "무난하다" })) };
    }),
  };
}
