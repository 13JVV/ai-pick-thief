"use client";
// 매대 하나. 윗줄(자주 나온 물건)은 감시 카메라가 훑고, 아랫줄(한 번만 나온 물건)은 아무도 안 본다.
import { useEffect, useRef, useState } from "react";
import { BrandCharacter } from "@/app/_components/BrandCharacter";
import { GameIcon } from "@/app/_components/GameIcon";
import { edgeFlash, haptic, reducedMotion, shake } from "@/lib/client/fx";
import { sfx } from "@/lib/client/sound";
import type { AskShelf, Goods, Shelf } from "@/lib/bag";
import { GAME_CATEGORIES, genrankQuestionUrl } from "@/lib/genrank/config";

const colorOf = (cat: string) => GAME_CATEGORIES.find((c) => c.key === cat)?.color;
const soundOn = () => localStorage.getItem("apt_sound") !== "off";
const PATROL = [0, 1, 2, 1];

export function ShelfView({ shelf, no, onSteal, exclude, weekLabel, demo }: { shelf: Shelf; no?: number; onSteal: (ask: AskShelf, g: Goods, from: HTMLElement) => void; /** 이미 보따리에 있는 물건 */ exclude?: string; weekLabel: string; /** 데모 물건은 GenRank에 없으므로 링크하지 않는다 */ demo?: boolean }) {
  const [at, setAt] = useState(0);
  const [page, setPage] = useState(0);
  const [lit, setLit] = useState(-1);
  const [calm, setCalm] = useState(false);
  const [msg, setMsg] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const ask = shelf.asks[Math.min(at, shelf.asks.length - 1)];
  const front = ask.front.filter((g) => g.id !== exclude);
  const corner = ask.corner.filter((g) => g.id !== exclude);
  const pages = Math.max(1, Math.ceil(front.length / 3));
  const show = front.slice((page % pages) * 3, (page % pages) * 3 + 3);
  const cornerShow = [0, 1].map((i) => corner[(page * 2 + i) % Math.max(1, corner.length)]).filter((g, i, l) => g && l.indexOf(g) === i);

  // 카메라가 도는 매대. 한 번 들키면 그 매대에서는 꺼진다(고르는 일을 막지 않게)
  useEffect(() => {
    if (calm || reducedMotion()) return;
    let i = 0;
    const t = setInterval(() => setLit(PATROL[i++ % PATROL.length]), 850);
    return () => clearInterval(t);
  }, [calm]);

  const take = (g: Goods, i: number, el: HTMLElement) => {
    if (i >= 0 && i === lit) {
      setCalm(true);
      setLit(-1);
      setMsg("카메라에 걸렸어요! 놀란 주인이 카메라를 꺼 버렸으니 다시 훔쳐 보세요.");
      shake(box.current);
      edgeFlash("#ff5d5d");
      haptic(60);
      if (soundOn()) sfx.caught();
      return;
    }
    setMsg("");
    haptic(12);
    if (soundOn()) sfx.pickup();
    onSteal(ask, g, el);
  };

  return (
    <div ref={box} className="kiosk" data-testid="shelf">
      <div className="awning awning-fit" aria-hidden />
      <div className="flex items-end justify-between gap-2 px-2.5 pt-1.5">
        <h2 className="title text-[22px] leading-none">
          {no ? <span className="mr-1.5 text-hl">{no}</span> : null}
          {shelf.label}
        </h2>
        {shelf.asks.length > 1 && (
          <div className="flex" role="group" aria-label="취향">
            {shelf.asks.map((a, i) => (
              <button
                key={a.slug}
                aria-pressed={i === at}
                onClick={() => {
                  setAt(i);
                  setPage(0);
                  setMsg("");
                }}
                className="kiosk-tag"
              >
                {a.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="relative mt-1 px-1 pt-2">
        {!calm && lit >= 0 && (
          <div className="kiosk-cam" aria-hidden>
            <GameIcon name="camera" size={30} />
          </div>
        )}
        <ul className="relative grid grid-cols-3" aria-label="자주 나온 물건">
          {!calm && lit >= 0 && <li className="kiosk-beam" style={{ transform: `translateX(${lit * 100}%)` }} aria-hidden />}
          {show.map((g, i) => (
            <li key={g.id}>
              <button onClick={(e) => take(g, i, e.currentTarget)} className="goods" data-testid="goods" data-lit={i === lit || undefined}>
                <span className="goods-art">
                  <BrandCharacter category={ask.cat} name={g.name} color={colorOf(ask.cat)} rarity={g.pick === "common" ? "epic" : "rare"} size={74} seed={i} animate />
                </span>
                <span className="goods-name">{g.name}</span>
                <span className="goods-n">
                  {g.asks}번 중 <b>{g.n}번</b>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="kiosk-plank" aria-hidden />
      </div>

      {cornerShow.length > 0 && (
        <div className="kiosk-corner">
          <p className="w-[76px] shrink-0 text-[12px] font-bold leading-tight">
            구석 자리
            <span className="block font-medium opacity-80">딱 한 번 나옴</span>
          </p>
          <ul className="grid min-w-0 flex-1 grid-cols-2 gap-1" aria-label="딱 한 번 나온 물건">
            {cornerShow.map((g, i) => (
              <li key={g.id} className="min-w-0">
                <button onClick={(e) => take(g, -1, e.currentTarget)} className="goods-dark" data-testid="goods-hidden">
                  <BrandCharacter category={ask.cat} name={g.name} color={colorOf(ask.cat)} rarity="common" size={38} seed={i} />
                  <span className="line-clamp-2 min-w-0 text-left text-[13px] font-bold leading-tight">{g.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex min-h-11 items-center justify-between gap-2 px-2.5 py-1">
        <p className="text-[12px] leading-snug text-fg/75" role="status">
          {msg || `AI가 말한 ${ask.distinct}가지 중 ${ask.once}가지는 한 번만 나왔어요`}
        </p>
        {(pages > 1 || corner.length > 2) && (
          <button onClick={() => setPage((p) => p + 1)} className="min-h-11 shrink-0 px-1 text-[14px] font-extrabold text-hl underline underline-offset-4">
            다른 물건 보기
          </button>
        )}
      </div>

      {!demo && (
        <p className="kiosk-src" data-testid="shelf-source">
          {weekLabel} 근거
          <a href={genrankQuestionUrl(ask.slug)} target="_blank" rel="noopener">
            GenRank: {ask.text}
          </a>
        </p>
      )}
    </div>
  );
}
