// 몰래 떠보기 만들기, 보기, 내준 순서 받기. 받을 사람에게 가는 응답에는 누가 고른 것인지 넣지 않는다.
import { randomBytes, randomInt } from "node:crypto";
import { GameError } from "../economy/core.ts";
import { hasBanned } from "../economy/nickname.ts";
import { ARTS, PEOPLE, SIZE, aiPicks, artOf, keepFor, validOrder, viewOf, type Art, type Keep, type KeepItem, type KeepView, type Who } from "../keep.ts";
import { loadAnswers } from "./snapshot-service.ts";
import { getStore } from "./store.ts";

const validId = (id: string) => /^[A-Za-z0-9_-]{10}$/.test(id);

function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function createKeep(owner: string, input: { who?: unknown; gift?: unknown; art?: unknown; cash?: unknown }, now = Date.now()): Promise<{ id: string }> {
  const who = PEOPLE.find((p) => p === input.who) as Who | undefined;
  if (!who) throw new GameError("who", "누구에게 줄 선물인지 골라 주세요");
  const gift = typeof input.gift === "string" ? input.gift.normalize("NFC").replace(/\s+/g, " ").trim() : "";
  if (gift.length < 2 || gift.length > 16) throw new GameError("gift", "살까 말까 하는 선물을 2~16글자로 적어 주세요");
  if (!/^[가-힣a-zA-Z0-9 &'-]+$/.test(gift)) throw new GameError("gift", "선물 이름은 한글, 영문, 숫자로 적어 주세요");
  if (hasBanned(gift)) throw new GameError("gift", "선물 이름에 쓸 수 없는 말이 있어요");
  const art = artOf(gift) ?? (typeof input.art === "string" && Object.hasOwn(ARTS, input.art) ? (input.art as Art) : null);
  if (!art) throw new GameError("art", "비슷한 그림을 하나 골라 주세요");
  const pack = (await loadAnswers()).now;
  const cash: KeepItem[] = input.cash === true && art !== "envelope" ? [{ name: "용돈 봉투", art: "envelope", from: "cash" }] : [];
  // 직접 고른 그림이 AI 것과 같으면 되도록 다른 종류로 채운다
  const all = aiPicks(pack?.gifts ?? [], who, SIZE, gift);
  const picks = all.sort((a, b) => Number(a.art === art) - Number(b.art === art)).slice(0, SIZE - 1 - cash.length);
  if (!pack || picks.length + cash.length + 1 < SIZE) throw new GameError("no_data", "이번 주 AI 추천을 아직 받지 못했어요. 잠시 뒤 다시 해 주세요", 503);
  const id = randomBytes(8).toString("base64url").slice(0, 10);
  const keep: Keep = { id, v: 0, owner, who, week: pack.weekLabel, items: shuffle([{ name: gift, art, from: "me" }, ...cash, ...picks]), order: null, createdAt: now, until: keepFor(now) };
  if (!(await getStore().saveKeep(keep, null))) throw new GameError("busy", "다시 한 번 눌러 주세요", 409);
  return { id };
}

async function load(id: string, now: number): Promise<Keep> {
  const k = validId(id) ? await getStore().getKeep(id) : null;
  if (!k || k.until < now) throw new GameError("no_keep", "이 떠보기를 찾을 수 없어요. 만든 지 2주가 지나면 지워져요", 404);
  return k;
}

export async function readKeep(id: string, viewer: string | null, now = Date.now()): Promise<KeepView> {
  return viewOf(await load(id, now), viewer);
}

/** 받을 사람이 다 고른 뒤 한 번만 받는다 */
export async function answerKeep(id: string, viewer: string | null, order: unknown, now = Date.now()): Promise<{ done: true }> {
  const k = await load(id, now);
  if (viewer === k.owner) throw new GameError("owner", "보낸 사람은 대신 고를 수 없어요", 403);
  if (k.order) throw new GameError("done", "이미 다 고른 떠보기예요", 409);
  const o = validOrder(order, k.items.length);
  if (!o) throw new GameError("order", "하나만 남을 때까지 골라 주세요");
  if (!(await getStore().saveKeep({ ...k, order: o }, k.v))) throw new GameError("done", "이미 다 고른 떠보기예요", 409);
  return { done: true };
}
