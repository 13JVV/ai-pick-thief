"use client";
import { useEffect } from "react";

export function Modal({ children, onClose, label, dark = false }: { children: React.ReactNode; onClose?: () => void; label: string; dark?: boolean }) {
  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  // 창이 열린 동안 뒤 화면이 같이 스크롤되지 않게 한다
  useEffect(() => {
    const root = document.documentElement;
    const { overflow, paddingRight } = root.style;
    const bar = innerWidth - root.clientWidth; // 스크롤바가 사라지는 만큼 채워 화면이 옆으로 밀리지 않게
    root.style.overflow = "hidden";
    if (bar > 0) root.style.paddingRight = `${bar}px`;
    return () => {
      Object.assign(root.style, { overflow, paddingRight });
    };
  }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" onClick={onClose} role="dialog" aria-modal="true" aria-label={label}>
      <div
        className={`pop relative max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl p-4 pb-[max(env(safe-area-inset-bottom),16px)] sm:rounded-3xl ${dark ? "bg-[#1b1630] text-white" : "bg-paper text-ink"}`}
        onClick={(e) => e.stopPropagation()}
      >
        {onClose && (
          <button onClick={onClose} className="absolute right-2 top-2 h-11 w-11 rounded-full text-xl" aria-label="닫기">
            ✕
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
