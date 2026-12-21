"use client";
import { useGame } from "./store";

/** "내 창고 털어봐" 링크 공유: Web Share API, 안 되면 링크 복사 */
export async function shareLink(nickname: string, text: string) {
  const url = `${location.origin}/base/${encodeURIComponent(nickname)}`;
  try {
    if (navigator.share) {
      await navigator.share({ title: "AI 픽 도둑", text, url });
      return;
    }
  } catch (e) {
    if ((e as Error).name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    useGame.getState().toast("링크를 복사했어요. 단톡방에 붙여 넣어 보세요!", "good");
  } catch {
    prompt("이 링크를 복사하세요", url);
  }
}
