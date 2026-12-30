// 익명 세션: 가입 없이 바로 시작. 플레이어 id 를 HMAC 서명한 httpOnly 쿠키로 기기에 저장한다.
// (기획안 6.7의 Supabase 익명 인증 대신, 서버가 직접 서명한 쿠키를 쓴다: 브라우저가 DB 에 직접 닿지 않게 하기 위함)
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const COOKIE = "apt_sid";
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.VERCEL || (process.env.NODE_ENV === "production" && !process.env.GAME_DEMO_DATA)) throw new Error("SESSION_SECRET 이 필요합니다");
  return "dev-only-session-secret-do-not-use";
}

function sign(id: string) {
  return createHmac("sha256", secret()).update(id).digest("base64url");
}

/** 되돌릴 수 없는 표시. 한 사람을 두 번 세지 않으려고 번호 대신 이것만 저장한다 */
export function mark(text: string) {
  return createHmac("sha256", secret()).update(`mark:${text}`).digest("base64url").slice(0, 22);
}

export function newPlayerId() {
  return randomBytes(12).toString("base64url");
}

export function encodeSession(id: string) {
  return `${id}.${sign(id)}`;
}

export function decodeSession(value: string | undefined | null): string | null {
  if (!value) return null;
  const i = value.lastIndexOf(".");
  if (i <= 0) return null;
  const id = value.slice(0, i);
  const sig = Buffer.from(value.slice(i + 1));
  const expect = Buffer.from(sign(id));
  if (sig.length !== expect.length || !timingSafeEqual(sig, expect)) return null;
  return id;
}
