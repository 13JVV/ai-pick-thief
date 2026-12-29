"use client";
// 쉬어 가기 안내(리서치 문서 U13): 10분쯤 놀면 오늘 얻은 것을 정리해 주고, 그만해도 손해가 아니라고 알려 준다.
// 화면을 막지 않는 카드로 띄우고, 더 하기로 하면 20분 뒤에 다시 묻는다. 겁주는 문구는 쓰지 않는다(X5).
import { useEffect, useRef, useState } from "react";
import { ECONOMY } from "@/lib/economy/constants";
import type { PlayerView } from "@/lib/server/game";
import * as fmt from "@/lib/client/format";
import { BrandCharacter } from "@/app/_components/BrandCharacter";
import { GameIcon, type IconName } from "@/app/_components/GameIcon";
import { useGame } from "./store";

const KEY = "apt_rest";
const FIRST_MS = 10 * 60_000;
const AGAIN_MS = 20 * 60_000;
const TICK_MS = 5_000;

interface Session {
  id: string;
  activeMs: number;
  nextAt: number;
  base: { income: number; dex: number; raids: number; stamps: number; week: string };
}

function begin(p: PlayerView, week: string): Session {
  return { id: p.id, activeMs: 0, nextAt: FIRST_MS, base: { income: p.incomeRate, dex: p.collection.length, raids: p.totalRaidWins, stamps: p.weekSet.got.length, week } };
}

function load(p: PlayerView, week: string): Session {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Session | null;
    if (s?.id === p.id && s.base) return s;
  } catch {}
  return begin(p, week);
}

export function RestCard() {
  const [open, setOpen] = useState<"card" | "bye" | null>(null);
  const [gains, setGains] = useState<{ icon: IconName; text: string }[]>([]);
  const [minutes, setMinutes] = useState(10);
  const session = useRef<Session | null>(null);
  const save = () => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(session.current));
    } catch {}
  };

  useEffect(() => {
    let last = Date.now();
    const id = setInterval(() => {
      const t = Date.now();
      const dt = Math.min(TICK_MS * 2, t - last);
      last = t;
      const g = useGame.getState();
      if (!g.state || document.visibilityState !== "visible") return;
      const p = g.state.player;
      const s = (session.current ??= load(p, g.state.week));
      s.activeMs += dt;
      save();
      // 털이·발표·공개 연출 중에는 끼어들지 않고 끝날 때까지 기다린다
      const busy = g.raid || g.event || g.reveal || g.share || g.offlineGain || g.cardKey;
      if (s.activeMs < s.nextAt || busy) return;
      s.nextAt = s.activeMs + AGAIN_MS;
      save();
      const b = s.base;
      const stamps = p.weekSet.got.length - (b.week === g.state.week ? b.stamps : 0);
      setGains(
        [
          p.incomeRate > b.income && { icon: "loot" as const, text: `초당 수입 ${fmt.rate(b.income)}에서 ${fmt.rate(p.incomeRate)}로` },
          p.collection.length > b.dex && { icon: "dex" as const, text: `새 브랜드 ${p.collection.length - b.dex}개` },
          p.totalRaidWins > b.raids && { icon: "raid" as const, text: `털이 성공 ${p.totalRaidWins - b.raids}번` },
          stamps > 0 && { icon: "stamp" as const, text: `주간 세트 도장 ${stamps}개` },
        ].filter((x) => !!x),
      );
      setMinutes(Math.round(s.activeMs / 60_000));
      setOpen("card");
    }, TICK_MS);
    return () => clearInterval(id);
  }, []);

  if (!open) return null;
  const offline = `자리를 비워도 ${ECONOMY.offlineMaxMs / 3600_000}시간까지 코인이 절반 속도로 쌓이고, 금고 ${ECONOMY.vaultSlots}칸은 털리지 않아요.`;

  if (open === "bye")
    return (
      <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-stage px-6 text-center text-fg" role="dialog" aria-modal="true" aria-label="쉬어 가기" data-testid="rest-bye">
        <BrandCharacter name="잘자요" rarity="common" size={130} sleepy animate />
        <h2 className="mt-4 text-2xl font-black">푹 쉬고 와요!</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-fg/75">이제 창을 닫아도 돼요. {offline}</p>
        <button onClick={() => setOpen(null)} className="gbtn gbtn-plain mt-6 h-13 w-full max-w-xs">
          다시 돌아왔어요
        </button>
      </div>
    );

  return (
    <aside className="pop fixed inset-x-0 bottom-[calc(80px+env(safe-area-inset-bottom))] z-[45] mx-auto w-[calc(100%-24px)] max-w-[424px] sheet p-4 text-fg" role="status" data-testid="rest-card">
      <h2 className="flex items-center gap-2 text-[17px] font-black">
        <GameIcon name="moon" size={34} />
        {minutes}분 놀았어요. 오늘 수확은 충분해요!</h2>
      {gains.length > 0 && (
        <ul className="mt-2 grid gap-1 text-[13px] font-bold">
          {gains.map((g) => (
            <li key={g.text} className="flex items-center gap-2">
              <GameIcon name={g.icon} size={26} />
              {g.text}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-[12px] text-fg/75">{offline}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={() => setOpen("bye")} className="gbtn">
          오늘은 여기까지
        </button>
        <button onClick={() => setOpen(null)} className="gbtn gbtn-plain">
          조금 더 할래요
        </button>
      </div>
    </aside>
  );
}
