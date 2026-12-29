// 카테고리, 질문, 브랜드 화면이 읽는 데이터 모으기
import type { AnswerItem, AnswerQuestion, AnswerSnap } from "../genrank/answers.ts";
import { displayName } from "../genrank/names.ts";
import type { BrandSnap, CategorySnap, Snapshot } from "../genrank/snapshot.ts";

export interface BrandPage {
  slug: string;
  name: string;
  /** 순위에 오른 카테고리(여러 곳일 수 있음) */
  ranks: { c: CategorySnap; b: BrandSnap }[];
  /** 나온 질문과 횟수 */
  asked: { q: AnswerQuestion; i: AnswerItem }[];
}

export function brandPage(slug: string, snap: Snapshot | null, now: AnswerSnap | null): BrandPage | null {
  const ranks = (snap?.categories ?? []).flatMap((c) => c.brands.filter((b) => b.slug === slug).map((b) => ({ c, b })));
  const asked = (now?.questions ?? []).flatMap((q) => q.items.filter((i) => i.slug === slug).map((i) => ({ q, i }))).sort((x, y) => y.i.n / y.q.asks - x.i.n / x.q.asks);
  const name = ranks[0]?.b.name ?? asked[0]?.i.name;
  return name ? { slug, name: displayName(name), ranks, asked } : null;
}

/** 사이트맵과 카테고리 화면에 올리는 브랜드 수. 순위 전체를 다시 배포하지 않으려고 상위 10개까지만 */
export const TOP_N = 10;

/** 주소의 한글 slug 풀기. 잘못된 % 표기는 그대로 둔다 */
export function decodeSlug(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
