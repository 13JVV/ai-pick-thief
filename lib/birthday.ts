// 받을 사람의 생일: 음력이면 해마다 양력 날짜로 바꾸고, 2주 전에 떠보라고 알리는 달력 파일을 만든다.
import { PEOPLE, type Who } from "./keep.ts";

export interface Birthday {
  who: Who;
  month: number;
  day: number;
  lunar: boolean;
}

/** 며칠 전에 알릴지. 떠보고, 답을 받고, 사서 배송받을 시간 */
export const AHEAD = 14;
/** 달력에 몇 해 치를 담을지. 음력 생일은 해마다 양력 날짜가 달라 하나씩 적어야 한다 */
export const YEARS = 5;
const DAY = 86400_000;

export const birthdayWord = (who: Who) => (who === "친구" ? "생일" : "생신");

export function parseBirthday(q: { who?: string | null; month?: string | number | null; day?: string | number | null; lunar?: boolean }): Birthday | null {
  const [month, day] = [Number(q.month), Number(q.day)];
  const who = PEOPLE.find((p) => p === q.who);
  if (!who || !Number.isInteger(month) || !Number.isInteger(day) || month < 1 || month > 12 || day < 1) return null;
  const lunar = !!q.lunar;
  // 음력 한 달은 길어야 30일이다
  if (day > (lunar ? 30 : new Date(Date.UTC(2028, month, 0)).getUTCDate())) return null;
  return { who, month, day, lunar };
}

/** 한국 시각으로 오늘. 날짜만 다루므로 모두 UTC 자정으로 적는다 */
export const today = (now = Date.now()) => Math.floor((now + 9 * 3600_000) / DAY) * DAY;

// dangi 는 한국 음력이다. 중국 음력과 하루 어긋나는 해가 있다(2027년 설날은 2월 7일, 춘절은 2월 6일)
const DANGI = new Intl.DateTimeFormat("en-u-ca-dangi", { timeZone: "UTC", month: "numeric", day: "numeric" });
function lunarOf(ms: number) {
  const p = Object.fromEntries(DANGI.formatToParts(ms).map((x) => [x.type, x.value]));
  // 윤달은 "5bis"처럼 나온다. 생일은 평달에 지낸다
  return { month: /^\d+$/.test(p.month) ? Number(p.month) : 0, day: Number(p.day) };
}

/** from 부터 오는 생일을 양력 날짜로 n 번 */
export function nextBirthdays(b: Birthday, from: number, n: number): number[] {
  const out: number[] = [];
  if (!b.lunar) {
    for (let y = new Date(from).getUTCFullYear(); out.length < n; y++) {
      // 2월 29일은 없는 해에는 28일에 지낸다
      const ms = Math.min(Date.UTC(y, b.month - 1, b.day), Date.UTC(y, b.month, 0));
      if (ms >= from) out.push(ms);
    }
    return out;
  }
  for (let ms = from; out.length < n; ) {
    const l = lunarOf(ms);
    if (l.month !== b.month) ms += Math.max(1, 30 - l.day) * DAY;
    else if (l.day === b.day || (l.day === 29 && b.day === 30 && lunarOf(ms + DAY).day === 1)) {
      out.push(ms);
      ms += 330 * DAY;
    } else ms += DAY;
  }
  return out;
}

/** "2월 7일 일요일" */
export const dateText = (ms: number) => new Intl.DateTimeFormat("ko-KR", { timeZone: "UTC", month: "long", day: "numeric", weekday: "long" }).format(ms);

const ymd = (ms: number) => new Date(ms).toISOString().slice(0, 10).replaceAll("-", "");
const teaseUrl = (site: string, who: Who) => `${site}/?who=${encodeURIComponent(who)}`;
const remindTitle = (who: Who) => `${who} ${birthdayWord(who)} 2주 전, 선물 떠보기`;
const REMIND = "살까 말까 하는 선물을 최신 AI 추천 속에 숨겨 보내 보세요.";

/** 구글 달력에 바로 적는 주소. 한 번에 하나만 담을 수 있어 다음 알림 날짜만 넣는다 */
export function googleUrl(site: string, who: Who, birthday: number, from: number): string {
  const at = Math.max(birthday - AHEAD * DAY, from);
  const title = at === birthday - AHEAD * DAY ? remindTitle(who) : `${who} ${birthdayWord(who)} 선물 떠보기`;
  const q = new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${ymd(at)}/${ymd(at + DAY)}`, details: `${REMIND} ${teaseUrl(site, who)}` });
  return `https://calendar.google.com/calendar/render?${q}`;
}

/** 한 줄은 75바이트까지라 넘치면 다음 줄로 접는다(RFC 5545) */
function fold(line: string): string {
  let out = "", size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > 73) {
      out += "\r\n ";
      size = 1;
    }
    out += ch;
    size += n;
  }
  return out;
}

/** 달력 파일에서 쉼표와 쌍반점은 구분 기호라 앞에 빗금을 붙인다 */
const esc = (s: string) => s.replace(/[\\;,]/g, "\\$&");

/** 달력 파일. 해마다 생일 당일과 2주 전 알림(오전 9시)을 하나씩 넣는다 */
export function birthdayIcs(b: Birthday, site: string, now = Date.now()): string {
  const from = today(now);
  const word = birthdayWord(b.who);
  const stamp = `${new Date(now).toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;
  const id = `${PEOPLE.indexOf(b.who)}-${b.lunar ? "l" : "s"}${b.month}-${b.day}`;
  const event = (kind: string, ms: number, title: string, note: string) => [
    "BEGIN:VEVENT", `UID:${id}-${kind}-${ymd(ms)}@ai-pick-thief`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(ms)}`, `DTEND;VALUE=DATE:${ymd(ms + DAY)}`,
    `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(note)}`, "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, "TRIGGER:PT9H", "END:VALARM", "END:VEVENT",
  ];
  const lines = nextBirthdays(b, from, YEARS).flatMap((ms) => [
    ...(ms - AHEAD * DAY >= from ? event("ahead", ms - AHEAD * DAY, remindTitle(b.who), `${REMIND} ${teaseUrl(site, b.who)}`) : []),
    ...event("day", ms, `${b.who} ${word}`, b.lunar ? `음력 ${b.month}월 ${b.day}일` : `${b.month}월 ${b.day}일`),
  ]);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AI Pick Thief//KO", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", ...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
