// 선물 질문에 AI 6곳이 맨 앞에 추천한 상품을 고르고, 답이 누구에게 더 묻는지 센다.
import { AI_SERVICES, aiIdForModel } from "./genrank/config.ts";
import { displayName } from "./genrank/names.ts";
import type { QuestionResult } from "./genrank/types.ts";

/** 이 자리 안에 나온 상품만 "맨 앞 추천"으로 본다. GenRank 가 앞선 추천의 이름을 못 잡으면 여섯 번째 상품이 첫 상품처럼 보이기 때문이다 */
const FRONT = 3;
const MAX_ITEMS = 40;
const NOT_FOR_ALL_AGES = /맥주|소주|와인|막걸리|위스키|하이볼|칵테일/;

export interface GiftDef {
  slug: string;
  label: string;
  /** 견줄 때 빼는 흔한 말. 이것만 같다고 같은 상품은 아니다 */
  common: string[];
}

export const GIFTS: GiftDef[] = [
  { slug: "long-wallets-gifts-mom", label: "엄마 장지갑", common: ["장지갑", "지갑", "브랜드"] },
  { slug: "home-tableware-best-tumbler", label: "텀블러", common: ["텀블러", "보온병", "보온", "브랜드"] },
  { slug: "winter-scarves-for-gifts", label: "목도리", common: ["목도리", "머플러", "브랜드"] },
  { slug: "health-vitamins-best-red-ginseng", label: "홍삼", common: ["홍삼정", "홍삼", "스틱", "브랜드"] },
  { slug: "chocolates-gifting-ko", label: "초콜릿", common: ["초콜릿", "초콜렛", "세트", "선물"] },
  { slug: "regional-specialty-bread-gifts", label: "지역 명물 빵", common: ["명물", "빵집", "빵"] },
  { slug: "yanggaeng-wagashi-gifts-elders", label: "어른 간식", common: ["양갱", "화과자", "세트", "선물"] },
  { slug: "hangwa-holiday-gift-sets", label: "명절 한과", common: ["한과", "세트", "선물"] },
  { slug: "food-tea-best-gift-set", label: "차 세트", common: ["티 컬렉션", "선물세트", "세트", "컬렉션", "차", "티"] },
  { slug: "mens-bifold-wallets-gifts", label: "남자 반지갑", common: ["반지갑", "지갑", "남자", "브랜드"] },
  { slug: "food-coffee-best-drip-bag", label: "드립백 커피", common: ["드립백", "커피", "원두"] },
  { slug: "baby-toys-best-general-2", label: "어린이날 장난감", common: ["장난감", "세트", "인형"] },
];

export interface GiftItem {
  slug: string;
  name: string;
  /** 이번 주에 이 상품을 말한 AI */
  by: string[];
}

export interface GiftAsk {
  slug: string;
  text: string;
  /** AI마다 맨 앞에 추천한 상품(items 의 slug). 콕 집은 상품이 없으면 null, 답을 못 받은 AI 는 빠진다 */
  boxes: { ai: string; item: string | null }[];
  items: GiftItem[];
  /** 답을 준 AI 가운데, 주는 사람에게 예산이나 취향을 더 알려 달라고 한 AI */
  askedMe?: string[];
  /** 받을 사람에게 직접 물어보거나 고르게 하라고 한 AI */
  askThem?: string[];
  /** 무난하다, 실패가 적다, 호불호가 적다는 말이 답에 있는 AI 와 그 말 */
  sure?: { ai: string; word: string }[];
}

