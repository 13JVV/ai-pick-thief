// 몰래 떠보기: AI가 맨 앞에 추천한 선물들 사이에 내 후보를 숨긴다. 받을 사람은 덜 아까운 것부터 도둑에게 내주고,
// 숨긴 사람만 내 후보가 몇 번째까지 남았는지 본다.
import { josa } from "./client/format.ts";
import { GIFTS, oneSpelling, plain, sameGift, topBox, type GiftAsk } from "./gift.ts";

export const SIZE = 6;
/** 함께 숨길 수 있는 사람. AI 추천이 적어도 두 개는 남아야 숨을 곳이 있다 */
export const MAX_GIVERS = 3;
const KEEP_DAYS = 14;

export const PEOPLE = ["엄마", "아빠", "친구"] as const;
export type Who = (typeof PEOPLE)[number];

/** 받을 사람마다 섞을 선물 종류. 앞에서부터 쓴다 */
const KINDS: Record<Who, string[]> = {
  엄마: ["long-wallets-gifts-mom", "health-vitamins-best-red-ginseng", "home-tableware-best-tumbler", "winter-scarves-for-gifts", "regional-specialty-bread-gifts", "yanggaeng-wagashi-gifts-elders", "food-tea-best-gift-set"],
  아빠: ["mens-bifold-wallets-gifts", "health-vitamins-best-red-ginseng", "home-tableware-best-tumbler", "winter-scarves-for-gifts", "food-coffee-best-drip-bag", "regional-specialty-bread-gifts", "hangwa-holiday-gift-sets"],
  친구: ["home-tableware-best-tumbler", "winter-scarves-for-gifts", "chocolates-gifting-ko", "food-coffee-best-drip-bag", "regional-specialty-bread-gifts", "food-tea-best-gift-set", "yanggaeng-wagashi-gifts-elders"],
};

/** 그림과, 그 그림을 알아채는 말. 앞에 있는 것부터 본다 */
export const ARTS = {
  envelope: ["용돈", "현금", "봉투", "상품권"],
  wallet: ["지갑"],
  ginseng: ["홍삼", "인삼", "영양제", "비타민", "오메가", "유산균", "콜라겐", "흑염소"],
  tumbler: ["텀블러", "보온병", "머그", "컵"],
  scarf: ["목도리", "머플러", "스카프"],
  socks: ["양말"],
  clothes: ["장갑", "내복", "잠옷", "패딩", "조끼", "코트", "니트", "가디건", "모자", "옷", "셔츠"],
  shoes: ["신발", "운동화", "구두", "슬리퍼", "부츠"],
  cream: ["크림", "화장품", "로션", "세럼", "앰플", "립스틱", "향수", "샴푸", "마스크팩"],
  massager: ["안마", "마사지", "찜질", "족욕"],
  flower: ["꽃", "화분", "난초"],
  jewel: ["목걸이", "반지", "귀걸이", "팔찌", "시계"],
  bag: ["가방", "백팩", "핸드백", "크로스백", "에코백"],
  bread: ["빵", "소보로", "케이크", "쿠키", "과자", "도넛"],
  chocolate: ["초콜릿", "초콜렛"],
  sweets: ["양갱", "화과자", "한과", "약과", "떡"],
  coffee: ["드립백", "커피", "원두"],
  tea: ["티백", "녹차", "홍차", "차세트", "차선물"],
  toy: ["장난감", "레고", "인형", "블록"],
  gadget: ["이어폰", "헤드폰", "스피커", "태블릿", "드론", "카메라", "가습기", "청소기", "드라이기", "면도기"],
  book: ["책", "소설", "만화"],
} as const satisfies Record<string, readonly string[]>;
export type Art = keyof typeof ARTS;

export const ART_NAME: Record<Art, string> = {
  envelope: "봉투", wallet: "지갑", ginseng: "건강식품", tumbler: "컵", scarf: "목도리", socks: "양말", clothes: "옷", shoes: "신발", cream: "화장품", massager: "안마기",
  flower: "꽃", jewel: "장신구", bag: "가방", bread: "빵", chocolate: "초콜릿", sweets: "전통 간식", coffee: "커피", tea: "차", toy: "장난감", gadget: "전자 제품", book: "책",
};

