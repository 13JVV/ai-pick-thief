// 파티: 같은 자리에 가는 사람들이 서로 무엇을 사는지 숨긴 채, 겹쳤는지만 안다.
// 선물 이름은 저장하지 않는다. 서버만 아는 값과 파티 번호를 섞어 되돌릴 수 없게 바꾼 표시(HMAC)만 남겨 서로 견준다.
import { cleanGift, giftDef, oneSpelling, plain, sameGift, type GiftAsk, type GiftDef } from "./gift.ts";

export const MAX_GUESTS = 12;
/** 이름을 바꿔 가며 남의 선물을 알아맞히지 못하게 초인종 횟수를 막는다 */
export const MAX_RINGS = 5;
const KEEP_DAYS = 30;
const DAY = 86400_000;

export const OCCASIONS = ["엄마 생신", "아빠 생신", "집들이", "친구 생일", "설날", "어린이날"];

export interface PartyGuest {
  id: string;
  name: string;
  /** 같은 선물인지 견주는 표시들 */
  keys: string[];
  /** 같은 종류인지 견주는 표시 */
  kind: string | null;
  rings: number;
  /** 지금 선물을 적은 시각. 먼저 적은 사람이 우선이다 */
  at: number;
}

export interface Party {
  id: string;
  v: number;
  title: string;
  /** 선물 주는 날(YYYY-MM-DD) */
  date: string | null;
  createdAt: number;
  /** 이 시각이 지나면 지운다 */
  until: number;
  guests: PartyGuest[];
}

export type Clash = "same" | "kind" | "clear";

/** 브라우저로 보내는 모양: 다른 사람의 선물은 표시조차 보내지 않는다 */
export interface PartyView {
  id: string;
  title: string;
  date: string | null;
  guests: { name: string; me: boolean }[];
  /** 나중에 적어서 겹친 사람 수 */
  clashes: number;
  mine: { clash: Clash; ringsLeft: number } | null;
}

/** 날짜가 있으면 그날부터, 없으면 만든 날부터 30일 */
export function keepUntil(date: string | null, now: number): number {
  return Math.max(now, date ? Date.parse(`${date}T23:59:59+09:00`) : 0) + KEEP_DAYS * DAY;
}

/** 날짜 칸에 적은 값. 지난 날과 1년 넘게 남은 날은 받지 않는다 */
export function validDate(s: unknown, now: number): string | null {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const t = Date.parse(`${s}T23:59:59+09:00`);
  return Number.isNaN(t) || t < now || t > now + 366 * DAY ? null : s;
}

const FILLER = ["선물세트", "선물", "세트", "브랜드", "상품권세트"];

/** 직접 적은 글에서 종류를 알아챈다. "정관장 홍삼"은 홍삼 질문의 답과 견줄 수 있다 */
export function inferDef(typed: string): GiftDef | null {
  const t = plain(typed);
  return KIND_WORDS.find(([w]) => t.includes(w))?.[1] ?? null;
}
const KIND_WORDS: [string, GiftDef][] = (
  [
    ["장지갑", "long-wallets-gifts-mom"], ["반지갑", "mens-bifold-wallets-gifts"], ["텀블러", "home-tableware-best-tumbler"], ["목도리", "winter-scarves-for-gifts"], ["머플러", "winter-scarves-for-gifts"],
    ["홍삼", "health-vitamins-best-red-ginseng"], ["초콜릿", "chocolates-gifting-ko"], ["초콜렛", "chocolates-gifting-ko"], ["양갱", "yanggaeng-wagashi-gifts-elders"], ["화과자", "yanggaeng-wagashi-gifts-elders"],
    ["한과", "hangwa-holiday-gift-sets"], ["드립백", "food-coffee-best-drip-bag"], ["장난감", "baby-toys-best-general-2"],
  ] as const
).map(([w, slug]) => [w, giftDef(slug)]);

/** 견줄 때 쓰는 말들. 같은 말이 하나라도 있으면 같은 선물이다. 적은 것이 없으면 null */
export function giftWords(typed: string, asks: GiftAsk[]): { keys: string[]; kind: string | null; def: GiftDef | null } | null {
  const def = inferDef(typed);
  if (def) {
    const name = cleanGift(typed, def);
    // "홍삼"처럼 종류만 적으면 종류로만 견준다
    if (!name) return plain(typed).length > 1 ? { keys: [], kind: def.slug, def } : null;
    const known = asks.find((a) => a.slug === def.slug)?.items.filter((i) => sameGift(typed, i.name, def)) ?? [];
    return { keys: [`${def.slug}|${oneSpelling(name)}`, ...known.map((i) => `${def.slug}#${i.slug}`)], kind: def.slug, def };
  }
  const words = typed
    .split(/\s+/)
    .map((w) => oneSpelling(plain(w)))
    .map((w) => FILLER.reduce((a, f) => (a.length > f.length ? a.replace(new RegExp(`${f}$`), "") : a === f ? "" : a), w))
    .filter(Boolean);
  const all = words.join("");
  if (all.length < 2) return null;
  // 우리말은 끝말이 종류를 말한다: "록시땅 핸드크림"과 "핸드크림"
  // "핸드크림 록시땅"처럼 순서를 바꿔 적어도 같은 선물로 본다
  const sorted = words.length > 1 ? [`=${[...words].sort().join(" ")}`] : [];
  return { keys: [all, ...sorted], kind: `~${words[words.length - 1]}`, def: null };
}

/** 먼저 적은 사람과 견준다. 먼저 온 사람에게는 알리지 않아 한쪽만 바꾸면 된다 */
export function clashOf(party: Party, g: PartyGuest): Clash {
  const before = party.guests.filter((x) => x.id !== g.id && (x.at < g.at || (x.at === g.at && x.id < g.id)));
  if (before.some((x) => x.keys.some((k) => g.keys.includes(k)))) return "same";
  // 한쪽이 종류만 적었으면 무엇이든 될 수 있으니 종류가 같다고만 알린다
  return g.kind && before.some((x) => x.kind === g.kind) ? "kind" : "clear";
}

export type RingError = "full" | "rings";

export function ring(party: Party, g: Omit<PartyGuest, "rings" | "at">, now: number): Party | RingError {
  const old = party.guests.find((x) => x.id === g.id);
  if (!old && party.guests.length >= MAX_GUESTS) return "full";
  const same = !!old && old.kind === g.kind && old.keys.join() === g.keys.join();
  if (same) return { ...party, guests: party.guests.map((x) => (x.id === g.id ? { ...x, name: g.name } : x)) };
  if (old && old.rings >= MAX_RINGS) return "rings";
  const next: PartyGuest = { ...g, rings: (old?.rings ?? 0) + 1, at: now };
  return { ...party, guests: old ? party.guests.map((x) => (x.id === g.id ? next : x)) : [...party.guests, next] };
}

export function viewOf(party: Party, me: string | null): PartyView {
  const mine = party.guests.find((g) => g.id === me);
  return {
    id: party.id,
    title: party.title,
    date: party.date,
    guests: party.guests.map((g) => ({ name: g.name, me: g.id === me })),
    clashes: party.guests.filter((g) => clashOf(party, g) === "same").length,
    mine: mine ? { clash: clashOf(party, mine), ringsLeft: MAX_RINGS - mine.rings } : null,
  };
}
