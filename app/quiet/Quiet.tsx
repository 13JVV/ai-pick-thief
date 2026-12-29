"use client";
// 조용히 뜯기: 마이크로 실제 봉지 소리를 재거나, 마이크 없이 화면에서 연습한다.
// 소리는 크기만 계산하고 버린다(녹음, 전송 없음).
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandCharacter } from "@/app/_components/BrandCharacter";
import { GameIcon } from "@/app/_components/GameIcon";
import { Thief } from "@/app/_components/Thief";
import { haptic } from "@/lib/client/fx";
import { josa } from "@/lib/client/format";
import { GAME_CATEGORIES } from "@/lib/genrank/config";
import { LIMIT_MS, LISTEN_MS, LOUD_DB, WAKE, parseTries, quietest, rmsOf, roomLevel, sleepOf, smoothSpeed, startNight, step, tearNoise, toDb, verdict, type Bagged, type Night, type Try } from "@/lib/quiet";
import { Room } from "./Room";
import s from "./quiet.module.css";

type Phase = "pick" | "asking" | "listen" | "tear" | "done";
const KEY = "apt_quiet";
const colorOf = (cat: string) => GAME_CATEGORIES.find((c) => c.key === cat)?.color;

export function Quiet({ snacks, weekLabel, demo }: { snacks: Bagged[]; weekLabel: string; demo: boolean }) {
  const [pick, setPick] = useState(snacks[0]);
  const [phase, setPhase] = useState<Phase>("pick");
  const [practice, setPractice] = useState(false);
  const [night, setNight] = useState<Night>(startNight);
  const [over, setOver] = useState(0);
  const [torn, setTorn] = useState(0);
  const [err, setErr] = useState("");
  const [tries, setTries] = useState<Try[]>([]);
  const stop = useRef<(() => void) | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const tornNow = useRef(0);

  useEffect(() => {
    // 저장된 기록은 브라우저에만 있어서 화면이 뜬 뒤에 읽는다
    const t = setTimeout(() => setTries(parseTries(localStorage.getItem(KEY))), 0);
    return () => {
      clearTimeout(t);
      stop.current?.();
    };
  }, []);

  const finish = useCallback(
    (n: Night, real: boolean) => {
      stop.current?.();
      stop.current = null;
      setNight(n);
      setOver(0);
      setPhase("done");
      if (n.wake >= WAKE) haptic(80);
      if (!real) return;
      const next = [...parseTries(localStorage.getItem(KEY)), { id: pick.id, name: pick.name, peak: Math.round(n.peak), bumps: n.bumps, woke: n.wake >= WAKE, at: Date.now() }].slice(-60);
      localStorage.setItem(KEY, JSON.stringify(next));
      setTries(next);
    },
    [pick],
  );

  const reset = (withPractice: boolean) => {
    stop.current?.();
    setErr("");
    setNight(startNight());
    setOver(0);
    setTorn(0);
    tornNow.current = 0;
    setPractice(withPractice);
    box.current?.scrollIntoView({ block: "start" });
  };

  /** read 가 돌려주는 '평소보다 커진 정도'를 매 프레임 먹인다 */
  const play = (read: (dt: number) => number, real: boolean, cleanup: () => void) => {
    let n = startNight();
    let last = performance.now();
    let raf = 0;
    const end = () => {
      cancelAnimationFrame(raf);
      cleanup();
    };
    const tick = (t: number) => {
      const dt = t - last;
      last = t;
      const o = read(dt);
      n = step(n, o, dt);
      setNight(n);
      setOver(o);
      if (n.wake >= WAKE || n.ms >= LIMIT_MS || (!real && tornNow.current >= 100)) return finish(n, real);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    stop.current = end;
  };

  const startPractice = () => {
    reset(true);
    setPhase("tear");
    let before = 0;
    let v = 0;
    play((dt) => {
      v = smoothSpeed(v, tornNow.current - before, dt);
      before = tornNow.current;
      return tearNoise(v);
    }, false, () => {});
  };

  const startMic = async () => {
    reset(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setErr("이 브라우저에서는 마이크를 쓸 수 없어요. 아래에서 연습으로 해 보세요.");
      setPhase("pick");
      return;
    }
    setPhase("asking");
    let alive = true;
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    let raf = 0;
    const cleanup = () => {
      alive = false;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      if (ctx && ctx.state !== "closed") void ctx.close();
    };
    stop.current = cleanup;
    try {
      // 통화용 보정이 켜져 있으면 작은 소리는 지우고 큰 소리는 줄여서 비교가 안 된다
      const got = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      stream = got;
      if (!alive) return cleanup();
      ctx = new AudioContext();
      await ctx.resume();
      if (!alive) return cleanup();
      const an = ctx.createAnalyser();
      an.fftSize = 2048;
      ctx.createMediaStreamSource(got).connect(an);
      const buf = new Float32Array(an.fftSize);
      const level = () => {
        an.getFloatTimeDomainData(buf);
        return toDb(rmsOf(buf));
      };
      setPhase("listen");
      const heard: number[] = [];
      const from = performance.now();
      const listen = (t: number) => {
        if (!alive) return;
        // 마이크가 켜질 때 나는 소리는 뺀다
        if (t - from > 300) heard.push(level());
        if (t - from < LISTEN_MS + 300) {
          raf = requestAnimationFrame(listen);
          return;
        }
        const room = roomLevel(heard);
        setPhase("tear");
        play(() => Math.max(0, level() - room), true, cleanup);
      };
      raf = requestAnimationFrame(listen);
    } catch (e) {
      cleanup();
      if (stop.current === cleanup) stop.current = null;
      const name = e instanceof Error ? e.name : "";
      setErr(name === "NotAllowedError" ? "마이크를 허용하지 않아서 잴 수 없어요. 주소창 옆 설정에서 허용하거나 연습으로 해 보세요." : name === "NotFoundError" ? "마이크를 찾지 못했어요. 연습으로 해 보세요." : "마이크를 켜지 못했어요. 다른 앱이 쓰고 있는지 확인하고 다시 눌러 주세요.");
      setPhase("pick");
    }
  };

  const quit = () => {
    stop.current?.();
    stop.current = null;
    setPhase("pick");
    setNight(startNight());
    setOver(0);
  };

  const sleep = sleepOf(night.wake);
  const v = verdict(night);
  const board = quietest(tries);
  const busy = phase === "asking" || phase === "listen" || phase === "tear";
  const line = {
    pick: `${josa(pick.name, ["을", "를"])} 준비했어요`,
    asking: "마이크를 허용해 주세요",
    listen: "쉿, 방의 평소 소리를 듣고 있어요",
    tear: practice ? "막대를 천천히 끝까지 미세요" : "지금 뜯으세요",
    done: v.title,
  }[phase];

  return (
    <section ref={box} aria-label="조용히 뜯기" className="mt-3 scroll-mt-2">
      <Room sleep={sleep} over={over} torn={phase === "done" ? (night.wake >= WAKE ? 0.5 : 1) : practice ? torn / 100 : phase === "tear" ? 0.35 : 0} thief={<Thief size={74} />}>
        <p className={s.line} role="status" data-testid="line">
          {line}
        </p>
      </Room>

      {phase === "pick" && (
        <>
          {err && (
            <p className="mt-3 text-[14px] font-bold leading-snug text-bad" role="alert">
              {err}
            </p>
          )}
          <h2 className="mt-4 text-[15px] font-extrabold">어떤 과자를 뜯나요?</h2>
          <ul className="mt-2 grid grid-cols-2 gap-2">
            {snacks.map((x) => (
              <li key={x.id}>
                <button className={s.snack} aria-pressed={x.id === pick.id} onClick={() => setPick(x)} data-testid="snack">
                  <BrandCharacter category={x.cat} name={x.name} color={colorOf(x.cat)} rarity="common" size={38} />
                  <span className="min-w-0">
                    {x.name}
                    <span className="block text-[12px] font-medium text-fg/75">
                      AI 답 {x.asks}번 중 {x.n}번
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-[12px] text-fg/75">
            {weekLabel} AI 추천 기준.{" "}
            <Link href={`/q/${pick.q.slug}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
              {pick.q.text}
            </Link>
          </p>
          <button onClick={startMic} className="gbtn mt-1 h-14 w-full text-[19px]" data-testid="mic">
            마이크 켜고 진짜로 뜯기
          </button>
          <button onClick={startPractice} className="gbtn gbtn-plain mt-2.5 h-12 w-full text-[16px]" data-testid="practice">
            과자 없이 화면에서 연습
          </button>
        </>
      )}

      {busy && (
        <>
          <div className="mt-3 flex items-center justify-between text-[13px] font-bold">
            <span>평소보다 커진 소리</span>
            <span className="tabular-nums">{phase === "tear" ? `${Math.ceil((LIMIT_MS - night.ms) / 1000)}초 남음` : ""}</span>
          </div>
          <div className={`${s.meter} mt-1`} data-loud={over >= LOUD_DB || undefined} aria-hidden>
            <i style={{ transform: `scaleX(${Math.min(1, over / 40)})` }} />
            <b />
          </div>
          <p className="mt-1 text-[12px] text-fg/75">점선을 넘으면 큰 소리예요</p>
          {phase === "tear" && practice && (
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={torn}
              aria-label="봉지 뜯기"
              className={`${s.tear} mt-2`}
              data-testid="tear"
              onChange={(e) => {
                // 뜯은 봉지는 되돌릴 수 없다
                const to = Math.max(tornNow.current, Number(e.target.value));
                tornNow.current = to;
                setTorn(to);
              }}
            />
          )}
          {phase === "tear" && !practice && (
            <button onClick={() => finish(night, true)} className="gbtn mt-3 h-14 w-full text-[19px]" data-testid="opened">
              다 뜯었어요
            </button>
          )}
          <button onClick={quit} className="mx-auto mt-1 flex min-h-11 items-center px-3 text-[14px] font-bold underline underline-offset-4">
            그만두기
          </button>
        </>
      )}

      {phase === "done" && (
        <div data-testid="result">
          <p className="mt-3 text-[16px] font-bold leading-snug">{v.text}</p>
          <dl className="mt-3 flex gap-8 text-[14px] font-bold">
            <div className="flex flex-col-reverse">
              <dt>큰 소리</dt>
              <dd className="big-n">
                {night.bumps}
                <small>번</small>
              </dd>
            </div>
            <div className="flex flex-col-reverse">
              <dt>평소보다 가장 커진 정도</dt>
              <dd className="big-n">
                {Math.round(night.peak)}
                <small>dB</small>
              </dd>
            </div>
          </dl>
          {practice && <p className="mt-2 text-[13px] text-fg/75">연습이라 기록에는 남기지 않았어요.</p>}
          <button onClick={practice ? startPractice : startMic} className="gbtn mt-4 h-14 w-full text-[19px]" data-testid="again">
            {practice ? "다시 연습하기" : "한 번 더 재기"}
          </button>
          <button onClick={quit} className="gbtn gbtn-plain mt-2.5 h-12 w-full text-[16px]">
            {practice ? "진짜 과자로 재기" : "다른 과자 재기"}
          </button>
        </div>
      )}

      {board.length > 0 && !busy && (
        <div className="mt-8" data-testid="board">
          <h2 className="title text-[23px]">내가 뜯어 본 과자, 조용한 순서</h2>
          <ol className="rows mt-2">
            {board.map((t, i) => (
              <li key={t.id} className="flex min-h-12 items-center gap-3 text-[15px]">
                <b className="title w-6 text-[19px] text-hl">{i + 1}</b>
                <span className="min-w-0 flex-1 truncate font-bold">{t.name}</span>
                {t.woke && <GameIcon name="alarm" size={24} />}
                <span className="shrink-0 tabular-nums text-fg/80">+{t.peak}dB</span>
              </li>
            ))}
          </ol>
          <p className="mt-1 text-[12px] text-fg/75">이 휴대폰에만 저장돼요.{demo ? " 데모 데이터로 만든 이름이에요." : ""}</p>
        </div>
      )}
    </section>
  );
}
