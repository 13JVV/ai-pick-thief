"use client";
// 공유 창(리서치 문서 U11): 보내기 전에 카드와 글을 그대로 미리 보여 준다.
import { useEffect, useMemo, useState } from "react";
import { TabHead } from "@/app/_components/TabHead";
import { useGame } from "./store";
import { Modal } from "./Modal";
import { copyText, myShare, nativeShare } from "./share";

export function ShareSheet() {
  const share = useGame((s) => s.share);
  if (!share) return null;
  return <Sheet headline={share.headline} />;
}

function Sheet({ headline }: { headline?: string }) {
  const close = () => useGame.setState({ share: null });
  // 열 때의 모습으로 고정(보는 동안 숫자가 바뀌며 이미지를 다시 받지 않게)
  const s = useMemo(() => myShare(headline), [headline]);
  const [card, setCard] = useState<File | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!s) return;
    let url: string | null = null;
    let alive = true;
    fetch(s.image)
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const blob = await r.blob();
        if (!alive) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
        setCard(new File([blob], "ai-pick-thief.png", { type: "image/png" }));
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [s]);

  if (!s) return null;
  return (
    <Modal onClose={close} label="내 가게 자랑하기">
      <TabHead icon="camera" title="이번 주 내 가게" />
      <div className="mt-4 aspect-[1200/630] overflow-hidden border-[2.5px] border-[var(--outline)] bg-page shadow-[0_4px_0_var(--outline)]">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="이번 주 내 가게 카드" className="h-full w-full" data-testid="share-card" />
        ) : failed ? (
          <p className="flex h-full items-center justify-center px-4 text-center text-[13px] text-fg/75">카드를 그리지 못했어요. 글과 링크는 보낼 수 있어요.</p>
        ) : (
          <div className="skeleton h-full" />
        )}
      </div>
      <pre className="mt-3 whitespace-pre-wrap break-all border-l-4 border-[var(--color-accent)] bg-well p-3 font-sans text-[13px] leading-5" data-testid="share-text">
        {s.text}
      </pre>
      <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
        <button onClick={() => nativeShare(s.text, card)} className="gbtn h-13">
          공유하기
        </button>
        <button onClick={() => copyText(s.text)} className="gbtn gbtn-plain h-13">
          글 복사
        </button>
      </div>
      <p className="mt-2 text-[12px] text-fg/75">링크를 누른 친구는 가입 없이 바로 내 가게를 털러 올 수 있어요.</p>
    </Modal>
  );
}
