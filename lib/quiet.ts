// 조용히 뜯기의 규칙: 방의 평소 소리보다 얼마나 커졌는지로 자는 사람이 깨는 정도를 정한다.
// 휴대폰 마이크는 기기마다 감도가 달라 절대 데시벨을 재지 못한다. 그래서 늘 '평소 소리와의 차이'만 쓴다.
import type { AnswerSnap } from "./genrank/answers.ts";
import { displayName, shelfReady } from "./genrank/names.ts";

/** 이만큼 커지기 전까지는 방의 소리로 본다 */
export const FLOOR_DB = 6;
/** 이보다 크면 뒤척이는 큰 소리로 센다 */
export const LOUD_DB = 18;
export const WAKE = 100;
export const LISTEN_MS = 2000;
export const LIMIT_MS = 20_000;

export interface Night {
  /** 0(깊은 잠)부터 100(깸) */
  wake: number;
  /** 평소보다 가장 커진 정도 */
  peak: number;
  /** 큰 소리를 낸 횟수(이어진 소리는 한 번) */
  bumps: number;
  loud: boolean;
  ms: number;
}

export const startNight = (): Night => ({ wake: 0, peak: 0, bumps: 0, loud: false, ms: 0 });

/** 소리의 세기(0~1 진폭의 평균) → 데시벨. 완전한 무음은 -100으로 둔다 */
export function toDb(rms: number): number {
  return rms > 1e-5 ? 20 * Math.log10(rms) : -100;
}

export function rmsOf(buf: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return buf.length ? Math.sqrt(s / buf.length) : 0;
}

/** 방의 평소 소리: 가운데 값이라 재는 동안 기침 한 번 해도 크게 흔들리지 않는다 */
export function roomLevel(dbs: number[]): number {
  if (!dbs.length) return -60;
  const s = [...dbs].sort((a, b) => a - b);
  return Math.max(-75, s[Math.floor(s.length / 2)]);
}

/** dt 동안 평소보다 over 만큼 큰 소리가 났을 때. 조용하면 다시 잠든다 */
export function step(n: Night, over: number, dt: number): Night {
  const sec = Math.min(dt, 200) / 1000;
  const x = Math.max(0, over - FLOOR_DB);
  const wake = Math.min(WAKE, Math.max(0, n.wake + (x > 0 ? x * 5 : -9) * sec));
  // 큰 소리가 조금 잦아든 정도로는 새 소리로 세지 않는다
  const loud = over >= LOUD_DB || (n.loud && over > LOUD_DB - 6);
  return { wake, peak: Math.max(n.peak, over), bumps: n.bumps + (loud && !n.loud ? 1 : 0), loud, ms: n.ms + dt };
}

export type Sleep = "deep" | "stir" | "peek" | "awake";
export function sleepOf(wake: number): Sleep {
  if (wake >= WAKE) return "awake";
  return wake >= 60 ? "peek" : wake >= 25 ? "stir" : "deep";
}

/** 화면에서 연습할 때: 1초에 봉지의 몇 %를 뜯는지 → 소리. 빠를수록 크다 */
export const tearNoise = (percentPerSec: number) => (percentPerSec <= 0 ? 0 : Math.min(40, 2 + percentPerSec * 0.35));

/** 막대는 한 칸씩 끊겨 움직이므로 순간 속도 대신 0.25초쯤의 평균 속도를 쓴다 */
export const smoothSpeed = (v: number, moved: number, dt: number) => (dt > 0 ? v + ((moved / dt) * 1000 - v) * Math.min(1, dt / 250) : v);

export function verdict(n: Night): { title: string; text: string } {
  if (n.wake >= WAKE) return { title: "들켰어요", text: "봉지를 한 번에 당기지 말고, 가위로 자르거나 다른 방에서 그릇에 옮겨 오세요." };
  if (n.bumps === 0) return { title: "완벽한 도둑", text: "아무도 못 들었어요. 이 방법 그대로 뜯으면 돼요." };
  if (n.bumps <= 2) return { title: "아슬아슬했어요", text: "큰 소리가 몇 번 났어요. 그 순간만 천천히 하면 다음엔 안 들켜요." };
  return { title: "간이 큰 도둑", text: "큰 소리가 자주 났어요. 미리 그릇에 덜어 두면 봉지 소리를 피할 수 있어요." };
}

// ── 내 기록 ──

export interface Try {
  id: string;
  name: string;
  peak: number;
  bumps: number;
  woke: boolean;
  at: number;
}

/** 과자마다 가장 최근 기록 하나씩, 조용한 순서 */
export function quietest(tries: Try[]): Try[] {
  const last = new Map<string, Try>();
  for (const t of tries) if (!last.has(t.id) || last.get(t.id)!.at < t.at) last.set(t.id, t);
  return [...last.values()].sort((a, b) => a.peak - b.peak || a.bumps - b.bumps);
}

export function parseTries(raw: string | null): Try[] {
  try {
    const v: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(v)) return [];
    return v.filter((t): t is Try => !!t && typeof t.id === "string" && typeof t.name === "string" && Number.isFinite(t.peak) && Number.isFinite(t.bumps) && Number.isFinite(t.at)).slice(-60);
  } catch {
    return [];
  }
}

// ── 뜯을 과자 ──

const ASKS = ["food-snacks-best-office-snack", "food-snacks-best-general-3", "food-snacks-best-general-2"];

export interface Bagged {
  id: string;
  name: string;
  cat: string;
  n: number;
  asks: number;
  q: { slug: string; text: string };
}

export function snacksToOpen(a: AnswerSnap, max = 6): Bagged[] {
  const real = ASKS.map((s) => a.questions.find((q) => q.slug === s)).filter((q) => !!q);
  const qs = real.length ? real : a.questions.slice(0, 3);
  const lists = qs.map((q) => q.items.filter((i) => i.n > 1 && shelfReady(i.name)).map((i) => ({ id: i.id, name: displayName(i.name), cat: q.cat, n: i.n, asks: q.asks, q: { slug: q.slug, text: q.text } })));
  const out: Bagged[] = [];
  for (let i = 0; out.length < max && lists.some((l) => i < l.length); i++)
    for (const l of lists) if (l[i] && out.length < max && !out.some((x) => x.id === l[i].id || x.name === l[i].name)) out.push(l[i]);
  return out;
}

/**
 * 2026-53주 스낵과 과자 질문 10개의 답 60개를 2026-12-29에 센 값.
 * 소리: 소음, 시끄, 조용, 소리, 바스락, 부스럭 / 바삭함: 바삭, 아삭, 크런치, 크리스피(영어 표기 포함)
 */
export const SOUND_FACT = { weekLabel: "2026-53주", questions: 10, answers: 60, crispy: 39, sound: 0, office: { slug: "food-snacks-best-office-snack", text: "사무실 간식으로 인기 있는 과자 추천해 줘", answers: 6 } };
