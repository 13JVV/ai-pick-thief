// Route Handler 공통: 세션 쿠키 확인, 게임 오류를 사람 말로 된 JSON 으로 바꾸기.
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { GameError } from "../economy/core.ts";
import { COOKIE, COOKIE_MAX_AGE, decodeSession, encodeSession, newPlayerId } from "./session.ts";
import { createPlayer } from "./game.ts";
import { getStore } from "./store.ts";

export async function sessionId(): Promise<string | null> {
  const jar = await cookies();
  return decodeSession(jar.get(COOKIE)?.value);
}

/** 세션이 없거나 플레이어가 지워졌으면 새로 만든다(가입 없이 바로 시작) */
export async function ensurePlayer(): Promise<string> {
  const jar = await cookies();
  const id = decodeSession(jar.get(COOKIE)?.value);
  if (id && (await getStore().getPlayer(id))) return id;
  const newId = newPlayerId();
  await createPlayer(newId);
  jar.set(COOKIE, encodeSession(newId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
  return newId;
}

const GUEST = "apt_guest";

/** 떠보기를 쓰는 사람 번호. 게임 플레이어와 따로 둔다(떠보기를 한다고 가게가 생기지 않게) */
export async function guestId(): Promise<string | null> {
  return decodeSession((await cookies()).get(GUEST)?.value);
}

export async function ensureGuest(): Promise<string> {
  const old = await guestId();
  if (old) return old;
  const id = newPlayerId();
  (await cookies()).set(GUEST, encodeSession(id), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: COOKIE_MAX_AGE });
  return id;
}

export async function requirePlayer(): Promise<string> {
  const id = await sessionId();
  if (!id) throw new GameError("no_session", "세션이 끝났어요. 새로고침해 주세요", 401);
  return id;
}

export function ok(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, { ...init, headers: { "Cache-Control": "no-store", ...(init?.headers ?? {}) } });
}

export function fail(e: unknown) {
  if (e instanceof GameError) return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
  console.error(e);
  return NextResponse.json({ error: "서버에 문제가 생겼어요. 저장된 것은 그대로예요. 잠시 후 다시 시도해 주세요", code: "server" }, { status: 500 });
}

export async function handle(fn: () => Promise<unknown>) {
  try {
    return ok(await fn());
  } catch (e) {
    return fail(e);
  }
}

export async function readJson<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new GameError("bad", "잘못된 요청이에요");
  }
}
