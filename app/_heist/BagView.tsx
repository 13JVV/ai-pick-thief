"use client";
// 보따리: 장보기 목록(담았는지 표시), 친구에게 보내기, 친구가 하나 훔치고 바꿔치기, 내 가게에 진열
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandCharacter } from "@/app/_components/BrandCharacter";
import { GameIcon } from "@/app/_components/GameIcon";
import { PICK_LABEL, encodeBag, findUrl, shoppingList, type AskShelf, type Bag, type Goods, type Shelf } from "@/lib/bag";
import { josa } from "@/lib/client/format";
import { GAME_CATEGORIES, genrankBrandUrl, genrankQuestionUrl } from "@/lib/genrank/config";
import { LAST_BAG } from "./LastBag";
import { ShelfView } from "./ShelfView";

const colorOf = (cat: string) => GAME_CATEGORIES.find((c) => c.key === cat)?.color;

export function BagView({ bag, shelves, weekLabel, demo }: { bag: Bag; shelves: Shelf[]; weekLabel: string; demo: boolean }) {
  const router = useRouter();
  const [got, setGot] = useState<number[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [mine, setMine] = useState(true);
  const [note, setNote] = useState("");
  const shelfBox = useRef<HTMLDivElement>(null);
  const store = `apt_got_${bag.code}`;

  useEffect(() => {
    // 매대에서 막 나왔거나 전에 열어 본 보따리면 내 것, 링크로 받은 것이면 친구 것
    const seen: string[] = JSON.parse(localStorage.getItem("apt_my_bags") ?? "[]");
    const own = seen.includes(bag.code) || sessionStorage.getItem("apt_new_bag") === "1";
    sessionStorage.removeItem("apt_new_bag");
    setMine(own);
    if (own) {
      localStorage.setItem("apt_my_bags", JSON.stringify([bag.code, ...seen.filter((c) => c !== bag.code)].slice(0, 20)));
      localStorage.setItem(LAST_BAG, bag.code);
    }
    setGot(JSON.parse(localStorage.getItem(`apt_got_${bag.code}`) ?? "[]"));
  }, [bag.code]);

  useEffect(() => {
    if (open !== null) shelfBox.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [open]);

  const toggle = (i: number) => {
    const next = got.includes(i) ? got.filter((x) => x !== i) : [...got, i];
    setGot(next);
    localStorage.setItem(store, JSON.stringify(next));
  };

  const swap = (ask: AskShelf, g: Goods) => {
    const i = open!;
    const picks = bag.ref.picks.map((p, k): [string, string] => (k === i ? [ask.qid, g.id] : p));
    sessionStorage.setItem("apt_new_bag", "1");
    // 내 보따리에서 바꾸면 그냥 바꾸고, 친구 보따리면 무엇을 훔쳤는지 남긴다
    router.push(`/bag/${encodeBag({ ...bag.ref, picks, swap: mine ? undefined : { at: i, was: bag.ref.picks[i] } })}`);
  };

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setNote(done);
    } catch {
      prompt("이 글을 복사하세요", text);
    }
  };
  const list = () => shoppingList(bag, location.href);
  const send = async () => {
    const text = `${bag.gathering.label}에 이거 들고 갈게: ${bag.items.map((i) => i.goods.name).join(", ")}. 마음에 안 드는 건 하나 훔쳐서 바꿔 놔`;
    if (!navigator.share) return copy(`${text}\n${location.href}`, "링크를 복사했어요. 단톡방에 붙여 넣으세요");
    try {
      await navigator.share({ text, url: location.href });
    } catch (e) {
      if ((e as Error).name !== "AbortError") await copy(`${text}\n${location.href}`, "링크를 복사했어요. 단톡방에 붙여 넣으세요");
    }
  };

  const doneAll = got.length === bag.items.length;
  return (
    <>
      {bag.swapped && (
        <p className="speech mt-3 px-3 py-2 text-[15px] font-bold text-[#33231f]" data-testid="swapped">
          친구가 {josa(bag.swapped.was, ["을", "를"])} 훔쳐 가고 {josa(bag.items[bag.swapped.at].goods.name, ["을", "를"])} 넣어 놨어요!
        </p>
      )}
      <ul className="sheet rows mt-4 px-3" data-testid="bag-items">
        {bag.items.map((it, i) => {
          const g = it.goods;
          const find = findUrl(it.q.cat, g.name);
          return (
            <li key={i} className="py-3">
              <div className="flex items-center gap-2.5">
                <button role="checkbox" aria-checked={got.includes(i)} aria-label={`${g.name} 담았어요`} onClick={() => toggle(i)} className="tick">
                  {got.includes(i) && <GameIcon name="check" size={34} />}
                </button>
                <BrandCharacter category={it.q.cat} name={g.name} color={colorOf(it.q.cat)} rarity={g.pick === "common" ? "epic" : g.pick === "split" ? "rare" : "common"} size={58} seed={i} sleepy={it.gone} />
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-bold text-fg/75">
                    {it.label}, {PICK_LABEL[g.pick]}
                  </p>
                  <p className={`text-[18px] font-extrabold leading-tight ${got.includes(i) ? "line-through decoration-2 opacity-60" : ""}`}>{g.name}</p>
                  <p className="mt-0.5 text-[13px] leading-snug text-fg/80">
                    {it.gone ? (
                      <b className="text-bad">이번 주 AI 답에서 사라졌어요</b>
                    ) : (
                      <>
                        AI 답 {g.asks}번 중 <b>{g.n}번</b> 나옴
                      </>
                    )}
                    {bag.old && it.before !== null && !it.gone && it.before !== g.n && ` (지난주 집계는 ${it.before}번)`}
                  </p>
                </div>
                <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="gbtn gbtn-plain h-11 shrink-0 px-3 text-[14px]" data-testid="swap">
                  {mine ? "바꾸기" : "훔치기"}
                </button>
              </div>
              <p className="mt-1 flex flex-wrap gap-x-4 pl-[42px] text-[13px]">
                <a href={find.url} target="_blank" rel="noopener" className="flex min-h-11 items-center font-bold text-hl underline underline-offset-4">
                  {find.label}
                </a>
                {!demo && (
                  <a href={genrankBrandUrl(g.slug)} target="_blank" rel="noopener" className="flex min-h-11 items-center underline underline-offset-4">
                    GenRank에서 보기
                  </a>
                )}
                <Link href={`/q/${it.q.slug}`} className="flex min-h-11 items-center underline underline-offset-4">
                  이 매대의 근거
                </Link>
              </p>
              {open === i && shelves[i] && (
                <div ref={shelfBox} className="mb-2">
                  <p className="mb-1 text-[14px] font-bold">{mine ? "대신 넣을 물건을 고르세요" : `${josa(g.name, ["을", "를"])} 훔치는 대신 넣어 둘 물건을 고르세요`}</p>
                  <ShelfView shelf={shelves[i]} onSteal={swap} exclude={g.id} weekLabel={weekLabel} demo={demo} />
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-center text-[15px] font-bold" role="status" data-testid="progress">
        {note || (doneAll ? "다 챙겼어요. 이제 가기만 하면 돼요!" : got.length ? `${bag.items.length}개 중 ${got.length}개 담았어요` : "가게에서 담은 물건을 왼쪽 칸에 표시하세요")}
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2.5">
        <button onClick={send} className="gbtn col-span-2 h-14 text-[18px]" data-testid="send">
          친구에게 보따리 보내기
        </button>
        <button onClick={() => copy(list(), "목록을 복사했어요. 메모장에 붙여 넣으세요")} className="gbtn gbtn-plain h-12 text-[15px]" data-testid="copy">
          목록 복사
        </button>
        <Link href={`/play?bag=${bag.code}`} className="gbtn gbtn-gold h-12 text-[15px]" data-testid="display">
          내 가게에 진열
        </Link>
      </div>
      {!demo && (
        <details className="mt-3 text-[14px]">
          <summary className="flex min-h-11 cursor-pointer items-center font-bold text-hl underline underline-offset-4">GenRank에서 AI에 물은 질문 보기</summary>
          <ul>
            {[...new Map(bag.items.map((i) => [i.q.slug, i.q])).values()].map((q) => (
              <li key={q.slug}>
                <a href={genrankQuestionUrl(q.slug)} target="_blank" rel="noopener" className="flex min-h-11 items-center underline underline-offset-4">
                  {q.text}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
