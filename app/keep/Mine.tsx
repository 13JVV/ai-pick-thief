"use client";
// 이 기기에서 만든 떠보기. 주소를 잃어버려도 결과로 돌아갈 수 있다.
import Link from "next/link";
import { useEffect, useState } from "react";
import { myKeeps, type MyKeep } from "@/lib/client/share";

export function Mine() {
  const [list, setList] = useState<MyKeep[]>([]);
  // 서버에서는 알 수 없는 값이라 화면이 뜬 뒤에 읽는다
  useEffect(() => setList(myKeeps()), []);
  if (!list.length) return null;
  return (
    <section className="pt-9" data-testid="mine">
      <h2 className="title text-[26px]">내가 숨긴 선물</h2>
      <ul className="rows mt-1">
        {list.map((k) => (
          <li key={k.id}>
            <Link href={`/keep/${k.id}`} className="flex min-h-[56px] items-center justify-between gap-3 text-[16px]">
              <span>
                {k.who}, <b>{k.gift}</b>
              </span>
              <span className="shrink-0 text-[14px] underline underline-offset-4">{k.read ? "결과 다시 보기" : "답 왔는지 보기"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
