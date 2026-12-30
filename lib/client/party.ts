"use client";
// 이 기기에만 남기는 파티 기록. 내 선물 이름은 서버가 저장하지 않으므로 여기에서만 다시 보인다.
import type { PartyView } from "../party.ts";

export interface MyParty {
  id: string;
  title: string;
  date: string | null;
  name?: string;
  gift?: string;
}
const KEY = "apt_parties";
const CARRY = "apt_carry";

export function myParties(): MyParty[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as MyParty[];
  } catch {
    return [];
  }
}
export function keepParty(p: MyParty) {
  try {
    const old = myParties().find((x) => x.id === p.id);
    localStorage.setItem(KEY, JSON.stringify([{ ...old, ...p }, ...myParties().filter((x) => x.id !== p.id)].slice(0, 8)));
  } catch {
    // 저장을 막아 둔 브라우저에서도 파티는 된다
  }
}
/** 첫 화면에서 고른 선물을 파티까지 들고 간다. 주소에는 넣지 않는다(링크를 보내면 들키기 때문이다) */
export function carryGift(gift: string) {
  try {
    sessionStorage.setItem(CARRY, gift);
  } catch {}
}
export function carriedGift(): string {
  try {
    return sessionStorage.getItem(CARRY) ?? "";
  } catch {
    return "";
  }
}

/** 서버가 준 사람 말 오류는 그대로, 연결이 끊겼거나 늦으면 무엇을 할지 알려 준다 */
export async function api<T>(url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...(body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}), cache: "no-store", signal: AbortSignal.timeout(12_000) });
  } catch (e) {
    throw new Error(e instanceof Error && e.name === "TimeoutError" ? "답이 너무 늦어요. 다시 눌러 주세요" : "인터넷 연결을 확인하고 다시 눌러 주세요");
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !data) throw new Error(data?.error ?? "잠시 뒤 다시 눌러 주세요");
  return data;
}

export const readParty = (id: string) => api<PartyView>(`/api/party/${id}`);

export function dday(date: string, now = Date.now()): string {
  const day = (t: number) => Math.floor((t + 9 * 3600_000) / 86400_000);
  const n = day(Date.parse(`${date}T00:00:00+09:00`)) - day(now);
  return n === 0 ? "오늘" : n > 0 ? `${n}일 남음` : "지난 파티";
}
export const koDate = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일`;

/** 휴대폰 달력에 넣는 파일. 선물 이름은 넣지 않는다(달력을 같이 쓰는 가족에게 들키기 때문이다) */
export function calendarFile(p: { id: string; title: string; date: string }, url: string): string {
  const d = p.date.replaceAll("-", "");
  const end = new Date(Date.parse(`${p.date}T00:00:00Z`) + 86400_000).toISOString().slice(0, 10).replaceAll("-", "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AI pick thief//party//KO", "BEGIN:VEVENT", `UID:${p.id}@ai-pick-thief`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${end}`, `SUMMARY:${p.title} 선물 챙기기`, `URL:${url}`, "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-P3D", `DESCRIPTION:${p.title} 선물이 겹치는지 다시 보기`, "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}

export async function shareText(text: string, url: string): Promise<string> {
  try {
    if (navigator.share) await navigator.share({ text, url });
    else {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      return "복사했어요. 대화방에 붙여 넣으세요.";
    }
  } catch (e) {
    if (!(e instanceof Error && e.name === "AbortError")) return "보내지 못했어요. 주소를 복사해서 보내 주세요.";
  }
  return "";
}
