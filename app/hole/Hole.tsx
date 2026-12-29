"use client";
// 아기 입 구멍: 실제 크기로 맞춘 뒤 장난감 조각을 화면에 올려 보고 결과를 적는다.
// 휴대폰은 올린 물건의 크기를 알 수 없어서, 검은 테두리가 보이는지는 사람이 눈으로 판단한다.
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { haptic } from "@/lib/client/fx";
import { COINS, HOLE_MM, PARTS, addCheck, guessScale, parseChecks, parseScale, shareText, toPx, type Check, type Shape, type ToyAsk } from "@/lib/hole";
import { Baby } from "./Baby";
import { Fit } from "./Fit";
import s from "./hole.module.css";

const SCALE = "apt_hole_scale";
const CHECKS = "apt_hole_checks";
const OTHER = "목록에 없는 장난감";

export function Hole({ asks, weekLabel, demo }: { asks: ToyAsk[]; weekLabel: string; demo: boolean }) {
  const [scale, setScale] = useState(guessScale(true));
  const [fitted, setFitted] = useState(false);
  const [fitting, setFitting] = useState(false);
  const [shape, setShape] = useState<Shape>("part");
  const [coin, setCoin] = useState<(typeof COINS)[number] | null>(null);
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [toyId, setToyId] = useState(`${asks[0].slug}/${asks[0].toys[0].id}`);
  const [part, setPart] = useState(PARTS[asks[0].kind][0]);
  const [checks, setChecks] = useState<Check[]>([]);
  const [sent, setSent] = useState("");
  const box = useRef<HTMLElement>(null);

  useEffect(() => {
    // 맞춘 크기와 기록은 브라우저에만 있어서 화면이 뜬 뒤에 읽는다
    const read = () => {
      const saved = parseScale(localStorage.getItem(SCALE), devicePixelRatio);
      setFitted(saved !== null);
      setScale(saved ?? guessScale(matchMedia("(pointer: coarse)").matches));
    };
    const t = setTimeout(() => {
      read();
      setChecks(parseChecks(localStorage.getItem(CHECKS)));
    }, 0);
    // 확대 비율이 바뀌면 1px 의 크기가 달라져 다시 맞춰야 한다
    addEventListener("resize", read);
    return () => {
      clearTimeout(t);
      removeEventListener("resize", read);
    };
  }, []);

  const picked = useMemo(() => {
    for (const ask of asks) for (const toy of ask.toys) if (`${ask.slug}/${toy.id}` === toyId) return { ask, toy };
    return null;
  }, [asks, toyId]);
  const parts = PARTS[picked?.ask.kind ?? "toy"];
  const hole = toPx(HOLE_MM[shape], scale);

  const clear = () => {
    setCoin(null);
    setVerdict(null);
    setSent("");
  };
  const done = (next: number) => {
    localStorage.setItem(SCALE, JSON.stringify({ mm: next, dpr: devicePixelRatio }));
    setScale(next);
    setFitted(true);
    setFitting(false);
    clear();
    requestAnimationFrame(() => box.current?.scrollIntoView({ block: "start" }));
  };
  const drop = (c: (typeof COINS)[number]) => {
    clear();
    setShape("part");
    setCoin(c);
    haptic(20);
  };
  const decide = (inside: boolean) => {
    clear();
    setVerdict(inside);
    if (inside) haptic(80);
    const next = addCheck(parseChecks(localStorage.getItem(CHECKS)), { toy: picked?.toy.name ?? OTHER, part, shape, inside, at: Date.now() });
    localStorage.setItem(CHECKS, JSON.stringify(next));
    setChecks(next);
  };
  const send = async () => {
    const text = shareText(checks);
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setSent("복사했어요. 가족 대화방에 붙여 넣으세요.");
      }
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError")) setSent("보내지 못했어요. 아래 목록을 화면으로 찍어서 보내 주세요.");
    }
  };

  const line = coin
    ? `${coin.won}원 동전은 쏙 들어가요`
    : verdict === true
      ? "아기가 삼킬 수 있는 크기예요"
      : verdict === false
        ? "이 구멍에는 안 들어가요"
        : fitted
          ? "조각을 검은 입 위에 올려 보세요"
          : "이 검은 입에 들어가면 삼킬 수 있어요";
  const bad = checks.filter((c) => c.inside);

  return (
    <section ref={box} aria-label="아기 입 구멍" className="mt-3 scroll-mt-2">
      {fitting ? (
        <Fit start={scale} onDone={done} onCancel={() => setFitting(false)} />
      ) : (
        <>
          <Baby mood={coin || verdict ? "worry" : "wait"} holePx={hole}>
            {coin && (
              <div key={coin.won} className={`${s.coin} ${s.drop}`} style={{ width: toPx(coin.mm, scale), height: toPx(coin.mm, scale), background: coin.tone }} data-testid="coin">
                {coin.won}
              </div>
            )}
          </Baby>
          <p className={s.line} role="status" data-testid="line">
            {line}
          </p>

          {coin && <p className="mt-3 text-[15px] leading-snug">동전 지름은 {coin.mm}mm, 입은 {HOLE_MM.part}mm예요. 이렇게 검은 테두리가 빙 둘러 보이면 들어가는 크기예요.</p>}
          {verdict === true && <p className="mt-3 text-[15px] leading-snug" data-testid="advice">세 살이 안 된 아기 손이 닿지 않는 곳에 치워 주세요. 이미 삼켰거나 숨쉬기 힘들어하면 바로 119에 전화하세요.</p>}
          {verdict === false && <p className="mt-3 text-[15px] leading-snug" data-testid="advice">세우거나 눕혀도 안 들어가는지 한 번 더 보세요. 안전하다는 뜻은 아니에요. 부서지는 조각, 긴 끈, 자석, 건전지는 따로 살펴보세요.</p>}

          {fitted ? (
            <>
              <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label="조각 모양">
                {(["part", "ball"] as const).map((x) => (
                  <button
                    key={x}
                    className={s.pick}
                    aria-pressed={shape === x}
                    onClick={() => {
                      clear();
                      setShape(x);
                    }}
                  >
                    {x === "part" ? "조각" : "둥근 공"}
                    <small>지름 {HOLE_MM[x]}mm</small>
                  </button>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-[1.5fr_1fr] gap-2">
                <label className={s.field}>
                  장난감
                  <select
                    value={toyId}
                    data-testid="toy"
                    onChange={(e) => {
                      const id = e.target.value;
                      setToyId(id);
                      setPart(PARTS[asks.find((a) => id.startsWith(`${a.slug}/`))?.kind ?? "toy"][0]);
                      clear();
                    }}
                  >
                    {asks.map((a) => (
                      <optgroup key={a.slug} label={a.text}>
                        {a.toys.map((t) => (
                          <option key={t.id} value={`${a.slug}/${t.id}`}>
                            {t.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                    <option value="other">{OTHER}</option>
                  </select>
                </label>
                <label className={s.field}>
                  조각
                  <select
                    value={part}
                    onChange={(e) => {
                      setPart(e.target.value);
                      clear();
                    }}
                    data-testid="part"
                  >
                    {parts.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
              </div>
              {picked && (
                <p className="text-[13px] text-fg/80">
                  {weekLabel} {demo ? "데모 데이터" : "GenRank"} 기준, AI 답 {picked.ask.asks}번 중 {picked.toy.n}번 추천.{" "}
                  <Link href={`/q/${picked.ask.slug}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
                    {picked.ask.text}
                  </Link>
                </p>
              )}
              <p className="mt-1 text-[15px] font-bold leading-snug">바로 위에서 내려다봤을 때 검은 테두리가 빙 둘러 보이나요?</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button className="gbtn h-14 text-[17px]" onClick={() => decide(true)} data-testid="in">
                  다 보여요
                </button>
                <button className="gbtn gbtn-plain h-14 text-[17px]" onClick={() => decide(false)} data-testid="out">
                  가려져요
                </button>
              </div>
            </>
          ) : (
            <>
              <button className="gbtn mt-3 h-14 w-full text-[19px]" onClick={() => setFitting(true)} data-testid="fit-start">
                내 화면에 실제 크기로 맞추기
              </button>
              <p className="mt-1.5 text-[13px] text-fg/80">지금은 어림 크기예요. 카드 한 장이면 바로 맞출 수 있어요.</p>
            </>
          )}

          <h2 className="mt-5 text-[15px] font-extrabold">먼저 동전으로 볼까요?</h2>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {COINS.map((c) => (
              <button key={c.won} className={s.pick} aria-pressed={coin?.won === c.won} onClick={() => drop(c)} data-testid="try-coin">
                {c.won}원
              </button>
            ))}
          </div>
          {fitted && (
            <button className="mt-1 min-h-11 text-[14px] font-bold underline underline-offset-4" onClick={() => setFitting(true)}>
              크기 다시 맞추기
            </button>
          )}
        </>
      )}

      {checks.length > 0 && !fitting && (
        <div className="mt-8" data-testid="board">
          <h2 className="title text-[23px]">{bad.length ? `치워 둘 조각 ${bad.length}개` : "지금까지 잰 조각"}</h2>
          <ul className="rows mt-2">
            {[...bad, ...checks.filter((c) => !c.inside)].map((c) => (
              <li key={`${c.toy}/${c.part}`} className="flex min-h-12 items-center gap-3 text-[15px]">
                <span className="min-w-0 flex-1">
                  <b>{c.toy}</b> {c.part}
                </span>
                <span className={`shrink-0 font-bold ${c.inside ? "text-bad" : "text-fg/80"}`}>{c.inside ? "들어감" : "안 들어감"}</span>
              </li>
            ))}
          </ul>
          {bad.length > 0 && (
            <button className="gbtn mt-3 h-12 w-full text-[16px]" onClick={send} data-testid="send">
              치워 둘 조각을 가족에게 보내기
            </button>
          )}
          <p className="mt-1 min-h-5 text-[13px] text-fg/80" role="status">
            {sent || "이 휴대폰에만 저장돼요."}
          </p>
        </div>
      )}
    </section>
  );
}
