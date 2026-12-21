"use client";
import { useEffect, useState } from "react";
import { useGame } from "./store";
import type { CategorySnap } from "@/lib/genrank/snapshot";

/** 서버 시각 기준 현재 시각을 interval 마다 갱신 */
export function useNow(interval = 1000): number {
  const now = useGame((s) => s.now);
  const [t, setT] = useState(() => now());
  useEffect(() => {
    const id = setInterval(() => setT(now()), interval);
    return () => clearInterval(id);
  }, [interval, now]);
  return t;
}

/** 서버가 마지막으로 알려 준 코인 + 초당 수입 × 경과 시간 (화면 예측) */
export function useLiveCoins(interval = 100): number {
  const state = useGame((s) => s.state);
  const receivedAt = useGame((s) => s.receivedAt);
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((x) => x + 1), interval);
    return () => clearInterval(id);
  }, [interval]);
  if (!state) return 0;
  return state.player.coins + state.player.incomeRate * ((Date.now() - receivedAt) / 1000);
}

export function useCategory(): (key: string) => CategorySnap | undefined {
  const snap = useGame((s) => s.snap);
  return (key: string) => snap?.categories.find((c) => c.key === key || key.startsWith(c.key + ":"));
}
