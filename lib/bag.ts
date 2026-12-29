// 모임 털이의 규칙: 모임마다 매대 4칸, 매대마다 GenRank 질문 2개(취향). 한 칸에서 하나씩 훔쳐 보따리를 만든다.
// 보따리는 주소 하나에 전부 들어 있어서(모임, 주, 고른 물건) 저장소 없이 친구에게 보내고 바꿔치기할 수 있다.
import type { AnswerItem, AnswerQuestion, AnswerSnap, TopicId } from "./genrank/answers.ts";
import { displayName, shelfReady } from "./genrank/names.ts";

export interface ShelfDef {
  label: string;
  /** 취향마다 GenRank 질문 하나 */
  asks: { label: string; slug: string }[];
}

export interface Gathering {
  id: string;
  label: string;
  /** 언제 쓰는지 한 문장 */
  moment: string;
  title: string;
  desc: string;
  shelves: ShelfDef[];
}

const SNACK: ShelfDef = { label: "과자", asks: [{ label: "감자칩", slug: "food-snacks-best-general-3" }, { label: "신상 과자", slug: "food-snacks-best-general-2" }] };
const DRINK: ShelfDef = { label: "음료", asks: [{ label: "탄산과 주스", slug: "soft-drinks-juices-ko" }, { label: "제로 음료", slug: "food-softdrinks-best-zero-soda" }] };
const ICE: ShelfDef = { label: "아이스크림", asks: [{ label: "다 같이", slug: "ice-cream-brands-ko" }, { label: "통째로", slug: "food-frozen-best-premium" }] };

export const GATHERINGS: Gathering[] = [
  {
    id: "party",
    label: "친구 집 모임",
    moment: "한 시간 뒤 친구 집에 가는데, 편의점 앞에서 뭘 살지 못 고르고 있을 때",
    title: "친구 집에 뭐 사 가지?",
    desc: "과자, 음료, 아이스크림, 같이 할 게임을 AI 6곳의 실제 답에서 하나씩 훔쳐 장보기 목록을 만들어요.",
    shelves: [SNACK, DRINK, ICE, { label: "같이 할 것", asks: [{ label: "보드게임", slug: "board-games-offer-value-price-ko" }, { label: "콘솔 파티 게임", slug: "gaming-console-best-general" }] }],
  },
  {
    id: "gift",
    label: "조카 선물",
    moment: "이번 주말에 조카를 만나는데, 요즘 아이들이 뭘 좋아하는지 모를 때",
    title: "조카한테 뭐 사 주지?",
    desc: "장난감, 인형, 책, 보드게임을 AI 6곳의 실제 답에서 하나씩 훔쳐 선물 후보를 만들어요.",
    shelves: [
      { label: "장난감", asks: [{ label: "어린이날 선물", slug: "baby-toys-best-general-2" }, { label: "가성비 브랜드", slug: "budget-friendly-toy-brands-ko" }] },
      { label: "인형", asks: [{ label: "캐릭터", slug: "baby-dolls-best-character-figure" }, { label: "봉제인형", slug: "baby-dolls-best-plush-toy-2" }] },
      { label: "책", asks: [{ label: "3~5세 그림책", slug: "books-children-best-general" }, { label: "학습만화", slug: "books-children-best-general-4" }] },
      { label: "보드게임", asks: [{ label: "5세", slug: "baby-boardgames-best-toddler-boardgames-2" }, { label: "초등학생", slug: "baby-boardgames-best-general" }] },
    ],
  },
  {
    id: "movie",
    label: "영화 보는 밤",
    moment: "가족이 다 모인 저녁, 볼 영화를 고르다가 30분이 지났을 때",
    title: "오늘 밤 뭐 보면서 먹지?",
    desc: "볼 영화와 과자, 음료, 아이스크림을 AI 6곳의 실제 답에서 하나씩 훔쳐 한 번에 정해요.",
    shelves: [
      { label: "영화", asks: [{ label: "한국 영화", slug: "film-korean-best-general-6" }, { label: "애니메이션", slug: "animated-movies-all-ages-ko" }] },
      { ...SNACK, asks: [SNACK.asks[1], SNACK.asks[0]] },
      { ...DRINK, asks: [DRINK.asks[1], DRINK.asks[0]] },
      { ...ICE, asks: [ICE.asks[1], ICE.asks[0]] },
    ],
  },
  {
    id: "hike",
    label: "주말 나들이",
    moment: "토요일에 산에 가기로 했는데, 어느 산인지도 도시락도 안 정했을 때",
    title: "주말에 어느 산 갈까?",
    desc: "갈 산과 도시락, 간식, 음료를 AI 6곳의 실제 답에서 하나씩 훔쳐 나들이 준비를 끝내요.",
    shelves: [
      { label: "산", asks: [{ label: "눈꽃 산행", slug: "travel-mountains-best-general-2" }, { label: "처음 가는 산", slug: "mountain-trails-beginners-ko" }] },
      { label: "도시락", asks: [{ label: "도시락집", slug: "lunch-box-franchises" }, { label: "돈까스집", slug: "pork-cutlet-restaurant-franchises" }] },
      { label: "간식", asks: [{ label: "육포", slug: "tender-tasty-jerky" }, { label: "하루 견과", slug: "daily-nut-packs" }] },
      { label: "음료", asks: [{ label: "탄산수", slug: "food-softdrinks-best-sparkling-water" }, { label: "탄산과 주스", slug: "soft-drinks-juices-ko" }] },
    ],
  },
];

