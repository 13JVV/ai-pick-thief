"use client";
import { useSyncExternalStore } from "react";
import { getThemePref, onThemeChange, setThemePref, type ThemePref } from "@/lib/client/theme";

const OPTIONS: { id: ThemePref; label: string }[] = [
  { id: "auto", label: "자동" },
  { id: "light", label: "☀️ 밝게" },
  { id: "dark", label: "🌙 어둡게" },
];

export function ThemePicker({ className = "" }: { className?: string }) {
  const pref = useSyncExternalStore(onThemeChange, getThemePref, () => "auto" as ThemePref);
  return (
    <div className={`grid grid-cols-3 gap-1 rounded-xl bg-well p-1 text-[13px] ${className}`} role="group" aria-label="화면 색">
      {OPTIONS.map((o) => (
        <button key={o.id} onClick={() => setThemePref(o.id)} aria-pressed={pref === o.id} className={`h-10 rounded-lg font-bold ${pref === o.id ? "bg-accent text-ink" : "text-fg/75"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
