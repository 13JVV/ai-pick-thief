"use client";
// 첫 화면과 보따리에서 인터넷이 끊기거나 다음 화면이 늦게 열릴 때 무엇을 하면 되는지 알려 준다.
import { useEffect, useState, useSyncExternalStore } from "react";
import { GameIcon } from "@/app/_components/GameIcon";

const SLOW_MS = 4000;

const watchNet = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

export function NetNotice({ waiting = false, href }: { waiting?: boolean; href?: string }) {
  const offline = useSyncExternalStore(watchNet, () => !navigator.onLine, () => false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!waiting) return;
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => {
      clearTimeout(t);
      setSlow(false);
    };
  }, [waiting]);

  if (!offline && !slow) return null;
  return (
    <div className="net-notice" role="status" data-testid="net-notice">
      <GameIcon name={offline ? "dizzy" : "timer"} size={36} />
      <p className="min-w-0 flex-1">
        <b className="block text-[15px]">{offline ? "인터넷이 끊겼어요" : "보따리가 늦게 열리고 있어요"}</b>
        {offline ? "훔친 물건은 그대로 있어요. 다시 연결되면 이어서 할 수 있어요." : "조금 더 기다리거나 다시 열어 보세요. 훔친 물건은 그대로예요."}
      </p>
      {!offline && href && (
        <a href={href} className="flex min-h-11 shrink-0 items-center font-extrabold underline underline-offset-4">
          다시 열기
        </a>
      )}
    </div>
  );
}
