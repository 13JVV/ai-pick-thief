"use client";
// 모임 털이에서 가져온 보따리를 내 가게에 진열하는 창. 무엇을 진열할지는 서버가 정한다.
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandCharacter } from "@/app/_components/BrandCharacter";
import { TabHead } from "@/app/_components/TabHead";
import type { Bag } from "@/lib/bag";
import type { BagResult } from "@/lib/economy/core";
import { josa } from "@/lib/client/format";
import { GAME_CATEGORIES } from "@/lib/genrank/config";
import { Modal } from "./Modal";
import { useGame } from "./store";

const done = (r: unknown) => {
  const { placed, added, coins } = r as BagResult;
  return `${placed ? `${josa(placed, ["을", "를"])} 진열했어요` : `물건값으로 ${coins}코인을 받았어요`}${added ? `. 도감 ${added}개 추가` : ""}`;
};

export function BagDelivery({ code }: { code: string }) {
  const router = useRouter();
  const act = useGame((s) => s.act);
  const [bag, setBag] = useState<Bag | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    fetch(`/api/bag/${encodeURIComponent(code)}`)
      .then(async (r) => (r.ok ? setBag(await r.json()) : setError((await r.json()).error)))
      .catch(() => setError("연결이 끊겨 보따리를 열지 못했어요"));
  }, [code]);
  const close = () => {
    setOpen(false);
    router.replace("/play"); // 새로고침해도 창이 다시 뜨지 않게
  };
  if (!open) return null;
  return (
    <Modal label="보따리 진열하기" onClose={close}>
      <TabHead icon="loot" title="보따리 도착" />
      {error ? (
        <p className="mt-4 text-[15px]">{error}</p>
      ) : (
        <>
          <ul className="mt-4 grid grid-cols-4 gap-1">
            {(bag?.items ?? []).map((i, k) => (
              <li key={k} className="flex flex-col items-center text-center text-[12px] font-bold leading-tight">
                <BrandCharacter category={i.q.cat} name={i.goods.name} color={GAME_CATEGORIES.find((c) => c.key === i.q.cat)?.color} rarity="common" size={56} />
                <span className="line-clamp-2">{i.goods.name}</span>
              </li>
            ))}
          </ul>
          {!bag && <div className="skeleton h-20" />}
          <p className="mt-3 text-[14px] leading-relaxed text-fg/80">이번 주 순위에 있는 물건은 도감에 올라가고, 에픽 등급까지는 하나가 바로 진열돼요. 진열할 물건이 없으면 코인을 받아요. 일주일에 한 번 할 수 있어요.</p>
        </>
      )}
      <button
        disabled={busy || (!bag && !error)}
        onClick={async () => {
          if (!error) {
            setBusy(true);
            await act({ type: "bag", code }, done);
          }
          close();
        }}
        className="gbtn mt-4 h-13 w-full"
        data-testid="bag-display"
      >
        {error ? "내 가게로" : "내 가게에 진열하기"}
      </button>
    </Modal>
  );
}
