import { describe, expect, it } from "vitest";
import { LOUD_DB, WAKE, parseTries, quietest, rmsOf, roomLevel, sleepOf, smoothSpeed, startNight, step, tearNoise, toDb, verdict, type Try } from "./quiet.ts";

const run = (over: number, ms: number, n = startNight()) => {
  for (let t = 0; t < ms; t += 50) n = step(n, over, 50);
  return n;
};

describe("조용히 뜯기", () => {
  it("방의 평소 소리만으로는 20초가 지나도 깨지 않는다", () => {
    const n = run(4, 20_000);
    expect(n.wake).toBe(0);
    expect(verdict(n).title).toBe("완벽한 도둑");
  });
  it("큰 소리가 이어지면 깨고, 조용해지면 다시 잠든다", () => {
    expect(sleepOf(run(30, 1000).wake)).toBe("awake");
    const stirred = run(24, 500);
    expect(stirred.wake).toBeGreaterThan(25);
    expect(run(0, 6000, stirred).wake).toBe(0);
  });
  it("이어진 큰 소리는 한 번, 잦아들었다 다시 나면 두 번으로 센다", () => {
    let n = run(LOUD_DB + 2, 300);
    n = run(LOUD_DB - 3, 200, n);
    expect(n.bumps).toBe(1);
    n = run(0, 200, n);
    expect(run(LOUD_DB + 2, 100, n).bumps).toBe(2);
  });
  it("화면이 멈췄다 돌아와도 한 번에 깨지 않는다", () => {
    expect(step(startNight(), 30, 5000).wake).toBeLessThan(WAKE);
  });
  it("소리 세기를 데시벨로 바꾸고, 평소 소리는 기침 한 번에 흔들리지 않는다", () => {
    expect(rmsOf([0.1, -0.1])).toBeCloseTo(0.1);
    expect(toDb(0.1)).toBeCloseTo(-20);
    expect(toDb(0)).toBe(-100);
    expect(roomLevel([-50, -51, -49, -50, -10])).toBe(-50);
    expect(roomLevel([-100, -100])).toBe(-75);
  });
  it("연습에서는 빨리 뜯을수록 소리가 크다", () => {
    expect(tearNoise(0)).toBe(0);
    expect(tearNoise(8)).toBeLessThan(LOUD_DB);
    expect(tearNoise(60)).toBeGreaterThan(LOUD_DB);
  });
  it("막대를 한 칸씩 천천히 밀면 끊겨 움직여도 들키지 않고, 2초 만에 뜯으면 들킨다", () => {
    const pull = (everyMs: number) => {
      let n = startNight();
      let v = 0;
      for (let t = 16, at = 0; at < 100 && n.wake < WAKE; t += 16) {
        const to = Math.floor(t / everyMs);
        v = smoothSpeed(v, to - at, 16);
        at = to;
        n = step(n, tearNoise(v), 16);
      }
      return n.wake;
    };
    expect(pull(100)).toBeLessThan(60);
    expect(pull(20)).toBe(WAKE);
  });
  it("기록은 과자마다 최근 하나씩 조용한 순서로 놓고, 망가진 저장값은 버린다", () => {
    const t = (id: string, peak: number, at: number): Try => ({ id, name: id, peak, bumps: 0, woke: false, at });
    expect(quietest([t("a", 30, 1), t("b", 20, 1), t("a", 10, 2)]).map((x) => [x.id, x.peak])).toEqual([["a", 10], ["b", 20]]);
    expect(parseTries("{")).toEqual([]);
    expect(parseTries('[{"id":1},null]')).toEqual([]);
    expect(parseTries(JSON.stringify([t("a", 1, 1)]))).toHaveLength(1);
  });
});