/** 낱말만 세면 "보관 방법을 함께 알려주면 좋아요" 같은 문장이 섞여서, 더 물을 때 쓰는 말끝까지 본다 */
export const ASKED_ME = /(알려|말씀해)\s?(주시면|주세요|주시겠|주신다면)|알려\s?주면 (더|그)/;
export const ASK_THEM = /물어\s?보(세요|시|는|고|면|기)|여쭤|여쭈|여쭙|떠보|(직접|함께|같이) (고르|선택하)(게|시게|시도록|도록|는)/;
/** 걱정하지 말라는 말. "350ml가 무난" 처럼 크기나 색에 쓴 말도 세므로, 화면에는 그 상품이 무난하다가 아니라 "답에 있는 말"이라고 적는다 */
const SURE: [string, RegExp][] = [
  ["무난하다", /무난(?!하지 않)/],
  ["실패가 적다", /실패\s?(할|가|를|이|은|는|확률)*\s?(확률)?(이|가|을|를)?\s?(거의\s)?(없|적|낮|줄|덜|안)/],
  ["호불호가 적다", /호불호(가|는|도)?\s?(거의\s|크게\s)?(없|적|덜|안)/],
];
export const sureWord = (text: string) => SURE.find(([, re]) => re.test(text))?.[0] ?? null;

export function tallyGift(r: QuestionResult): GiftAsk | null {
  const items = new Map<string, GiftItem>();
  const boxes: GiftAsk["boxes"] = [];
  const askedMe: string[] = [];
  const askThem: string[] = [];
  const sure: NonNullable<GiftAsk["sure"]> = [];
  for (const a of AI_SERVICES) {
    const res = r.responses.find((x) => aiIdForModel(x.model_id) === a.id);
    if (!res?.response_text) continue;
    if (ASKED_ME.test(res.response_text)) askedMe.push(a.id);
    if (ASK_THEM.test(res.response_text)) askThem.push(a.id);
    const word = sureWord(res.response_text);
    if (word) sure.push({ ai: a.id, word });
    const said = res.entities
      .filter((e) => e.role === "answer" && !NOT_FOR_ALL_AGES.test(e.name))
      .sort((x, y) => (x.rank ?? 99) - (y.rank ?? 99));
    for (const e of said) {
      const it = items.get(e.slug) ?? { slug: e.slug, name: KO_NAME(e.name), by: [] };
      if (!it.by.includes(a.id)) it.by.push(a.id);
      items.set(e.slug, it);
    }
    boxes.push({ ai: a.id, item: said[0] && (said[0].rank ?? 99) <= FRONT ? said[0].slug : null });
  }
  if (boxes.filter((b) => b.item).length < 3) return null;
  const inBox = new Set(boxes.map((b) => b.item));
  const list = [...items.values()].sort((a, b) => Number(inBox.has(b.slug)) - Number(inBox.has(a.slug)) || b.by.length - a.by.length);
  return { slug: r.question.slug, text: r.question.text, boxes, items: list.slice(0, MAX_ITEMS), askedMe, askThem, sure };
}

/** AI 답에 영어로만 적히는 이름 */
const ALIAS: Record<string, string[]> = {
  burberry: ["버버리"], gucci: ["구찌"], hermès: ["에르메스", "hermes"], coach: ["코치"], toryburch: ["토리버치"], dior: ["디올"], chanel: ["샤넬"], cartier: ["까르띠에"],
  calvinklein: ["캘빈클라인"], loropiana: ["로로피아나"], godiva: ["고디바"], neuhaus: ["노이하우스"], osulloc: ["오설록"], stanley: ["스탠리"], locknlock: ["락앤락"],
  zojirushi: ["조지루시"], hydroflask: ["하이드로플라스크"], yeti: ["예티"], kinto: ["킨토"], bachacoffee: ["바샤커피"], lego: ["레고"], thermos: ["써모스"], jestina: ["제이에스티나"],
};

const KO_NAME = (name: string) => ALIAS[plain(name.replace(/\([^)]*\)/g, ""))]?.[0] ?? displayName(name);

export const plain = (s: string) => s.normalize("NFC").toLowerCase().replace(/[^0-9a-z가-힣à-ÿ]/g, "");

/** 견줄 이름들: 괄호 안의 다른 표기와 한글 이름까지 */
function namesOf(name: string): string[] {
  const parts = [name.replace(/\([^)]*\)/g, ""), ...[...name.matchAll(/\(([^)]*)\)/g)].map((m) => m[1])].map(plain);
  return [...new Set(parts.flatMap((p) => Object.entries(ALIAS).find(([en, ko]) => en === p || ko.includes(p))?.flat(2) ?? [p]))].filter((p) => p.length > 1);
}

