// 몰래 떠보기 만들기, 함께 숨기기, 내준 순서 받기, 무엇을 지켰는지 세기.
// 받을 사람에게 가는 응답에는 누가 고른 것인지 넣지 않는다.
import { randomBytes, randomInt } from "node:crypto";
import { GameError } from "../economy/core.ts";
import { hasBanned } from "../economy/nickname.ts";
import { ARTS, KIND, PEOPLE, SIZE, aiPicks, artOf, countRound, hideMore, keepFor, kindPicks, validGone, validOrder, viewOf, type Art, type Keep, type KeepItem, type KeepView, type Tally, type Who } from "../keep.ts";
import { mark } from "./session.ts";
import { loadAnswers } from "./snapshot-service.ts";
import { getStore } from "./store.ts";

const validId = (id: string) => /^[A-Za-z0-9_-]{10}$/.test(id);
const newId = () => randomBytes(8).toString("base64url").slice(0, 10);

function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function readGift(input: { gift?: unknown; art?: unknown }, kindArt?: Art): { gift: string; art: Art } {
  const gift = typeof input.gift === "string" ? input.gift.normalize("NFC").replace(/\s+/g, " ").trim() : "";
  if (gift.length < 2 || gift.length > 16) throw new GameError("gift", "살까 말까 하는 선물을 2~16글자로 적어 주세요");
  if (!/^[가-힣a-zA-Z0-9 &'-]+$/.test(gift)) throw new GameError("gift", "선물 이름은 한글, 영문, 숫자로 적어 주세요");
  if (hasBanned(gift)) throw new GameError("gift", "선물 이름에 쓸 수 없는 말이 있어요");
  const art = kindArt ?? artOf(gift) ?? (typeof input.art === "string" && Object.hasOwn(ARTS, input.art) ? (input.art as Art) : null);
  if (!art) throw new GameError("art", "비슷한 그림을 하나 골라 주세요");
  return { gift, art };
}

export async function createKeep(owner: string, input: { who?: unknown; gift?: unknown; art?: unknown; cash?: unknown; kind?: unknown }, now = Date.now()): Promise<{ id: string; until: number }> {
  const who = PEOPLE.find((p) => p === input.who) as Who | undefined;
  if (!who) throw new GameError("who", "누구에게 줄 선물인지 골라 주세요");
  const kind = typeof input.kind === "string" && Object.hasOwn(KIND, input.kind) ? input.kind : null;
  const { gift, art } = readGift(input, kind ? KIND[kind].art : undefined);
  const pack = (await loadAnswers()).now;
  const cash: KeepItem[] = input.cash === true && art !== "envelope" ? [{ name: "용돈 봉투", art: "envelope", from: "cash" }] : [];
  const ask = kind && pack?.gifts?.find((g) => g.slug === kind);
  // 직접 고른 그림이 AI 것과 같으면 되도록 다른 종류로 채운다
  const all = ask ? kindPicks(ask, SIZE, gift) : aiPicks(pack?.gifts ?? [], who, SIZE, gift).sort((a, b) => Number(a.art === art) - Number(b.art === art));
  const picks = all.slice(0, SIZE - 1 - cash.length);
  if (!pack || picks.length + cash.length + 1 < SIZE) throw new GameError("no_data", "이번 주 AI 추천을 아직 받지 못했어요. 잠시 뒤 다시 해 주세요", 503);
  const id = newId();
  const keep: Keep = { id, v: 0, givers: [owner], join: newId(), who, week: pack.weekLabel, items: shuffle([{ name: gift, art, from: "me", by: [owner] }, ...cash, ...picks]), order: null, createdAt: now, until: keepFor(now) };
  if (!(await getStore().saveKeep(keep, null))) throw new GameError("busy", "다시 한 번 눌러 주세요", 409);
  return { id, until: keep.until };
}

async function load(id: string, now: number): Promise<Keep> {
  const k = validId(id) ? await getStore().getKeep(id) : null;
  if (!k || k.until < now) throw new GameError("no_keep", "이 떠보기를 찾을 수 없어요. 만든 지 2주가 지나면 지워져요", 404);
  return k;
}

export async function readKeep(id: string, viewer: string | null, join?: string, now = Date.now()): Promise<KeepView> {
  const k = await load(id, now);
  // 지켜볼 수 있는 사람은 숨긴 사람뿐이다. 고르는 중을 못 읽어도 나머지는 보여 준다
  const live = !k.order && viewer && k.givers.includes(viewer) ? await getStore().getLive(id).catch(() => null) : null;
  return viewOf(k, viewer, join, live, now);
}

/** 함께 숨기기. 초대 주소를 받은 사람만 할 수 있다 */
export async function joinKeep(id: string, giver: string, input: { join?: unknown; gift?: unknown; art?: unknown }, now = Date.now()): Promise<{ until: number }> {
  for (let i = 0; i < 6; i++) {
    const k = await load(id, now);
    if (input.join !== k.join) throw new GameError("join", "초대 주소가 잘렸어요. 다시 받아 주세요", 403);
    if (k.givers.includes(giver)) return { until: k.until };
    // 한 종류만 있는 진열장이면 그 그림을 그대로 쓴다
    const arts = new Set(k.items.filter((x) => x.from === "ai").map((x) => x.art));
    const { gift, art } = readGift(input, arts.size === 1 ? [...arts][0] : undefined);
    const next = hideMore(k, giver, gift, art);
    if (next === "done") throw new GameError("done", "이미 다 고른 뒤라 더 숨길 수 없어요", 409);
    if (next === "full") throw new GameError("full", "세 사람까지만 함께 숨길 수 있어요", 409);
    if (await getStore().saveKeep(next, k.v)) return { until: k.until };
  }
  throw new GameError("busy", "여럿이 한꺼번에 눌렀어요. 다시 눌러 주세요", 409);
}

/** 고르는 동안 지금까지 내준 자리. 마지막에 온 것만 남긴다 */
export async function followKeep(id: string, viewer: string | null, input: { gone?: unknown; v?: unknown }, now = Date.now()): Promise<{ ok: true }> {
  const k = await load(id, now);
  if (viewer && k.givers.includes(viewer)) throw new GameError("owner", "숨긴 사람은 대신 고를 수 없어요", 403);
  if (k.order) throw new GameError("done", "이미 다 고른 진열장이에요", 409);
  if (input.v !== k.v) throw new GameError("changed", "그사이 진열장이 바뀌었어요. 다시 골라 주세요", 409);
  const gone = validGone(input.gone, k.items.length);
  if (!gone) throw new GameError("order", "내준 자리를 알 수 없어요");
  await getStore().saveLive({ id, v: k.v, gone, at: now, until: k.until });
  return { ok: true };
}

/** 받을 사람이 다 고른 뒤 한 번만 받는다 */
export async function answerKeep(id: string, viewer: string | null, input: { order?: unknown; v?: unknown }, now = Date.now()): Promise<{ done: true }> {
  const k = await load(id, now);
  if (viewer && k.givers.includes(viewer)) throw new GameError("owner", "숨긴 사람은 대신 고를 수 없어요", 403);
  if (k.order) throw new GameError("done", "이미 다 고른 진열장이에요", 409);
  // 고르는 사이에 누가 선물을 더 숨기면 자리의 뜻이 달라진다
  if (input.v !== k.v) throw new GameError("changed", "그사이 진열장이 바뀌었어요. 다시 골라 주세요", 409);
  const order = validOrder(input.order, k.items.length);
  if (!order) throw new GameError("order", "하나만 남을 때까지 골라 주세요");
  if (!(await getStore().saveKeep({ ...k, order }, k.v))) throw new GameError("changed", "그사이 진열장이 바뀌었어요. 다시 골라 주세요", 409);
  // 세는 데 실패해도 답은 이미 남았다
  await count("real", now, null, k.items.map((i) => i.from), k.items[order.at(-1)!].from).catch((e) => console.error(e));
  return { done: true };
}

const MAX_VOTERS = 4000;
const playId = (week: string) => `play-${week.replace(/\D/g, "")}`;

async function count(id: string, now: number, voter: string | null, keys: string[], kept: string): Promise<Tally> {
  for (let i = 0; i < 6; i++) {
    const old = await getStore().getTally(id);
    const t: Tally = old ?? { id, v: 0, until: 0, rounds: 0, seen: {}, voters: [] };
    if (voter && (t.voters.includes(voter) || t.voters.length >= MAX_VOTERS)) return t;
    const next = { ...countRound(t, keys, kept), until: now + 365 * 86400_000, voters: voter ? [...t.voters, voter] : t.voters };
    if (await getStore().saveTally(next, old ? old.v : null)) return next;
  }
  throw new GameError("busy", "잠시 뒤 다시 해 주세요", 409);
}

/** 첫 화면 놀이에서 무엇을 지켰는지 센다. 한 사람은 한 주에 한 번만 세고, 그 물건을 지킨 사람 수를 돌려준다 */
export async function playRound(guest: string, input: { order?: unknown; week?: unknown }, now = Date.now()): Promise<{ rounds: number; same: number }> {
  const pack = (await loadAnswers()).now;
  const picks = aiPicks(pack?.gifts ?? [], "엄마", SIZE);
  const order = validOrder(input.order, picks.length);
  if (!pack || !order || picks.length < SIZE) throw new GameError("order", "하나만 남을 때까지 골라 주세요");
  if (input.week !== pack.weekLabel) throw new GameError("week", "새 주 추천이 나왔어요. 새로고침해 주세요", 409);
  const key = (i: number) => picks[i].slug!;
  const kept = key(order.at(-1)!);
  const id = playId(pack.weekLabel);
  const t = await count(id, now, mark(`${id}|${guest}`).slice(0, 12), order.map(key), kept);
  return { rounds: t.rounds, same: t.seen[kept]?.[1] ?? 0 };
}

export async function tallies(week: string): Promise<{ play: Tally | null; real: Tally | null }> {
  const [play, real] = await Promise.all([getStore().getTally(playId(week)), getStore().getTally("real")]);
  return { play, real };
}