/** 적은 글에 맞는 그림. 못 알아채면 null 이고, 보낸 사람이 직접 고른다(혼자 다른 그림이면 들키기 때문이다) */
export function artOf(name: string): Art | null {
  const t = plain(name);
  return (Object.keys(ARTS) as Art[]).find((a) => ARTS[a].some((w) => t.includes(w))) ?? null;
}

/** 같은 종류 안에서 고르게 하는 판. 주소는 /gift/질문 */
export const KIND: Record<string, { noun: string; art: Art; who: Who }> = {
  "long-wallets-gifts-mom": { noun: "장지갑", art: "wallet", who: "엄마" },
  "mens-bifold-wallets-gifts": { noun: "반지갑", art: "wallet", who: "아빠" },
  "home-tableware-best-tumbler": { noun: "텀블러", art: "tumbler", who: "엄마" },
  "winter-scarves-for-gifts": { noun: "목도리", art: "scarf", who: "엄마" },
  "health-vitamins-best-red-ginseng": { noun: "홍삼", art: "ginseng", who: "엄마" },
  "chocolates-gifting-ko": { noun: "초콜릿", art: "chocolate", who: "친구" },
  "regional-specialty-bread-gifts": { noun: "빵", art: "bread", who: "엄마" },
  "yanggaeng-wagashi-gifts-elders": { noun: "양갱", art: "sweets", who: "엄마" },
  "hangwa-holiday-gift-sets": { noun: "한과", art: "sweets", who: "엄마" },
  "food-tea-best-gift-set": { noun: "차", art: "tea", who: "엄마" },
  "food-coffee-best-drip-bag": { noun: "드립백", art: "coffee", who: "친구" },
};

export interface KeepItem {
  name: string;
  art: Art;
  from: "me" | "ai" | "cash";
  /** 숨긴 사람들. 같은 선물을 숨기면 상자 하나에 함께 적힌다 */
  by?: string[];
  /** AI가 추천한 것만: 물은 질문, GenRank 이름, 추천한 AI 수 */
  ask?: string;
  slug?: string;
  n?: number;
  of?: number;
  /** true 면 n 은 맨 앞에 추천한 수, 아니면 답에서 말한 수 */
  front?: boolean;
}

/** "닥스" → "닥스 장지갑". 종류가 이미 들어 있으면 그대로 둔다 */
function withKind(name: string, slug: string): string {
  const bare = name.replace(/\([^)]*\)/g, "").trim();
  const said = artOf(bare) === KIND[slug].art || GIFTS.find((g) => g.slug === slug)!.common.some((w) => plain(bare).includes(plain(w)));
  return said ? bare : `${bare} ${KIND[slug].noun}`;
}

/** 이번 주 AI가 맨 앞에 가장 많이 추천한 선물을 종류마다 하나씩. 내 후보와 같은 종류는 뺀다(나란히 있으면 내 것이 티가 난다) */
export function aiPicks(asks: GiftAsk[], who: Who, n: number, mine = ""): KeepItem[] {
  const myArt = mine ? artOf(mine) : null;
  const out: KeepItem[] = [];
  for (const slug of KINDS[who]) {
    const ask = asks.find((a) => a.slug === slug);
    const top = ask && topBox(ask);
    if (!ask || !top) continue;
    const { art } = KIND[slug];
    const def = GIFTS.find((g) => g.slug === slug)!;
    if (mine && (myArt === art || (!myArt && ask.items.some((i) => sameGift(mine, i.name, def))))) continue;
    if (out.some((o) => o.art === art)) continue;
    out.push({ name: withKind(top.item.name, slug), art, from: "ai", ask: slug, slug: top.item.slug, n: top.n, of: top.of, front: true });
    if (out.length === n) break;
  }
  return out;
}