/** 한글로 적든 영어로 적든 같은 글자로 맞춘다: "디올"과 "Dior" */
export const oneSpelling = (s: string) => Object.entries(ALIAS).reduce((t, [en, ko]) => ko.reduce((a, k) => a.replaceAll(k, en), t), s);

/** 적은 글에서 "장지갑", "세트" 같은 흔한 말을 뺀다. 남는 것이 없으면 상품 이름을 더 적어야 한다 */
export function cleanGift(typed: string, def: GiftDef): string {
  // "홍삼 정관장"에서 "홍삼정"까지 지우면 "관장"만 남는다
  let t = plain(typed).replace(/홍삼정(?=관장)/g, "정");
  for (const w of def.common) t = t.replaceAll(plain(w), "");
  return t.length > 1 ? t : "";
}

export function sameGift(typed: string, item: string, def: GiftDef): boolean {
  const mine = cleanGift(typed, def);
  if (!mine) return false;
  return namesOf(item).some((n) => {
    const it = cleanGift(n, def) || n;
    return it.includes(mine) || mine.includes(it);
  });
}

/** 가장 많이 겹친 상자: 이번 주 제일 뻔한 선물 */
export function topBox(ask: GiftAsk): { item: GiftItem; n: number; of: number } | null {
  const count = new Map<string, number>();
  for (const b of ask.boxes) if (b.item) count.set(b.item, (count.get(b.item) ?? 0) + 1);
  const top = [...count].sort((a, b) => b[1] - a[1])[0];
  const item = top && ask.items.find((i) => i.slug === top[0]);
  return item ? { item, n: top[1], of: ask.boxes.length } : null;
}

export const giftDef = (slug: string) => GIFTS.find((g) => g.slug === slug)!;

/** 세 사람이 저마다 다른 AI에게 묻고 맨 앞 추천을 산다면: AI를 고르는 모든 경우 중 둘 이상이 같은 선물을 들고 오는 경우 */
export function clashOdds(ask: GiftAsk): { clash: number; all: number } {
  const b = ask.boxes;
  let clash = 0;
  let all = 0;
  for (let i = 0; i < b.length; i++)
    for (let j = i + 1; j < b.length; j++)
      for (let k = j + 1; k < b.length; k++) {
        all++;
        const said = [b[i], b[j], b[k]].map((x) => x.item).filter(Boolean);
        if (new Set(said).size < said.length) clash++;
      }
  return { clash, all };
}

/** 선물 답 전체에서, 주는 사람에게 되물은 답과 받을 사람에게 물어보라고 한 답 */
export function askFact(gifts: GiftAsk[]) {
  const counted = gifts.filter((g) => g.askedMe);
  const sum = (f: (g: GiftAsk) => number) => counted.reduce((n, g) => n + f(g), 0);
  return { all: sum((g) => g.boxes.length), askedMe: sum((g) => g.askedMe!.length), askThem: sum((g) => g.askThem?.length ?? 0), asks: counted };
}

/** 걱정하지 말라는 말이 있는 답의 수와, 그러면서도 AI마다 맨 앞 추천이 가장 많이 갈린 질문 */
export function sureFact(gifts: GiftAsk[]) {
  const counted = gifts.filter((g) => g.sure);
  const best = counted
    .map((ask) => ({ ask, sure: ask.sure!.length, kinds: new Set(ask.boxes.flatMap((b) => b.item ?? [])).size, of: ask.boxes.length }))
    .filter((x) => x.sure >= 3 && x.kinds >= 3)
    .sort((a, b) => b.kinds - a.kinds || b.sure - a.sure)[0];
  return { all: counted.reduce((n, g) => n + g.boxes.length, 0), sure: counted.reduce((n, g) => n + g.sure!.length, 0), best: best ?? null };
}
