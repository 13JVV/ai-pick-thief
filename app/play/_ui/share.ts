"use client";
// 공유: Web Share API(되면 카드 이미지까지), 안 되면 글 복사. 공유에는 보상을 걸지 않는다(리서치 X9).
import * as fmt from "@/lib/client/format";
import { shareText } from "@/lib/economy/share";
import { useGame } from "./store";

export function myShare(headline?: string): { text: string; url: string; image: string } | null {
  const { state, snap } = useGame.getState();
  if (!state || !snap) return null;
  const p = state.player;
  const path = `/base/${encodeURIComponent(p.nickname)}`;
  const url = `${location.origin}${path}`;
  return {
    url,
    image: `${path}/opengraph-image?v=${p.units.length}-${Math.floor(state.now / 60_000)}`,
    text: shareText({
      weekLabel: snap.weekLabel,
      units: p.units.map((u) => u.rarity),
      slots: p.slotCount,
      worth: `${fmt.coins(p.netWorth)}코인`,
      set: { got: p.weekSet.got.length, total: p.weekSet.keys.length },
      raids: p.weeklyRaidWins,
      url,
      headline,
    }),
  };
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    useGame.getState().toast("복사했어요. 단톡방에 붙여 넣어 보세요!", "good");
  } catch {
    prompt("이 글을 복사하세요", text);
  }
}

export async function nativeShare(text: string, card: File | null) {
  if (!navigator.share) return copyText(text);
  try {
    const files = card ? [card] : [];
    await navigator.share(files.length && navigator.canShare?.({ files, text }) ? { files, text } : { text });
  } catch (e) {
    if ((e as Error).name !== "AbortError") await copyText(text);
  }
}
