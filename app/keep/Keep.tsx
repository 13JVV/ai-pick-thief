"use client";
// 첫 화면: 내가 먼저 하나를 지켜 보고, 이어서 내 후보를 섞어 받을 사람에게 보낸다.
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { GenRankLink } from "@/app/_components/Site";
import { SourceLine } from "@/app/_components/Source";
import { josa } from "@/lib/client/format";
import { api } from "@/lib/client/party";
import { genrankQuestionUrl } from "@/lib/genrank/config";
import { ART_NAME, PEOPLE, artOf, type Art, type KeepItem, type Who } from "@/lib/keep";
import { GiftArt } from "./GiftArt";
import s from "./keep.module.css";
import { Shelf } from "./Shelf";

const HINT: Record<Who, string> = { 엄마: "예: 수면 양말", 아빠: "예: 등산 양말", 친구: "예: 핸드크림" };

export function Keep({ picks, weekLabel, demo, head }: { picks: KeepItem[]; weekLabel: string; demo: boolean; head: React.ReactNode }) {
  const [mixing, setMixing] = useState(false);
  return (
    <section className={s.hero} aria-label="하나만 지켜">
      <div className={s.top}>
        {head}
        <h1 className={`title ${s.title}`}>{mixing ? "내 선물 몰래 섞기" : "하나만 지켜!"}</h1>
        <p className={s.lead}>{mixing ? "받는 사람은 어느 게 내 것인지 몰라요" : "살 선물을 몰래 섞어 엄마 마음을 떠보는 게임"}</p>
      </div>
      {mixing ? (
        <Mix picks={picks} />
      ) : (
        <Shelf
          items={picks}
          end={(order, again) => {
            const it = picks[order[order.length - 1]];
            return (
              <>
                <p className="title text-[23px] leading-tight" data-testid="kept">
                  {josa(it.name, ["을", "를"])} 지켰어요
                </p>
                <p className="mt-1 text-[14.5px] leading-snug text-fg/85">
                  여섯 개 모두 이번 주 AI 추천이에요. 이건{" "}
                  <GenRankLink href={genrankQuestionUrl(it.ask!)} className="!min-h-0 font-bold">
                    AI {it.of}곳 중 {it.n}곳
                  </GenRankLink>
                  이 맨 앞에 추천했어요. 엄마라면 뭘 지킬까요?
                </p>
                <button className="gbtn mt-3 h-14 w-full text-[19px]" onClick={() => setMixing(true)} data-testid="mix">
                  엄마 마음 몰래 떠보기
                </button>
                <button className={s.text} onClick={again}>
                  다시 하기
                </button>
              </>
            );
          }}
        />
      )}
      <SourceLine weekLabel={weekLabel} demo={demo} className={s.source} />
    </section>
  );
}

function Mix({ picks }: { picks: KeepItem[] }) {
  const [who, setWho] = useState<Who>("엄마");
  const [gift, setGift] = useState("");
  const [art, setArt] = useState<Art | null>(null);
  const [ask, setAsk] = useState(false);
  const [cash, setCash] = useState(false);
  const [warn, setWarn] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const drawn = artOf(gift) ?? art;

  const submit = async () => {
    if (busy) return;
    if (gift.trim().length < 2) {
      setWarn("살까 말까 하는 선물을 적어 주세요");
      return input.current?.focus();
    }
    if (!drawn) {
      input.current?.blur();
      return setAsk(true);
    }
    setBusy(true);
    setWarn("");
    try {
      const { id } = await api<{ id: string }>("/api/keep", { who, gift: gift.trim(), art: drawn, cash });
      router.push(`/keep/${id}`);
    } catch (e) {
      setWarn((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <>
      <div className={s.scene}>
        <div className={s.row} aria-hidden>
          {picks.slice(0, 2).map((p) => (
            <GiftArt key={p.name} art={p.art} size={52} />
          ))}
          <span className={s.slot}>
            <GiftArt art={drawn} size={72} />
          </span>
          {picks.slice(2, 4).map((p) => (
            <GiftArt key={p.name} art={p.art} size={52} />
          ))}
        </div>
        <p className={s.name}>{gift.trim() || "내 선물"}</p>
      </div>
      <div className={s.floor} data-over>
        <form
          className={s.dock}
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className={s.who} role="group" aria-label="누구에게 줄 선물인가요">
            {PEOPLE.map((p) => (
              <button key={p} type="button" aria-pressed={p === who} onClick={() => setWho(p)}>
                {p}
              </button>
            ))}
          </div>
          <label className="mt-3 block">
            <span className="text-[14.5px] font-bold">살까 말까 하는 선물</span>
            <input
              ref={input}
              className={`${s.field} mt-1`}
              value={gift}
              onChange={(e) => {
                setGift(e.target.value);
                setWarn("");
              }}
              placeholder={HINT[who]}
              maxLength={16}
              autoComplete="off"
              enterKeyHint="done"
              data-testid="gift"
            />
          </label>
          {ask && !artOf(gift) && (
            <>
            <p className="mt-2 text-[14.5px] font-bold" role="status">
              비슷한 그림을 골라 주세요. 혼자 다르면 들켜요
            </p>
            <div className={s.arts} role="group" aria-label="비슷한 그림">
              {(Object.keys(ART_NAME) as Art[]).map((a) => (
                <button key={a} type="button" aria-pressed={a === art} aria-label={ART_NAME[a]} onClick={() => (setArt(a), setWarn(""))}>
                  <GiftArt art={a} size={40} />
                </button>
              ))}
            </div>
            </>
          )}
          <label className="mt-1 flex min-h-11 items-center gap-2.5 text-[15px]">
            <input type="checkbox" className="size-5 accent-[#e3603f]" checked={cash} onChange={(e) => setCash(e.target.checked)} data-testid="cash" />
            용돈 봉투도 같이 섞기
          </label>
          <p className="min-h-[22px] text-[14px] font-bold text-bad" role="status">
            {warn}
          </p>
          <button className="gbtn h-14 w-full text-[19px]" disabled={busy} data-testid="make">
            {busy ? "섞는 중" : "AI 추천 속에 숨기기"}
          </button>
        </form>
      </div>
    </>
  );
}