export const gatheringById = (id: string) => GATHERINGS.find((g) => g.id === id) ?? null;

// ── 매대 ──

export type Pick = "common" | "split" | "hidden";

export interface Goods {
  id: string;
  slug: string;
  name: string;
  n: number;
  asks: number;
  /** 이번 주 답에 나온 횟수 */
  w: number;
  pick: Pick;
}

export interface AskShelf {
  label: string;
  qid: string;
  slug: string;
  text: string;
  cat: string;
  asks: number;
  distinct: number;
  once: number;
  /** 자주 나온 물건: 세 개씩 바꿔 가며 보여 준다 */
  front: Goods[];
  /** 딱 한 번 나온 물건 */
  corner: Goods[];
}

export interface Shelf {
  label: string;
  asks: AskShelf[];
}

/** 절반 이상 나오면 대세 픽, 한 번이면 숨은 픽, 그 사이는 갈리는 픽 */
export function pickOf(n: number, asks: number): Pick {
  if (n <= 1) return "hidden";
  return n * 2 >= asks ? "common" : "split";
}

export const PICK_LABEL: Record<Pick, string> = { common: "대세 픽", split: "갈리는 픽", hidden: "숨은 픽" };

const goods = (i: AnswerItem, asks: number): Goods => ({ id: i.id, slug: i.slug, name: displayName(i.name), n: i.n, asks, w: i.w, pick: pickOf(i.n, asks) });

/** 영어와 한글 이름이 따로 잡힌 같은 물건이 나란히 놓이지 않게 한다 */
const dedupe = (list: Goods[]) => list.filter((g, i) => list.findIndex((x) => x.name === g.name) === i);

export function buildShelf(def: ShelfDef, a: AnswerSnap): Shelf | null {
  const asks: AskShelf[] = [];
  def.asks.forEach((ask) => {
    const q = a.questions.find((x) => x.slug === ask.slug);
    if (!q) return;
    const ready = dedupe(q.items.filter((i) => shelfReady(i.name)).map((i) => goods(i, q.asks)));
    // 이번 주 답에도 나온 물건만 앞줄에 둔다(다음 주에 자리를 뺏겼는지 비교할 수 있게)
    const front = ready.filter((g) => g.n > 1 && g.w > 0).slice(0, 9);
    const corner = ready.filter((g) => g.n === 1 && !front.some((f) => f.name.includes(g.name) || g.name.includes(f.name))).slice(0, 6);
    if (front.length + corner.length < 3) return;
    asks.push({ label: ask.label, qid: q.id, slug: q.slug, text: q.text, cat: q.cat, asks: q.asks, distinct: q.distinct, once: q.once, front, corner });
  });
  return asks.length ? { label: def.label, asks } : null;
}

