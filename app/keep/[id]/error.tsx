"use client";
// 떠보기 방을 읽다가 데이터베이스나 서버가 실패했을 때
import { SiteHead } from "@/app/_components/Site";
import { Empty } from "../Trouble";

export default function KeepError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pt-1 text-fg">
      <SiteHead />
      <Empty retry={retry} />
    </main>
  );
}
