"use client";
import { useSyncExternalStore } from "react";
import { GameIcon, type IconName } from "./GameIcon";
import { getThemePref, onThemeChange, setThemePref, type ThemePref } from "@/lib/client/theme";

const OPTIONS: { id: ThemePref; label: string; icon: IconName }[] = [
  { id: "auto", label: "자동", icon: "auto" },
  { id: "light", label: "밝게", icon: "sun" },
  { id: "dark", label: "어둡게", icon: "moon" },
];

export function ThemePicker({ className = "" }: { className?: string }) {
  const pref = useSyncExternalStore(onThemeChange, getThemePref, () => "auto" as ThemePref);
  return (
    <div className={`flex gap-1 ${className}`} role="group" aria-label="화면 색">
      {OPTIONS.map((o) => (
        <button key={o.id} onClick={() => setThemePref(o.id)} aria-pressed={pref === o.id} className={`pick flex min-w-14 flex-col items-center px-1 pb-1 pt-1 text-[12px] font-extrabold ${pref === o.id ? "pick-on" : "text-fg/75"}`}>
          <GameIcon name={o.icon} size={30} />
          {o.label}
        </button>
      ))}
    </div>
  );
}