/** 한 종류 안에서 AI가 많이 말한 상품들. 표기만 다른 같은 상품과 내 후보는 뺀다 */
export function kindPicks(ask: GiftAsk, n: number, mine = ""): KeepItem[] {
  const def = GIFTS.find((g) => g.slug === ask.slug)!;
  const out: KeepItem[] = [];
  for (const i of [...ask.items].sort((a, b) => b.by.length - a.by.length)) {
    const name = withKind(i.name, ask.slug);
    if (name.length > 20 || (mine && sameGift(mine, i.name, def)) || out.some((o) => sameGift(o.name, i.name, def))) continue;
    out.push({ name, art: KIND[ask.slug].art, from: "ai", ask: ask.slug, slug: i.slug, n: i.by.length, of: ask.boxes.length });
    if (out.length === n) break;
  }
  return out;
}

/** 두 사람이 같은 선물을 적었는지. 띄어쓰기, 순서, 한글과 영어 표기가 달라도 알아챈다 */
export function sameName(a: string, b: string): boolean {
  const key = (s: string) => {
    const words = s.split(/\s+/).map((w) => oneSpelling(plain(w))).filter((w) => w && !["선물", "세트", "선물세트"].includes(w));
    return [words.join(""), [...words].sort().join("")];
  };
  const [x, y] = [key(a), key(b)];
  return x[0] === y[0] || x[1] === y[1];
}

export interface Keep {
  id: string;
  v: number;
  /** 함께 숨긴 사람 번호. 맨 앞이 만든 사람이고, 이 사람들만 결과를 본다 */
  givers: string[];
  /** 함께 숨길 사람만 아는 말. 받을 사람 주소에는 없다 */
  join: string;
  who: Who;
  week: string;
  items: KeepItem[];
  /** 내준 순서(items 의 자리)와 끝까지 지킨 것. 아직이면 null */
  order: number[] | null;
  createdAt: number;
  until: number;
}

/** 받을 사람이 고르는 동안 지금까지 내준 자리. 확정한 답(order)과 따로 두고, 확정하면 쓰지 않는다 */
export interface Live {
  id: string;
  /** 고르던 진열장의 v. 그사이 진열장이 바뀌었으면 보여 주지 않는다 */
  v: number;
  gone: number[];
  at: number;
  until: number;
}
/** 이만큼 새로 누르지 않으면 고르다 멈춘 것으로 본다 */
const LIVE_MS = 90_000;

export const keepFor = (now: number) => now + KEEP_DAYS * 86400_000;

export interface GiverItem extends Omit<KeepItem, "from" | "by" | "art"> {
  from: "me" | "other" | "ai" | "cash";
  /** 함께 숨긴 사람의 선물은 그림도 알려 주지 않는다 */
  art: Art | null;
  /** 나와 같은 선물을 숨긴 다른 사람 수 */
  twins?: number;
}

interface Base {
  id: string;
  who: Who;
  week: string;
  done: boolean;
}
export type GuestView = Base & { role: "guest"; v: number; items: { name: string; art: Art }[] };
export type GiverView = Base & { role: "giver"; join: string; givers: number; items: GiverItem[]; order: number[] | null; until: number; /** 고르는 중이면 지금까지 내준 자리. on 은 방금까지 누르고 있었는지 */ live?: { gone: number[]; on: boolean } };
export type JoinView = Base & { role: "join"; join: string; givers: number };
/** 브라우저로 보내는 모양. 받을 사람에게는 이름과 그림만 보내고, 어느 것이 숨긴 선물인지 짐작할 단서를 넣지 않는다 */
export type KeepView = GuestView | GiverView | JoinView;

