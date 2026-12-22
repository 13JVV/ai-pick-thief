// 길을 잃은 화면(없는 주소·없는 가게) 공통 모양
import Link from "next/link";

export function Lost({ title, text }: { title: string; text: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center text-fg">
      <p className="text-6xl" aria-hidden>
        🦝
      </p>
      <h1 className="mt-4 text-2xl font-black">{title}</h1>
      <p className="mt-2 text-fg/75">{text}</p>
      <Link href="/play" className="mt-6 flex h-14 w-full items-center justify-center rounded-2xl bg-accent text-lg font-black text-ink shadow-[0_5px_0_var(--color-accent-deep)]">
        내 가게로 가기
      </Link>
      <Link href="/" className="mt-3 flex h-11 items-center text-sm text-fg/75 underline underline-offset-2">
        AI 픽 도둑은 어떤 게임인가요?
      </Link>
    </main>
  );
}