/** 데모 데이터에는 실제 질문 주소가 없으므로 매대 순서대로 질문을 붙인다 */
function demoDef(def: ShelfDef, i: number, a: AnswerSnap): ShelfDef {
  return { label: def.label, asks: def.asks.map((ask, k) => ({ label: ask.label, slug: a.questions[(i * 3 + k) % a.questions.length].slug })) };
}

export function buildShelves(g: Gathering, a: AnswerSnap): Shelf[] {
  return g.shelves.map((s, i) => buildShelf(a.source === "demo" ? demoDef(s, i, a) : s, a)).filter((s): s is Shelf => !!s);
}

// ── 보따리 주소 ──

export interface BagRef {
  gathering: string;
  /** "2653" (2026년 53주) */
  week: string;
  /** 매대 순서대로 [질문 id 5자리, 물건 id 8자리] */
  picks: [string, string][];
  /** 친구가 바꿔치기한 칸과 원래 있던 물건 */
  swap?: { at: number; was: [string, string] };
}

export const weekCode = (weekLabel: string) => weekLabel.replace(/^20(\d\d)-(\d\d)주$/, "$1$2");
export const weekFromCode = (c: string) => `20${c.slice(0, 2)}-${c.slice(2)}주`;

export function encodeBag(b: BagRef): string {
  const swap = b.swap ? `-s${b.swap.at}${b.swap.was.join("")}` : "";
  return `${b.gathering}-${b.week}-${b.picks.map((p) => p.join("")).join("-")}${swap}`;
}

const PICK = /^([0-9a-z]{5})([0-9a-z]{8})$/;

export function parseBag(code: string): BagRef | null {
  const [gathering, week, ...rest] = code.split("-");
  const g = gatheringById(gathering);
  if (!g || !/^\d{4}$/.test(week ?? "")) return null;
  let swap: BagRef["swap"];
  const last = /^s(\d)(.{13})$/.exec(rest.at(-1) ?? "");
  if (last) {
    const m = PICK.exec(last[2]);
    if (!m) return null;
    swap = { at: Number(last[1]), was: [m[1], m[2]] };
    rest.pop();
  }
  const picks: [string, string][] = [];
  for (const r of rest) {
    const m = PICK.exec(r);
    if (!m) return null;
    picks.push([m[1], m[2]]);
  }
  if (!picks.length || picks.length > g.shelves.length || (swap && swap.at >= picks.length)) return null;
  return { gathering, week, picks, ...(swap ? { swap } : {}) };
}

export interface BagItem {
  label: string;
  q: { id: string; slug: string; text: string; cat: string; asks: number };
  goods: Goods;
  /** 보따리를 만든 뒤 새 주가 됐을 때: 이번 주 답에서 사라졌는지 */
  gone: boolean;
  /** 지난주 집계의 횟수(있을 때만) */
  before: number | null;
}

export interface Bag {
  ref: BagRef;
  code: string;
  gathering: Gathering;
  /** 보따리를 만든 주와 지금 데이터의 주 */
  madeWeek: string;
  nowWeek: string;
  old: boolean;
  items: BagItem[];
  swapped: { at: number; was: string } | null;
  verdict: { title: string; text: string };
}

const findQ = (a: AnswerSnap | null, id: string): AnswerQuestion | undefined => a?.questions.find((q) => q.id === id);

function resolve(ref: [string, string], now: AnswerSnap, prev: AnswerSnap | null) {
  const q = findQ(now, ref[0]);
  const pq = findQ(prev, ref[0]);
  const item = q?.items.find((i) => i.id === ref[1]);
  const was = pq?.items.find((i) => i.id === ref[1]);
  const base = q ?? pq;
  if (!base || !(item ?? was)) return null;
  return { q: base, goods: item ? goods(item, base.asks) : { ...goods(was!, base.asks), n: 0, w: 0 }, before: was ? was.n : null };
}

