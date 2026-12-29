"use client";
// 모임 털이: 매대를 돌며 하나씩 훔치고, 다 차면 보따리 주소로 간다.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandCharacter } from "@/app/_components/BrandCharacter";
import { Thief } from "@/app/_components/Thief";
import { encodeBag, type AskShelf, type Goods, type Shelf } from "@/lib/bag";
import { flyClone, reducedMotion } from "@/lib/client/fx";
import { sfx } from "@/lib/client/sound";
import { GAME_CATEGORIES } from "@/lib/genrank/config";
import { NetNotice } from "./NetNotice";
import { ShelfView } from "./ShelfView";

type Loot = { ask: AskShelf; g: Goods };

export function Heist({ gathering, shelves, week, weekLabel, demo }: { gathering: string; shelves: Shelf[]; week: string; weekLabel: string; demo?: boolean }) {
  const router = useRouter();
  const [loot, setLoot] = useState<(Loot | null)[]>(() => shelves.map(() => null));
  const [at, setAt] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const slots = useRef<(HTMLElement | null)[]>([]);
  const left = loot.filter((x) => !x).length;
  const code = left ? null : encodeBag({ gathering, week, picks: loot.map((x) => [x!.ask.qid, x!.g.id]) });

  useEffect(() => {
    if (code) router.prefetch(`/bag/${code}`);
  }, [code, router]);

  const steal = (ask: AskShelf, g: Goods, from: HTMLElement) => {
    // 날아가는 그림은 장식이라 기다리지 않는다(빨리 눌러도 물건이 섞이지 않게)
    const art = from.querySelector("svg");
    const to = slots.current[at];
    if (art && to) void flyClone(art, to, 380);
    const next = loot.map((x, k) => (k === at ? { ask, g } : x));
    setLoot(next);
    const empty = next.findIndex((x) => !x);
    if (empty >= 0) setAt(empty);
  };

  const leave = () => {
    if (!code || leaving) return;
    setLeaving(true);
    sessionStorage.setItem("apt_new_bag", "1");
    if (localStorage.getItem("apt_sound") !== "off") sfx.win();
    setTimeout(() => router.push(`/bag/${code}`), reducedMotion() ? 0 : 700);
  };

  return (
    <section aria-label="매대 털기" className="mt-3">
      <ShelfView key={at} shelf={shelves[at]} no={at + 1} onSteal={steal} exclude={loot[at]?.g.id} weekLabel={weekLabel} demo={demo} />

      <div className={`sack ${leaving ? "sack-go" : ""}`} data-testid="sack">
        <span className="sack-thief" aria-hidden>
          <Thief size={58} carrying={!left} />
        </span>
        <ol className="grid min-w-0 flex-1 grid-cols-4 gap-1.5" aria-label="보따리">
          {shelves.map((s, i) => {
            const x = loot[i];
            return (
              <li key={s.label} className="min-w-0">
                <button
                  ref={(el) => {
                    slots.current[i] = el;
                  }}
                  onClick={() => setAt(i)}
                  aria-current={i === at ? "step" : undefined}
                  aria-label={x ? `${s.label}: ${x.g.name}, 다시 고르기` : `${s.label} 매대로 가기`}
                  className="sack-slot"
                  data-full={!!x || undefined}
                >
                  {x ? <BrandCharacter category={x.ask.cat} name={x.g.name} color={GAME_CATEGORIES.find((c) => c.key === x.ask.cat)?.color} rarity="common" size={38} /> : <span className="title text-[17px] opacity-50">{i + 1}</span>}
                  <span className="w-full truncate font-bold tracking-tight">{x ? x.g.name : s.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      {left ? (
        <p className="mt-2 text-center text-[14px] font-bold" data-testid="left">
          {left === shelves.length ? "마음에 드는 물건을 눌러 훔치세요. 불빛이 지나간 뒤가 안전해요" : `${left}개만 더 훔치면 보따리가 완성돼요`}
        </p>
      ) : (
        <button onClick={leave} className="gbtn mt-2.5 h-14 w-full text-[19px]" data-testid="leave">
          보따리 들고 나가기
        </button>
      )}
      <NetNotice waiting={leaving} href={code ? `/bag/${code}` : undefined} />
    </section>
  );
}
