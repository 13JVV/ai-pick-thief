// 몰래 떠보기: AI가 맨 앞에 추천한 선물들 사이에 내 후보를 숨긴다. 받을 사람은 덜 아까운 것부터 도둑에게 내주고,
// 보낸 사람만 내 후보가 몇 번째까지 남았는지 본다.
import { josa } from "./client/format.ts";
import { GIFTS, plain, sameGift, topBox, type GiftAsk } from "./gift.ts";

export const SIZE = 6;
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
  bread: ["빵", "케이크", "쿠키", "과자", "도넛"],
  chocolate: ["초콜릿", "초콜렛"],
  sweets: ["양갱", "화과자", "한과", "약과", "떡"],
  coffee: ["드립백", "커피", "원두"],
  tea: ["티백", "녹차", "홍차", "차세트", "차선물"],
  gadget: ["이어폰", "헤드폰", "스피커", "태블릿", "드론", "카메라", "가습기", "청소기", "드라이기", "면도기"],
  book: ["책", "소설", "만화"],
} as const satisfies Record<string, readonly string[]>;
export type Art = keyof typeof ARTS;

export const ART_NAME: Record<Art, string> = {
  envelope: "봉투", wallet: "지갑", ginseng: "건강식품", tumbler: "컵", scarf: "목도리", socks: "양말", clothes: "옷", shoes: "신발", cream: "화장품", massager: "안마기",
  flower: "꽃", jewel: "장신구", bag: "가방", bread: "빵", chocolate: "초콜릿", sweets: "전통 간식", coffee: "커피", tea: "차", gadget: "전자 제품", book: "책",
};

/** 적은 글에 맞는 그림. 못 알아채면 null 이고, 보낸 사람이 직접 고른다(혼자 다른 그림이면 들키기 때문이다) */
export function artOf(name: string): Art | null {
  const t = plain(name);
  return (Object.keys(ARTS) as Art[]).find((a) => ARTS[a].some((w) => t.includes(w))) ?? null;
}

const KIND: Record<string, { noun: string; art: Art }> = {
  "long-wallets-gifts-mom": { noun: "장지갑", art: "wallet" },
  "mens-bifold-wallets-gifts": { noun: "반지갑", art: "wallet" },
  "home-tableware-best-tumbler": { noun: "텀블러", art: "tumbler" },
  "winter-scarves-for-gifts": { noun: "목도리", art: "scarf" },
  "health-vitamins-best-red-ginseng": { noun: "홍삼", art: "ginseng" },
  "chocolates-gifting-ko": { noun: "초콜릿", art: "chocolate" },
  "regional-specialty-bread-gifts": { noun: "빵", art: "bread" },
  "yanggaeng-wagashi-gifts-elders": { noun: "양갱", art: "sweets" },
  "hangwa-holiday-gift-sets": { noun: "한과", art: "sweets" },
  "food-tea-best-gift-set": { noun: "차", art: "tea" },
  "food-coffee-best-drip-bag": { noun: "드립백", art: "coffee" },
};

export interface KeepItem {
  name: string;
  art: Art;
  from: "me" | "ai" | "cash";
  /** AI가 추천한 것만: 물은 질문, GenRank 이름, 맨 앞에 추천한 AI 수 */
  ask?: string;
  slug?: string;
  n?: number;
  of?: number;
}

/** 이번 주 AI가 맨 앞에 가장 많이 추천한 선물을 종류마다 하나씩. 내 후보와 같은 종류는 뺀다(나란히 있으면 내 것이 티가 난다) */
export function aiPicks(asks: GiftAsk[], who: Who, n: number, mine = ""): KeepItem[] {
  const myArt = mine ? artOf(mine) : null;
  const out: KeepItem[] = [];
  for (const slug of KINDS[who]) {
    const ask = asks.find((a) => a.slug === slug);
    const top = ask && topBox(ask);
    if (!ask || !top) continue;
    const { noun, art } = KIND[slug];
    const def = GIFTS.find((g) => g.slug === slug)!;
    if (mine && (myArt === art || (!myArt && ask.items.some((i) => sameGift(mine, i.name, def))))) continue;
    if (out.some((o) => o.art === art)) continue;
    const name = top.item.name.replace(/\([^)]*\)/g, "").trim();
    const full = def.common.some((w) => plain(name).includes(plain(w))) ? name : `${name} ${noun}`;
    out.push({ name: full, art, from: "ai", ask: slug, slug: top.item.slug, n: top.n, of: top.of });
    if (out.length === n) break;
  }
  return out;
}

export interface Keep {
  id: string;
  v: number;
  /** 보낸 사람 번호. 이 사람만 결과를 본다 */
  owner: string;
  who: Who;
  week: string;
  items: KeepItem[];
  /** 내준 순서(items 의 자리)와 끝까지 지킨 것. 아직이면 null */
  order: number[] | null;
  createdAt: number;
  until: number;
}

export const keepFor = (now: number) => now + KEEP_DAYS * 86400_000;

/** 브라우저로 보내는 모양. 받을 사람에게는 이름과 그림만 보내고, 어느 것이 보낸 사람 것인지 짐작할 단서를 넣지 않는다 */
export type KeepView =
  | { role: "guest"; id: string; who: Who; week: string; done: boolean; items: { name: string; art: Art }[] }
  | { role: "owner"; id: string; who: Who; week: string; done: boolean; items: KeepItem[]; order: number[] | null };

export function viewOf(k: Keep, viewer: string | null): KeepView {
  const base = { id: k.id, who: k.who, week: k.week, done: !!k.order };
  if (viewer === k.owner) return { ...base, role: "owner", items: k.items, order: k.order };
  return { ...base, role: "guest", items: k.items.map(({ name, art }) => ({ name, art })) };
}

/** 내준 순서가 맞는지: 모든 자리가 한 번씩, 마지막이 지킨 것 */
export function validOrder(x: unknown, size: number): number[] | null {
  if (!Array.isArray(x) || x.length !== size || new Set(x).size !== size) return null;
  return x.every((i) => Number.isInteger(i) && i >= 0 && i < size) ? (x as number[]) : null;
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
  buy: number;
}

/** 보낸 사람에게 보여 줄 말. 여섯 가지 사이의 순서일 뿐이라 "좋아한다"고 단정하지 않는다 */
export function reportOf(items: KeepItem[], order: number[], who: Who): Report {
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
    buy: items[kept].from === "cash" ? mine : kept,
    title: gave === 1 ? (old ? "제일 먼저 내주셨어요" : "제일 먼저 내줬어요") : `${NTH[gave]} 번째로 ${old ? "내주셨어요" : "내줬어요"}`,
    text: gave <= 2 ? "이 중에서는 덜 아까운 쪽이었어요. 사기 전에 알아서 다행이에요." : "딱 중간이었어요. 다른 후보로 한 번 더 떠봐도 좋아요.",
  };
}
