"use client";
// 이 기기에 적어 둔 것: 다가오는 생일과 내가 만든 떠보기. 주소를 잃어버려도 결과로 돌아갈 수 있다.
import Link from "next/link";
import { useEffect, useState } from "react";
import { AHEAD, birthdayWord, dateText } from "@/lib/birthday";
import { DAYS, myDays, myKeeps, saveDays, type MyKeep } from "@/lib/client/share";
import { daysLeft } from "./Birthday";

export function Mine() {
  const [list, setList] = useState<MyKeep[]>([]);
  const [days, setDays] = useState<ReturnType<typeof daysLeft>>([]);
  // 서버에서는 알 수 없는 값이라 화면이 뜬 뒤에 읽는다
  useEffect(() => {
    setList(myKeeps());
    const read = () => setDays(daysLeft(myDays()));
    read();
    addEventListener(DAYS, read);
    return () => removeEventListener(DAYS, read);
  }, []);
  return (
    <>
      {days.length > 0 && (
        <section className="pt-9" data-testid="days">
          <h2 className="title text-[26px]">다가오는 날</h2>
          <ul className="rows mt-1">
            {days.map(({ b, at, left }) => (
              <li key={b.who} className="flex min-h-[64px] items-center justify-between gap-3 py-1.5 text-[16px]">
                <span className="leading-snug">
                  {b.who} {birthdayWord(b.who)} <b>{left ? `${left}일 남음` : "오늘"}</b>
                  <br />
                  <span className="text-[14px] text-fg/85">{dateText(at)}</span>
                </span>
                <span className="flex shrink-0 items-center gap-3">
                  {left <= AHEAD && (
                    <Link href={`/?who=${encodeURIComponent(b.who)}`} className="flex min-h-11 items-center font-bold underline underline-offset-4">
                      지금 떠보기
                    </Link>
                  )}
                  <button className="min-h-11 min-w-11 text-[14px] underline underline-offset-4" onClick={() => saveDays(myDays().filter((d) => d.who !== b.who))}>
                    지우기
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {list.length > 0 && (
        <section className="pt-9" data-testid="mine">
          <h2 className="title text-[26px]">내가 숨긴 선물</h2>
          <ul className="rows mt-1">
            {list.map((k) => (
              <li key={k.id}>
                <Link href={`/keep/${k.id}`} className="flex min-h-[56px] items-center justify-between gap-3 text-[16px]">
                  <span>
                    {k.who}, <b>{k.gift}</b>
                  </span>
                  <span className="shrink-0 text-[14px] underline underline-offset-4">{k.read ? "결과 다시 보기" : "답 왔는지 보기"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
