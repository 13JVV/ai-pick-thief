import { describe, expect, it } from "vitest";
import { birthdayIcs, nextBirthdays, parseBirthday, today, type Birthday } from "./birthday";

const day = (s: string) => Date.parse(`${s}T00:00:00Z`);
const text = (ms: number[]) => ms.map((m) => new Date(m).toISOString().slice(0, 10));
const lunar = (month: number, d: number): Birthday => ({ who: "엄마", month, day: d, lunar: true });

describe("생일 날짜", () => {
  it("한국 음력으로 바꾼다: 설날과 추석이 한국 달력과 같다", () => {
    expect(text(nextBirthdays(lunar(1, 1), day("2026-12-30"), 3))).toEqual(["2027-02-07", "2028-01-27", "2029-02-13"]);
    expect(text(nextBirthdays(lunar(8, 15), day("2026-01-01"), 3))).toEqual(["2026-09-25", "2027-09-15", "2028-10-03"]);
  });
  it("생일 당일이면 오늘을 돌려주고, 지났으면 다음 해로 넘어간다", () => {
    expect(text(nextBirthdays(lunar(1, 1), day("2027-02-07"), 1))).toEqual(["2027-02-07"]);
    expect(text(nextBirthdays(lunar(1, 1), day("2027-02-08"), 1))).toEqual(["2028-01-27"]);
  });
  it("음력 생일은 어느 날이든 해마다 한 번씩, 열 달에서 열네 달 사이에 온다", () => {
    for (let m = 1; m <= 12; m++)
      for (const d of [1, 15, 29, 30]) {
        const list = nextBirthdays(lunar(m, d), day("2026-12-30"), 5);
        for (let i = 1; i < list.length; i++) expect((list[i] - list[i - 1]) / 86400_000).toBeGreaterThan(350);
        for (let i = 1; i < list.length; i++) expect((list[i] - list[i - 1]) / 86400_000).toBeLessThan(390);
      }
  });
  it("2월 29일은 없는 해에 28일로 지낸다", () => {
    expect(text(nextBirthdays({ who: "친구", month: 2, day: 29, lunar: false }, day("2027-01-01"), 2))).toEqual(["2027-02-28", "2028-02-29"]);
  });
  it("오늘은 한국 시각으로 센다", () => {
    expect(text([today(Date.parse("2026-12-30T16:00:00Z"))])).toEqual(["2026-12-31"]);
  });
  it("없는 날짜와 모르는 사람은 받지 않는다", () => {
    expect(parseBirthday({ who: "엄마", month: "2", day: "30" })).toBeNull();
    expect(parseBirthday({ who: "엄마", month: "3", day: "31", lunar: true })).toBeNull();
    expect(parseBirthday({ who: "사장님", month: 3, day: 3 })).toBeNull();
    expect(parseBirthday({ who: "아빠", month: "3", day: "31" })).toEqual({ who: "아빠", month: 3, day: 31, lunar: false });
  });
});

describe("달력 파일", () => {
  const now = Date.parse("2027-01-30T03:00:00Z");
  it("생일마다 2주 전 알림을 붙이고, 이미 지난 알림은 넣지 않는다", () => {
    const ics = birthdayIcs(lunar(1, 1), "https://example.com", now);
    // 2월 7일은 2주가 안 남아 당일만 들어간다
    expect(ics).toContain("DTSTART;VALUE=DATE:20270207");
    expect(ics).not.toContain("DTSTART;VALUE=DATE:20270124");
    expect(ics).toContain("DTSTART;VALUE=DATE:20280113");
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(9);
    expect(ics.match(/BEGIN:VEVENT/g)!.length).toBe(ics.match(/END:VEVENT/g)!.length);
  });
  it("줄 끝과 줄 길이가 달력 규격에 맞는다", () => {
    const ics = birthdayIcs(lunar(1, 1), "https://example.com", now);
    for (const line of ics.split("\r\n")) {
      expect(line).not.toContain("\n");
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
    expect(ics.replaceAll("\r\n ", "")).toContain("SUMMARY:엄마 생신 2주 전\\, 선물 떠보기");
  });
});
