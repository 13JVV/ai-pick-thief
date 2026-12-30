// 파티 만들기, 보기, 초인종 누르기. 선물 이름은 이 파일 밖으로도, 저장소로도 나가지 않는다.
import { randomBytes } from "node:crypto";
import { GameError } from "../economy/core.ts";
import { checkNickname, hasBanned } from "../economy/nickname.ts";
import { giftWords, keepUntil, ring, validDate, viewOf, type Party, type PartyView } from "../party.ts";
import { mark } from "./session.ts";
import { loadAnswers } from "./snapshot-service.ts";
import { getStore } from "./store.ts";

const str = (x: unknown, max: number) => (typeof x === "string" ? x.normalize("NFC").trim().slice(0, max) : "");
const validId = (id: string) => /^[A-Za-z0-9_-]{10}$/.test(id);

export async function createParty(input: { title?: unknown; date?: unknown }, now = Date.now()): Promise<{ id: string }> {
  const title = str(input.title, 16);
  if (title.length < 2) throw new GameError("title", "무슨 자리인지 두 글자 이상 적어 주세요");
  if (!/^[가-힣a-zA-Z0-9 ]+$/.test(title)) throw new GameError("title", "자리 이름은 한글, 영문, 숫자로 적어 주세요");
  if (hasBanned(title)) throw new GameError("title", "자리 이름에 쓸 수 없는 말이 있어요");
  const date = validDate(input.date, now);
  if (input.date && !date) throw new GameError("date", "날짜는 오늘부터 1년 안에서 골라 주세요");
  const id = randomBytes(8).toString("base64url").slice(0, 10);
  const party: Party = { id, v: 0, title, date, createdAt: now, until: keepUntil(date, now), guests: [] };
  if (!(await getStore().saveParty(party, null))) throw new GameError("busy", "다시 한 번 눌러 주세요", 409);
  return { id };
}

async function load(id: string, now: number): Promise<Party> {
  const p = validId(id) ? await getStore().getParty(id) : null;
  if (!p || p.until < now) throw new GameError("no_party", "이 파티를 찾을 수 없어요. 끝난 지 30일이 지나면 지워져요", 404);
  return p;
}

export async function readParty(id: string, guest: string | null, now = Date.now()): Promise<PartyView> {
  return viewOf(await load(id, now), guest);
}

export async function ringParty(id: string, guest: string, input: { name?: unknown; gift?: unknown }, now = Date.now()): Promise<PartyView> {
  const name = str(input.name, 12);
  const bad = checkNickname(name);
  if (bad) throw new GameError("name", bad.replace("닉네임", "이름"));
  const words = giftWords(str(input.gift, 24), (await loadAnswers()).now?.gifts ?? []);
  if (!words) throw new GameError("gift", "들고 갈 선물을 두 글자 이상 적어 주세요");
  // 파티마다 표시가 달라서, 저장소를 들여다봐도 다른 파티와 견줄 수 없다
  const tag = (w: string) => mark(`${id}|${w}`);
  const me = { id: guest, name, keys: words.keys.map(tag).sort(), kind: words.kind ? tag(`k|${words.kind}`) : null };
  // 여럿이 동시에 누르면 한 명씩 다시 읽고 저장한다
  for (let i = 0; i < 6; i++) {
    const p = await load(id, now);
    const next = ring(p, me, now);
    if (next === "full") throw new GameError("full", "이 파티는 12명까지 올 수 있어요");
    if (next === "rings") throw new GameError("rings", "초인종은 다섯 번까지 누를 수 있어요. 남의 선물을 알아맞히지 못하게 막아 두었어요");
    if (await getStore().saveParty(next, p.v)) return viewOf(next, guest);
  }
  throw new GameError("busy", "여럿이 한꺼번에 눌렀어요. 다시 눌러 주세요", 409);
}
