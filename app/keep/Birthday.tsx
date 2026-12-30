"use client";
// 생일 2주 전에 떠보라고 휴대폰 달력에 적어 두는 칸. 음력을 고르면 올해 양력 날짜를 바로 알려 준다.
import { useEffect, useId, useState } from "react";
import { AHEAD, YEARS, birthdayWord, dateText, googleUrl, nextBirthdays, parseBirthday, today, type Birthday as Day } from "@/lib/birthday";
import { josa } from "@/lib/client/format";
import { myDays, saveDays } from "@/lib/client/share";
import { PEOPLE, type Who } from "@/lib/keep";
import s from "./keep.module.css";
import n from "./next.module.css";

const DAY = 86400_000;
const ONE_TO = (k: number) => Array.from({ length: k }, (_, i) => i + 1);

export function Birthday({ who: fixed, onSaved }: { /** 결과 화면에서는 받을 사람이 이미 정해져 있다 */ who?: Who; onSaved?: () => void }) {
  const [who, setWho] = useState<Who>(fixed ?? "엄마");
  const [lunar, setLunar] = useState(false);
  const [month, setMonth] = useState("");
  const [day, setDay] = useState("");
  const [saved, setSaved] = useState(false);
  const id = useId();
  // 적어 둔 생일이 있으면 채워 둔다. 이 기기에만 있는 값이라 화면이 뜬 뒤에 읽는다
  useEffect(() => {
    const b = myDays().find((d) => d.who === who);
    setLunar(b?.lunar ?? who !== "친구");
    setMonth(b ? String(b.month) : "");
    setDay(b ? String(b.day) : "");
    setSaved(false);
  }, [who]);
  const b = month && day ? parseBirthday({ who, month, day, lunar }) : null;
  const from = today();
  const next = b ? nextBirthdays(b, from, 1)[0] : null;
  const word = birthdayWord(who);
  const keep = () => {
    if (!b) return;
    setSaved(saveDays([b, ...myDays().filter((d) => d.who !== b.who)]));
    onSaved?.();
  };
  return (
    <div data-testid="birthday">
      {!fixed && (
        <div className={s.who} role="group" aria-label="누구 생일인가요">
          {PEOPLE.map((p) => (
            <button key={p} type="button" aria-pressed={p === who} onClick={() => setWho(p)}>
              {p}
            </button>
          ))}
        </div>
      )}
      <div className={n.date}>
        <div className={n.moon} role="group" aria-label="음력인가요 양력인가요">
          {[true, false].map((l) => (
            <button key={String(l)} type="button" aria-pressed={l === lunar} onClick={() => (setLunar(l), l && day === "31" && setDay(""))}>
              {l ? "음력" : "양력"}
            </button>
          ))}
        </div>
        <label htmlFor={`${id}m`} className="sr-only">
          월
        </label>
        <select id={`${id}m`} value={month} onChange={(e) => setMonth(e.target.value)} data-testid="month">
          <option value="">월</option>
          {ONE_TO(12).map((m) => (
            <option key={m} value={m}>
              {m}월
            </option>
          ))}
        </select>
        <label htmlFor={`${id}d`} className="sr-only">
          일
        </label>
        <select id={`${id}d`} value={day} onChange={(e) => setDay(e.target.value)} data-testid="day">
          <option value="">일</option>
          {ONE_TO(lunar ? 30 : 31).map((d) => (
            <option key={d} value={d}>
              {d}일
            </option>
          ))}
        </select>
      </div>
      <p className={n.when} role="status" data-testid="when">
        {next ? <When next={next} from={from} word={`${who} ${word}`} lunar={lunar} /> : month && day ? `${month}월에는 ${day}일이 없어요. 날짜를 다시 골라 주세요.` : `${josa(word, ["을", "를"])} 고르면 언제 떠보면 되는지 알려 드려요.`}
      </p>
      {b && next && (
        <>
          <a className="gbtn h-[54px] w-full text-[17px]" href={`/api/birthday?who=${encodeURIComponent(who)}&m=${b.month}&d=${b.day}${lunar ? "&lunar=1" : ""}`} onClick={keep} data-testid="ics">
            휴대폰 달력에 {YEARS}년 치 담기
          </a>
          <a className={s.text} href={googleUrl(location.origin, who, next, from)} target="_blank" rel="noopener" onClick={keep}>
            구글 달력에는 다음 한 번만 담기
          </a>
          {saved && <p className="text-center text-[14px] font-bold">이 휴대폰에도 적어 뒀어요. 첫 화면에서 며칠 남았는지 보여 드려요.</p>}
        </>
      )}
    </div>
  );
}

function When({ next, from, word, lunar }: { next: number; from: number; word: string; lunar: boolean }) {
  const left = Math.round((next - from) / DAY);
  const at = next - AHEAD * DAY;
  return (
    <>
      다음 {word}은 {lunar && "양력 "}
      <b>{dateText(next)}</b>
      {left === 0 ? ", 바로 오늘이에요." : `, ${left}일 남았어요.`} {at > from ? `${dateText(at)}에 떠보라고 알려 드려요.` : left > 0 && "지금 바로 떠보세요."}
    </>
  );
}

/** 적어 둔 생일까지 남은 날. 가까운 차례로 */
export function daysLeft(list: Day[], from = today()) {
  return list.map((b) => ({ b, at: nextBirthdays(b, from, 1)[0] })).map((x) => ({ ...x, left: Math.round((x.at - from) / DAY) })).sort((x, y) => x.left - y.left);
}