export function resolveBag(code: string, now: AnswerSnap, prev: AnswerSnap | null): Bag | null {
  const ref = parseBag(code);
  if (!ref) return null;
  const gathering = gatheringById(ref.gathering)!;
  const old = ref.week < weekCode(now.weekLabel);
  const items: BagItem[] = [];
  for (const [i, p] of ref.picks.entries()) {
    const r = resolve(p, now, prev);
    if (!r) return null;
    const { q } = r;
    items.push({ label: gathering.shelves[i].label, q: { id: q.id, slug: q.slug, text: q.text, cat: q.cat, asks: q.asks }, goods: r.goods, gone: old && r.goods.w === 0, before: r.before });
  }
  const was = ref.swap ? resolve(ref.swap.was, now, prev) : null;
  return {
    ref,
    code,
    gathering,
    madeWeek: weekFromCode(ref.week),
    nowWeek: now.weekLabel,
    old,
    items,
    swapped: ref.swap && was ? { at: ref.swap.at, was: was.goods.name } : null,
    verdict: verdict(items.map((i) => i.goods)),
  };
}

/** 고른 물건에 따라 달라지는 보따리 성격 */
export function verdict(list: { pick: Pick }[]): { title: string; text: string } {
  const c = (p: Pick) => list.filter((g) => g.pick === p).length;
  const [common, split, hidden] = [c("common"), c("split"), c("hidden")];
  if (hidden === list.length) return { title: "나만 아는 보따리", text: "전부 AI 답에 딱 한 번 나온 물건이에요. 이야깃거리는 확실하지만 입맛은 장담 못 해요." };
  if (hidden * 2 >= list.length) return { title: "모험 보따리", text: "절반 넘게 숨은 픽이에요. 무난한 물건도 하나 더 챙기면 안심이에요." };
  if (hidden) return { title: "안전 반, 모험 반 보따리", text: "여러 번 나온 물건 사이에 숨은 픽이 섞였어요. 모임에서 말 꺼내기 좋아요." };
  if (common > split) return { title: "실패 없는 보따리", text: "AI에 물을 때마다 절반 넘게 나온 물건이 대부분이에요. 처음 만나는 사이에도 무난해요." };
  return { title: "취향 타는 보따리", text: "여러 번 나왔지만 AI마다 답이 갈린 물건이 많아요. 하나쯤은 친구에게 물어보고 정하세요." };
}

// ── 고르기 전에 볼 것 ──

export const CHECKS: Record<TopicId, { ask: string; todo: string; site: string; url: string }> = {
  allergy: { ask: "알레르기를 말한", todo: "같이 먹을 사람에게 먼저 묻고, 포장지의 알레르기 표시를 확인하세요.", site: "식품안전나라", url: "https://www.foodsafetykorea.go.kr" },
  safety: { ask: "안전 인증을 말한", todo: "사기 전에 KC 표시와 사용 연령을 확인하세요.", site: "제품안전정보센터", url: "https://www.safetykorea.kr" },
  rating: { ask: "관람 등급을 말한", todo: "아이와 함께 본다면 관람 등급을 먼저 확인하세요.", site: "영상물등급위원회", url: "https://www.kmrb.or.kr" },
  closure: { ask: "통제를 말한", todo: "떠나기 전에 탐방로 통제와 날씨를 확인하세요.", site: "국립공원공단", url: "https://www.knps.or.kr" },
};

/** 물건을 실제로 찾으러 가는 곳. 광고 링크가 아니라 이름으로 검색한 화면이다 */
export function findUrl(cat: string, name: string): { label: string; url: string } {
  const q = encodeURIComponent(name);
  if (cat.startsWith("places-")) return { label: "지도에서 보기", url: `https://map.naver.com/p/search/${q}` };
  if (cat.startsWith("content-film") || cat.startsWith("content-tv")) return { label: "어디서 보는지 찾기", url: `https://search.naver.com/search.naver?query=${q}` };
  if (cat.startsWith("services-")) return { label: "가까운 매장 찾기", url: `https://map.naver.com/p/search/${q}` };
  return { label: "가격 찾아보기", url: `https://search.shopping.naver.com/search/all?query=${q}` };
}

export function shoppingList(b: Bag, url: string): string {
  return [`${b.gathering.label} 장보기 목록`, ...b.items.map((i) => `${i.label}: ${i.goods.name}`), "", `${b.nowWeek} AI 답 기준, 출처 GenRank.com`, url].join("\n");
}
