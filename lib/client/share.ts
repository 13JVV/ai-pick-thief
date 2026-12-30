"use client";
// 링크 보내기, 서버 부르기, 내가 만든 떠보기와 생일을 이 기기에 적어 두기
import { parseBirthday, type Birthday } from "@/lib/birthday";

export interface MyKeep {
  id: string;
  who: string;
  gift: string;
  /** 결과를 이미 열어 봤으면 true */
  read?: boolean;
  /** 이 시각이 지나면 서버에서도 지워진다 */
  until: number;
}
const KEY = "apt_keeps";

export function myKeeps(now = Date.now()): MyKeep[] {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? "[]") as MyKeep[]).filter((k) => k.until > now);
  } catch {
    return [];
  }
}
export function rememberKeep(k: MyKeep) {
  try {
    localStorage.setItem(KEY, JSON.stringify([k, ...myKeeps().filter((x) => x.id !== k.id)].slice(0, 6)));
  } catch {
    // 저장을 막아 둔 브라우저에서는 링크를 직접 간직해야 한다
  }
}
/** 결과를 열어 봤다고 적어 둔다 */
export function markRead(id: string) {
  const k = myKeeps().find((x) => x.id === id);
  if (k && !k.read) rememberKeep({ ...k, read: true });
}

/** 서버가 준 사람 말 오류는 그대로, 연결이 끊겼거나 늦으면 무엇을 할지 알려 준다 */
export async function api<T>(url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...(body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}), cache: "no-store", signal: AbortSignal.timeout(12_000) });
  } catch (e) {
    throw new Error(e instanceof Error && e.name === "TimeoutError" ? "답이 너무 늦어요. 다시 눌러 주세요" : "인터넷 연결을 확인하고 다시 눌러 주세요");
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string; code?: string }) | null;
  if (!res.ok || !data) throw Object.assign(new Error(data?.error ?? "잠시 뒤 다시 눌러 주세요"), { code: data?.code });
  return data;
}

/** 보내고 나서 보여 줄 말을 돌려준다. 공유 창을 그냥 닫았으면 빈 글. url 이 없으면 글만 보낸다 */
export async function shareText(text: string, done: string, url?: string): Promise<string> {
  try {
    if (navigator.share) await navigator.share({ text, url });
    else {
      await navigator.clipboard.writeText(url ? `${text}\n${url}` : text);
      return "복사했어요. 대화방에 붙여 넣으세요.";
    }
  } catch (e) {
    if (!(e instanceof Error && e.name === "AbortError")) return url ? "보내지 못했어요. 주소를 복사해서 보내 주세요." : "보내지 못했어요. 글을 길게 눌러 복사해 주세요.";
    return "";
  }
  return done;
}

export const DAYS = "apt_days";
/** 이 기기에 적어 둔 생일. 받을 사람마다 하나씩 */
export function myDays(): Birthday[] {
  try {
    return (JSON.parse(localStorage.getItem(DAYS) ?? "[]") as Birthday[]).flatMap((b) => parseBirthday(b) ?? []);
  } catch {
    return [];
  }
}
/** 적어 두었으면 true */
export function saveDays(list: Birthday[]): boolean {
  try {
    localStorage.setItem(DAYS, JSON.stringify(list));
    dispatchEvent(new Event(DAYS));
    return true;
  } catch {
    // 저장을 막아 둔 브라우저에서도 달력에는 담을 수 있다
    return false;
  }
}
