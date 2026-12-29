"use client";
// 데이터베이스나 서버에 문제가 생겼을 때. 무엇을 하면 되는지 알려 주고 다시 시도하게 한다.
import Link from "next/link";
import { useState } from "react";
import { GameIcon } from "./_components/GameIcon";

export default function ErrorPage({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const [n, setN] = useState(0);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center text-fg" role="alert">
      <GameIcon name="dizzy" size={96} />
      <h1 className="title mt-4 text-[27px] leading-tight">매대 문이 안 열려요</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-fg/80">
        이번 주 AI 답을 읽어 오는 데 실패했어요. 만들어 둔 보따리와 내 가게는 그대로 있어요.
        {n > 1 && " 계속 안 되면 몇 분 뒤에 다시 열어 주세요."}
      </p>
      <button
        onClick={() => {
          setN(n + 1);
          retry();
        }}
        className="gbtn mt-6 h-14 w-full text-[18px]"
      >
        다시 시도
      </button>
      <Link href="/" className="mt-3 flex min-h-11 items-center underline underline-offset-4">
        첫 화면으로
      </Link>
    </main>
  );
}
