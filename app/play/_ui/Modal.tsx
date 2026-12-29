"use client";
import { useEffect } from "react";

export function Modal({ children, onClose, label }: { children: React.ReactNode; onClose?: () => void; label: string }) {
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
        className="pop relative max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[18px] border-[3px] border-b-0 border-[var(--outline)] bg-paper p-4 pb-[max(env(safe-area-inset-bottom),16px)] text-fg shadow-[inset_0_0_0_2px_var(--rimlight)] sm:rounded-[14px_18px_12px_16px] sm:border-b-[3px]"
        onClick={(e) => e.stopPropagation()}
      >
        {onClose && (
          <button onClick={onClose} className="gbtn gbtn-red absolute right-3 top-3 z-10 h-11 w-11 px-0" aria-label="닫기">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M3 3l12 12M15 3L3 15" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
