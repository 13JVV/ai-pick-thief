"use client";
// 아래 메뉴. 게임 화면을 넓게 쓰도록 평소에는 아이콘만 있는 납작한 띠로 있다가 커진다.
// - 마우스: 올리면 커지고 벗어나면 줄어든다
// - 터치: 누르면 바로 그 화면으로 가고, 잠깐 커져서 어디로 왔는지 이름을 보여 준다
// - 처음 들어왔을 때와 키보드로 옮겨 다닐 때도 이름이 보인다
import { useEffect, useRef, useState } from "react";
import { GameIcon, type IconName } from "@/app/_components/GameIcon";
import { useGame, type Tab } from "./store";

const TABS: { id: Tab & IconName; label: string }[] = [
  { id: "base", label: "기지" },
  { id: "raid", label: "털이" },
  { id: "defense", label: "방어" },
  { id: "dex", label: "도감" },
  { id: "rank", label: "순위" },
  { id: "menu", label: "메뉴" },
];

const INTRO_MS = 3500;
const AFTER_TAP_MS = 1600;

export function Dock() {
  const tab = useGame((s) => s.tab);
  const setTab = useGame((s) => s.setTab);
  const [open, setOpen] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = (ms?: number) => {
    clearTimeout(timer.current);
    setOpen(true);
    if (ms) timer.current = setTimeout(() => setOpen(false), ms);
  };
  const hide = () => {
    clearTimeout(timer.current);
    setOpen(false);
  };

  useEffect(() => {
    timer.current = setTimeout(() => setOpen(false), INTRO_MS);
    return () => clearTimeout(timer.current);
  }, []);

  return (
    <nav
      className="dock pointer-events-auto grid grid-cols-6"
      data-open={open}
      data-testid="dock"
      aria-label="메뉴"
      onPointerEnter={(e) => e.pointerType === "mouse" && show()}
      onPointerLeave={(e) => e.pointerType === "mouse" && hide()}
      onFocus={(e) => e.target.matches(":focus-visible") && show()}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && !e.currentTarget.matches(":hover") && hide()}
    >
      {TABS.map((t) => (
        <button
          key={t.id}
          onPointerUp={(e) => e.pointerType !== "mouse" && show(AFTER_TAP_MS)}
          onClick={() => {
            setTab(t.id);
            scrollTo({ top: 0 });
          }}
          className="dock-item"
          aria-current={tab === t.id ? "page" : undefined}
          aria-label={t.label}
          data-testid={`tab-${t.id}`}
        >
          <span className="dock-icon">
            <GameIcon name={t.id} size={26} />
          </span>
          <span className="dock-label" aria-hidden>
            {t.label}
          </span>
        </button>
      ))}
    </nav>
  );
}
