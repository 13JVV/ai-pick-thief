"use client";
// 아기 입 구멍: 실제 크기로 맞춘 뒤 장난감 조각을 화면에 올려 보고 결과를 적는다.
// 휴대폰은 올린 물건의 크기를 알 수 없어서, 검은 테두리가 보이는지는 사람이 눈으로 판단한다.
import { useEffect, useRef, useState } from "react";
import { SourceLine } from "@/app/_components/Source";
import { haptic } from "@/lib/client/fx";
import { COINS, HOLE_MM, PARTS, addCheck, guessScale, parseChecks, parseScale, shareText, toPx, type Check, type Shape, type ToyAsk } from "@/lib/hole";
import { Baby } from "./Baby";
import { Coin } from "./Coin";
import { Fit } from "./Fit";
import { Picker, type Pick } from "./Picker";
import s from "./hole.module.css";

const SCALE = "apt_hole_scale";
const CHECKS = "apt_hole_checks";
const OTHER = "목록에 없는 장난감";

export function Hole({ asks, weekLabel, demo, head, start = 0 }: { asks: ToyAsk[]; weekLabel: string; demo: boolean; head: React.ReactNode; /** 처음 고를 질문 */ start?: number }) {
  const [scale, setScale] = useState(guessScale(true));
  const [fitted, setFitted] = useState(false);
  const [open, setOpen] = useState<"fit" | "pick" | null>(null);
  const [shape, setShape] = useState<Shape>("part");
  const [coin, setCoin] = useState<(typeof COINS)[number] | null>(null);
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [pick, setPick] = useState<Pick>({ ask: start, toy: 0, part: PARTS[asks[start].kind][0] });
  const [checks, setChecks] = useState<Check[]>([]);
  const [sent, setSent] = useState("");
  const board = useRef<HTMLElement>(null);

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

  const parts = PARTS[asks[pick.ask].kind];
  const toy = pick.toy === null ? OTHER : asks[pick.ask].toys[pick.toy].name;
  const bad = checks.filter((c) => c.inside);

  const clear = () => {
    setCoin(null);
    setVerdict(null);
    setSent("");
  };
  const done = (next: number) => {
    localStorage.setItem(SCALE, JSON.stringify({ mm: next, dpr: devicePixelRatio }));
    setScale(next);
    setFitted(true);
    setOpen(null);
    clear();
  };
  const drop = (c: (typeof COINS)[number]) => {
    clear();
    setCoin(c);
    haptic(20);
  };
  const decide = (inside: boolean) => {
    clear();
    setVerdict(inside);
    haptic(inside ? 80 : 12);
    const next = addCheck(parseChecks(localStorage.getItem(CHECKS)), { toy, part: pick.part, shape, inside, at: Date.now() });
    localStorage.setItem(CHECKS, JSON.stringify(next));
    setChecks(next);
  };
  /** 같은 장난감의 다음 조각으로. 마지막 조각이었으면 다른 장난감을 고르게 한다 */
  const goNext = () => {
    clear();
    const part = parts[parts.indexOf(pick.part) + 1];
    if (part) setPick({ ...pick, part });
    else setOpen("pick");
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
      if (!(e instanceof Error && e.name === "AbortError")) setSent("보내지 못했어요. 이 목록을 화면으로 찍어서 보내 주세요.");
    }
  };

  const [line, more] = coin
    ? [`${coin.won}원 동전은 쏙 들어가요`, `동전은 ${coin.mm}mm, 입은 ${HOLE_MM.part}mm예요. 검은 테두리가 빙 둘러 보이면 들어가는 크기예요.`]
    : verdict === true
      ? ["삼킬 수 있는 크기예요", "세 살 전 아기 손이 닿지 않게 치워 주세요. 이미 삼켰거나 숨쉬기 힘들어하면 바로 119에 전화하세요."]
      : verdict === false
        ? ["이 구멍에는 안 들어가요", "안전하다는 뜻은 아니에요. 부서지는 조각과 긴 끈, 자석, 건전지는 따로 살펴보세요."]
        : fitted
          ? ["조각을 입 위에 올리세요", "바로 위에서 봤을 때 검은 테두리가 빙 둘러 보이나요? 길쭉한 조각은 세워서도 보세요."]
          : ["동전부터 넣어 볼까요?", "이 검은 입에 들어가면 아기가 삼킬 수 있어요. 지금은 어림 크기라서 카드 한 장으로 맞춰야 정확해요."];

  return (
    <>
      <section aria-label="아기 입 구멍" className={s.hero} data-worried={!!coin || verdict === true || undefined}>
        <div className={s.top}>
          {head}
          {fitted ? (
            <div className="flex gap-2">
              <h1 className="sr-only">이 장난감, 아기 입에 들어갈까?</h1>
              <button className={s.what} onClick={() => setOpen("pick")} data-testid="what">
                <span className="min-w-0 flex-1">
                  <b>{toy}</b>
                  <small>{pick.part}</small>
                </span>
                <svg width="16" height="10" viewBox="0 0 16 10" aria-hidden>
                  <path d="M2 2l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <div className={s.tabs} role="group" aria-label="조각 모양">
                {(["part", "ball"] as const).map((x) => (
                  <button
                    key={x}
                    aria-pressed={shape === x}
                    aria-label={`${x === "part" ? "조각" : "둥근 공"}, 지름 ${HOLE_MM[x]}mm`}
                    onClick={() => {
                      clear();
                      setShape(x);
                    }}
                  >
                    {x === "part" ? "조각" : "공"}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <h1 className={`title ${s.title}`}>이 장난감, 아기 입에 들어갈까?</h1>
          )}
        </div>
        <Baby worried={!!coin || verdict === true} holePx={toPx(HOLE_MM[shape], scale)}>
          {coin && <Coin key={coin.won} coin={coin} px={toPx(coin.mm, scale)} drop />}
        </Baby>

        <div className={s.dock}>
          <div role="status" className={s.words}>
            <p className="title text-[25px] leading-tight" data-testid="line">
              {line}
            </p>
            <p className="mt-1 text-[14.5px] leading-snug text-fg/85" data-testid="advice">
              {more}
            </p>
          </div>
          {!fitted ? (
            <>
              <div className={s.coins}>
                {COINS.map((c) => (
                  <button key={c.won} aria-pressed={coin?.won === c.won} aria-label={`${c.won}원 동전 넣기`} onClick={() => drop(c)} data-testid="try-coin">
                    <Coin coin={c} px={c.mm * 2.1} />
                  </button>
                ))}
              </div>
              <button className="gbtn mt-2 h-14 w-full text-[19px]" onClick={() => setOpen("fit")} data-testid="fit-start">
                내 화면을 실제 크기로 맞추기
              </button>
            </>
          ) : verdict === null ? (
            <>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button className="gbtn h-[60px] text-[18px]" onClick={() => decide(true)} data-testid="in">
                  <Look small />다 보여요
                </button>
                <button className="gbtn gbtn-plain h-[60px] text-[18px]" onClick={() => decide(false)} data-testid="out">
                  <Look />가려져요
                </button>
              </div>
              <button className="mx-auto mt-1 block min-h-11 px-4 text-[14px] font-bold text-fg/80" onClick={() => setOpen("fit")}>
                크기 다시 맞추기
              </button>
            </>
          ) : (
            <>
              <button className="gbtn mt-3 h-[60px] w-full text-[19px]" onClick={goNext} data-testid="next">
                {parts.indexOf(pick.part) < parts.length - 1 ? "다음 조각 재기" : "다른 장난감 재기"}
              </button>
              <div className="mt-1 flex justify-center gap-4 text-[14px] font-bold text-fg/80">
                <button className="min-h-11 px-2" onClick={clear}>
                  다시 재기
                </button>
                {bad.length > 0 && (
                  <button className="min-h-11 px-2" onClick={() => board.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>
                    치울 목록 {bad.length}개 보기
                  </button>
                )}
              </div>
            </>
          )}
          <SourceLine weekLabel={weekLabel} demo={demo} className="mt-2 text-center text-fg/80" />
        </div>
      </section>

      {checks.length > 0 && (
        <section ref={board} className="mx-auto w-full max-w-md scroll-mt-2 px-5 pt-9" data-testid="board">
          <h2 className="title text-[26px]">{bad.length ? `치워 둘 조각 ${bad.length}개` : "지금까지 잰 조각"}</h2>
          <ul className={`mt-2 ${s.lines}`}>
            {[...bad, ...checks.filter((c) => !c.inside)].map((c) => (
              <li key={`${c.toy}/${c.part}`} className="flex min-h-[60px] items-center gap-3">
                <span className="min-w-0 flex-1 text-[16px] font-bold leading-tight">
                  {c.toy}
                  <small className="mt-0.5 block text-[13px] font-medium text-fg/80">{c.part}</small>
                </span>
                <span className={s.tag} data-in={c.inside || undefined}>
                  {c.inside ? "들어감" : "안 들어감"}
                </span>
              </li>
            ))}
          </ul>
          {bad.length > 0 && (
            <button className="gbtn mt-4 h-14 w-full text-[18px]" onClick={send} data-testid="send">
              가족에게 보내기
            </button>
          )}
          <p className="mt-2 text-[13px] text-fg/80" role="status">
            {sent || "기록은 이 휴대폰에만 저장돼요."}
          </p>
        </section>
      )}

      {open === "fit" && <Fit start={scale} onDone={done} onCancel={() => setOpen(null)} />}
      {open === "pick" && (
        <Picker
          asks={asks}
          start={pick}
          weekLabel={weekLabel}
          demo={demo}
          onClose={() => setOpen(null)}
          onPick={(p) => {
            setPick(p);
            setOpen(null);
            clear();
          }}
        />
      )}
    </>
  );
}

/** 답 버튼의 그림: 검은 입 위에 놓인 조각. 작으면 테두리가 다 보이고, 크면 가려진다 */
function Look({ small = false }: { small?: boolean }) {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden>
      <circle cx="17" cy="17" r="14" fill="#1d0f0d" />
      <rect x={small ? 10 : 1.5} y={small ? 10 : 9} width={small ? 14 : 31} height={small ? 14 : 16} rx="4" fill="#ffd58a" stroke="#33231f" strokeWidth="2.5" />
    </svg>
  );
}
