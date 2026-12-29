// 동전 그림. 지름만 정확하고 무늬는 단순하게 그린다.
import type { COINS } from "@/lib/hole";
import s from "./hole.module.css";

export function Coin({ coin, px, drop = false }: { coin: Pick<(typeof COINS)[number], "won" | "tone">; px: number; drop?: boolean }) {
  return (
    <span className={`${s.coin} ${drop ? s.drop : ""}`} style={{ width: px, height: px, fontSize: Math.max(13, px * 0.3), background: coin.tone }} data-testid={drop ? "coin" : undefined}>
      {coin.won}
    </span>
  );
}
