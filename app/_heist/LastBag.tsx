"use client";
// 다시 왔을 때: 지난 보따리의 물건이 새 주 AI 답에서 자리를 뺏겼는지 알려 준다.
import Link from "next/link";
import { useEffect, useState } from "react";
import { GameIcon } from "@/app/_components/GameIcon";
import type { Bag } from "@/lib/bag";

export const LAST_BAG = "apt_last_bag";

export function LastBag() {
  const [bag, setBag] = useState<Bag | null>(null);
  useEffect(() => {
    const code = localStorage.getItem(LAST_BAG);
    if (!code) return;
    let alive = true;
    fetch(`/api/bag/${code}`)
      .then((r) => (r.ok ? (r.json() as Promise<Bag>) : null))
      .then((b) => alive && setBag(b))
      .catch(() => {}); // 부가 안내라 못 읽으면 보여 주지 않는다
    return () => {
      alive = false;
    };
  }, []);
  if (!bag) return null;
  const gone = bag.items.filter((i) => i.gone);
  return (
    <Link href={`/bag/${bag.code}`} className="last-bag mt-3" data-testid="last-bag">
      <GameIcon name={gone.length ? "alarm" : "loot"} size={40} />
      <span className="min-w-0 flex-1 text-[14px] font-bold leading-snug">
        {gone.length
          ? `지난 보따리에서 ${gone[0].goods.name}${gone.length > 1 ? ` 말고도 ${gone.length - 1}개` : ""}, 이번 주 AI 답에서 사라졌어요`
          : bag.old
            ? "지난 보따리의 물건이 이번 주에도 모두 살아남았어요"
            : `내 보따리: ${bag.items.map((i) => i.goods.name).join(", ")}`}
      </span>
      <span className="shrink-0 text-[13px] font-extrabold text-hl underline underline-offset-4">열기</span>
    </Link>
  );
}
