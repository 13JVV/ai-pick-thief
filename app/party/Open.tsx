"use client";
// 파티 열기: 무슨 자리인지만 정하면 링크가 생긴다. 가입과 전화번호가 없다.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Thief } from "@/app/_components/Thief";
import { Box } from "@/app/gift/Box";
import s from "@/app/gift/gift.module.css";
import { api, keepParty, koDate, myParties, type MyParty } from "@/lib/client/party";
import { OCCASIONS } from "@/lib/party";
import { GuestFace } from "./Guest";

export function Open({ head }: { head: React.ReactNode }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [warn, setWarn] = useState("");
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<MyParty[]>([]);
  // 이 기기의 기록은 화면이 뜬 뒤에만 읽을 수 있다
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMine(myParties()), []);

  const open = async () => {
    if (title.trim().length < 2) return setWarn("무슨 자리인지 적거나 골라 주세요");
    setBusy(true);
    setWarn("");
    try {
      const { id } = await api<{ id: string }>("/api/party", { title, date: date || null });
      keepParty({ id, title: title.trim(), date: date || null });
      router.push(`/party/${id}`);
    } catch (e) {
      setWarn((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <>
      <section className={s.hero} aria-label="파티 열기">
        <div className={s.top}>
          {head}
          <h1 className={`title ${s.title}`}>선물은 비밀, 겹치면 신호</h1>
          <p className={s.lead}>뭘 샀는지 말하지 않아도 겹쳤는지만 알려 줘요</p>
        </div>
        <div className={s.stage}>
          <div className={`${s.room} ${s.shut}`}>
            <div className={s.door} aria-hidden>
              {[0, 3].map((k) => (
                <i key={k}>
                  <span className={s.window} data-lit>
                    {[k, k + 1].map((n) => (
                      <GuestFace key={n} n={n} size={44} />
                    ))}
                  </span>
                </i>
              ))}
            </div>
            <p className={`${s.sign} ${s.bigsign}`} aria-hidden>
              {title.trim() || "무슨 자리예요?"}
            </p>
          </div>
          <div className={s.me}>
            <Box className={s.mine} open={false} tone={6} />
            <Thief size={66} carrying />
          </div>
        </div>
        <div className={s.dock}>
          <form
            className={s.form}
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) open();
            }}
          >
            <div className={s.asks} role="group" aria-label="무슨 자리인가요">
              {OCCASIONS.map((o) => (
                <button key={o} type="button" aria-pressed={title === o} onClick={() => (setTitle(o), setWarn(""))}>
                  {o}
                </button>
              ))}
            </div>
            <div className="mt-2.5 flex gap-2">
              <label className="min-w-0 flex-1">
                <span className="sr-only">자리 이름</span>
                <input className={s.field} value={title} onChange={(e) => (setTitle(e.target.value), setWarn(""))} placeholder="자리 이름" maxLength={16} autoComplete="off" data-testid="title" />
              </label>
              <label className="w-[116px] shrink-0">
                <span className="sr-only">선물 주는 날(안 적어도 돼요)</span>
                <span className={`${s.field} ${s.date}`} data-empty={!date || undefined}>
                  <span aria-hidden>{date ? koDate(date) : "주는 날"}</span>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} onClick={(e) => e.currentTarget.showPicker?.()} data-testid="date" />
                </span>
              </label>
            </div>
            <button className="gbtn mt-2.5 h-14 w-full text-[20px]" disabled={busy} data-testid="open">
              {busy ? "문 여는 중" : "파티 열고 링크 받기"}
            </button>
            <p className="flex min-h-11 items-center justify-center text-center text-[14px] font-bold" role="status">
              {warn ? <span className="text-bad">{warn}</span> : <span className="text-fg/80">가입 없이 열려요. 날짜는 안 적어도 돼요.</span>}
            </p>
          </form>
        </div>
      </section>
      {mine.length > 0 && (
        <section className="mx-auto w-full max-w-md px-5 pt-10" data-testid="mine">
          <h2 className="title text-[24px]">내가 간 파티</h2>
          <ul className="mt-2">
            {mine.map((p) => (
              <li key={p.id} className="border-b-[1.5px] border-line">
                <Link href={`/party/${p.id}`} className="flex min-h-[52px] items-center justify-between gap-3 text-[17px] font-bold">
                  {p.title}
                  {p.gift && <small className="truncate text-[14px] font-medium text-fg/80">내 선물 {p.gift}</small>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