export function viewOf(k: Keep, viewer: string | null, join?: string, live?: Live | null, now = Date.now()): KeepView {
  const base = { id: k.id, who: k.who, week: k.week, done: !!k.order };
  if (viewer && k.givers.includes(viewer)) {
    const items = k.items.map(({ by, ...i }): GiverItem => {
      if (i.from !== "me") return i;
      return by?.includes(viewer) ? { ...i, twins: by.length - 1 } : { name: "같이 숨긴 선물", art: null, from: "other" };
    });
    return { ...base, role: "giver", join: k.join, givers: k.givers.length, items, order: k.order, until: k.until, ...(live && live.v === k.v && !k.order ? { live: { gone: live.gone, on: now - live.at < LIVE_MS } } : {}) };
  }
  if (join && join === k.join) return { ...base, role: "join", join, givers: k.givers.length };
  return { ...base, role: "guest", v: k.v, items: k.items.map(({ name, art }) => ({ name, art })) };
}

/** 한 사람 더 숨기기. 같은 선물이면 상자 하나로 합치고, 아니면 AI 추천 하나와 바꾼다 */
export function hideMore(k: Keep, giver: string, name: string, art: Art): Keep | "done" | "full" {
  if (k.order) return "done";
  if (k.givers.includes(giver) || k.givers.length >= MAX_GIVERS) return "full";
  const items = k.items.map((i) => ({ ...i }));
  const twin = items.find((i) => i.from === "me" && sameName(i.name, name));
  if (twin) twin.by = [...(twin.by ?? []), giver];
  else {
    // 그림이 같은 AI 추천을 먼저 빼고, 없으면 추천한 AI가 가장 적은 것을 뺀다
    const out = items.filter((i) => i.from === "ai").sort((a, b) => Number(b.art === art) - Number(a.art === art) || (a.n ?? 0) - (b.n ?? 0))[0];
    items[items.indexOf(out)] = { name, art, from: "me", by: [giver] };
  }
  return { ...k, givers: [...k.givers, giver], items };
}

/** 내준 순서가 맞는지: 모든 자리가 한 번씩, 마지막이 지킨 것 */
export function validOrder(x: unknown, size: number): number[] | null {
  if (!Array.isArray(x) || x.length !== size || new Set(x).size !== size) return null;
  return x.every((i) => Number.isInteger(i) && i >= 0 && i < size) ? (x as number[]) : null;
}

/** 고르는 중에 온 자리들: 겹치지 않고, 적어도 하나는 남아 있어야 한다 */
export function validGone(x: unknown, size: number): number[] | null {
  if (!Array.isArray(x) || x.length >= size || new Set(x).size !== x.length) return null;
  return x.every((i) => Number.isInteger(i) && i >= 0 && i < size) ? (x as number[]) : null;
}

/** 고르는 중을 지켜보는 숨긴 사람에게 할 말 */
export function liveText(gone: number[], mine: number, size: number, on: boolean): string {
  if (!on) return "고르다가 멈췄어요. 다시 고르면 여기에 보여요";
  if (!gone.length) return "링크가 열렸어요. 뭘 제일 먼저 내줄까요?";
  if (gone.includes(mine)) return gone.at(-1) === mine ? "방금 내 선물을 내줬어요" : "내 선물은 이미 내줬어요";
  return gone.length === size - 1 ? "내 선물만 남았어요. 확정을 기다려요" : `${gone.length}개를 내줬는데 내 선물은 아직 있어요`;
}

/** 1등이 끝까지 지킨 것 */
export const placeOf = (order: number[], i: number) => order.length - order.indexOf(i);

const NTH = ["", "첫", "두", "세", "네", "다섯"];

export interface Report {
  mine: number;
  place: number;
  title: string;
  text: string;
  /** 가격을 찾아볼 만한 것 */
  buy: number | null;
}

