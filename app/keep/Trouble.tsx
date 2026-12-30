"use client";
// 떠보기에서 느릴 때, 끊겼을 때, 실패했을 때, 비었을 때 보여 주는 말을 한곳에 모았다.
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { GameIcon } from "@/app/_components/GameIcon";
import n from "./next.module.css";

/** 이만큼 지나도 답이 없으면 느리다고 알린다 */
const SLOW_MS = 3000;

const watch = (f: () => void) => {
  addEventListener("online", f);
  addEventListener("offline", f);
  return () => {
    removeEventListener("online", f);
    removeEventListener("offline", f);
  };
};
const useOnline = () => useSyncExternalStore(watch, () => navigator.onLine, () => true);

/** busy: 서버를 기다리는 중, error: 실패한 까닭, keep: 그대로 남아 있는 것, back: 연결이 돌아온 뒤에 할 일, retry: 다시 하기 */
export function Trouble({ busy = false, error = "", keep, back = "연결되면 다시 눌러 주세요.", retry }: { busy?: boolean; error?: string; keep: string; back?: string; retry?: () => void }) {
  const online = useOnline();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!busy) return setSlow(false);
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(t);
  }, [busy]);
  const text = !online ? `인터넷이 끊겼어요. ${keep} ${back}` : error ? `${error}${/[.!?]$/.test(error) ? "" : "."} ${keep}` : slow ? `답이 늦어지고 있어요. ${keep} 화면을 닫지 말고 조금만 기다려 주세요.` : "";
  if (!text) return null;
  return (
    <div className={n.trouble} role="alert" data-testid="trouble">
      <p>{text}</p>
      {online && error && retry && (
        <button type="button" onClick={retry}>
          다시 하기
        </button>
      )}
    </div>
  );
}

/** 보여 줄 진열장이 없을 때. retry 가 있으면 서버 문제, 없으면 지워졌거나 잘린 주소 */
export function Empty({ retry }: { retry?: () => void }) {
  return (
    <div className="flex flex-col text-center" data-testid={retry ? "keep-error" : "no-keep"} role={retry ? "alert" : undefined}>
      <GameIcon name="dizzy" size={84} className="mx-auto mt-14" />
      <h1 className="title mt-4 text-[27px]">{retry ? "진열장이 안 열려요" : "진열장이 비었어요"}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-fg/80">
        {retry ? "서버에서 진열장을 가져오지 못했어요. 숨긴 선물과 고른 순서는 지워지지 않았어요." : "주소가 잘렸거나, 만든 지 2주가 지나 지워졌어요."}
      </p>
      {retry && (
        <button className="gbtn mt-6 h-14 text-[18px]" onClick={retry}>
          다시 열기
        </button>
      )}
      <Link href="/" className={retry ? "mt-3 flex min-h-11 items-center justify-center underline underline-offset-4" : "gbtn mt-6 h-14 text-[18px]"}>
        {retry ? "첫 화면으로" : "새로 해 보기"}
      </Link>
    </div>
  );
}