/** 숨긴 사람에게 보여 줄 말. 여섯 가지 사이의 순서일 뿐이라 "좋아한다"고 단정하지 않는다 */
export function reportOf(items: GiverItem[], order: number[], who: Who): Report {
  const mine = items.findIndex((i) => i.from === "me");
  const kept = order[order.length - 1];
  const place = placeOf(order, mine);
  const gave = order.indexOf(mine) + 1;
  const old = who !== "친구";
  if (place === 1) return { mine, place, buy: mine, title: old ? "끝까지 지키셨어요" : "끝까지 지켰어요", text: `다섯 개를 내주면서도 ${items[mine].name}만은 ${old ? "안 내놓으셨어요" : "안 내놓았어요"}.` };
  if (place === 2) return { mine, place, buy: mine, title: "마지막까지 망설였어요", text: `${josa(items[kept].name, ["과", "와"])} 둘만 남았을 때 ${old ? "내주셨어요" : "내줬어요"}. 꽤 아까운 선물이에요.` };
  return {
    mine,
    place,
    // 용돈 봉투나 형제의 선물을 지켰으면 권할 상품이 없다
    buy: items[kept].from === "ai" ? kept : null,
    title: gave === 1 ? (old ? "제일 먼저 내주셨어요" : "제일 먼저 내줬어요") : `${NTH[gave]} 번째로 ${old ? "내주셨어요" : "내줬어요"}`,
    text: gave <= 2 ? "이 중에서는 덜 아까운 쪽이었어요. 사기 전에 알아서 다행이에요." : "딱 중간이었어요. 다른 후보로 한 번 더 떠봐도 좋아요.",
  };
}

/** 새 주 답을 8일 넘게 받지 못했으면 지난 추천을 쓰고 있다고 알린다 */
export const isLate = (syncedAt: string, now = Date.now()) => now - new Date(syncedAt).getTime() > 8 * 86400_000;

/** 함께 숨기고 함께 살 사람 */
export const mateOf = (who: Who) => (who === "친구" ? "같이 살 친구" : "형제");

/** 결과를 함께 살 사람에게 알리는 말 */
export function tellText(items: GiverItem[], order: number[], who: Who): string {
  const r = reportOf(items, order, who);
  const old = who !== "친구";
  const name = items[r.mine].name;
  if (r.place === 1) return `${who} 몰래 떠봤는데 ${josa(name, ["은", "는"])} 끝까지 안 ${old ? "내놓으셨어" : "내놨어"}. 이걸로 살까?`;
  if (r.place === 2) return `${who} 몰래 떠봤는데 ${josa(name, ["은", "는"])} 마지막 둘까지 남았어. 이걸로 살까?`;
  return `${who} 몰래 떠봤는데 ${josa(name, ["은", "는"])} ${order.indexOf(r.mine) < 2 ? "덜 아까운 쪽이래" : "딱 중간이었어"}. ${josa(items[order[order.length - 1]].name, ["을", "를"])} ${old ? "지키셨어" : "지켰어"}.`;
}

/** 선물에 끼울 쪽지. 떠본 사실을 이때 털어놓는다. 끝까지 아까워한 선물이 아니면 null */
export function cardText(items: GiverItem[], order: number[], who: Who): string | null {
  const { buy } = reportOf(items, order, who);
  if (buy === null) return null;
  const place = placeOf(order, buy);
  const name = items[buy].name;
  const old = who !== "친구";
  if (place === 1) return old ? `도둑한테도 ${josa(name, ["은", "는"])} 안 내주셨죠? 진짜로 가져왔어요.` : `도둑한테도 ${josa(name, ["은", "는"])} 안 내줬지? 진짜로 가져왔어.`;
  if (place === 2) return old ? `마지막까지 아까워하신 ${name}, 도둑 대신 제가 가져왔어요.` : `마지막까지 아까워한 ${name}, 도둑 대신 내가 가져왔어.`;
  return null;
}

/** 무엇을 지켰는지 이름 없이 센 것. seen 은 [나온 횟수, 끝까지 지킨 횟수] */
export interface Tally {
  id: string;
  v: number;
  until: number;
  rounds: number;
  seen: Record<string, [number, number]>;
  /** 한 사람이 여러 번 세어지지 않게 두는 되돌릴 수 없는 표시 */
  voters: string[];
}

export function countRound(t: Tally, keys: string[], kept: string): Tally {
  const seen = { ...t.seen };
  for (const k of keys) {
    const [a, b] = seen[k] ?? [0, 0];
    seen[k] = [a + 1, b + Number(k === kept)];
  }
  return { ...t, rounds: t.rounds + 1, seen };
}
