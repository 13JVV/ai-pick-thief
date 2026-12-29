"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { GameIcon, type IconName } from "@/app/_components/GameIcon";
import { ThiefRun } from "@/app/_components/StartButton";
import { useGame } from "./store";
import { Hud } from "./Hud";
import { Conveyor } from "./Conveyor";
import { BaseGrid, RebirthPanel } from "./BaseGrid";
import { BrandCard } from "./BrandCard";
import { RaidModal, RaidTab } from "./Raid";
import { DefenseTab } from "./Defense";
import { DexTab, MenuTab, RankTab } from "./Tabs";
import { OfflinePopup, TutorialBar } from "./Popups";
import { WeeklyShowOverlay } from "./WeeklyShow";
import { RestCard } from "./RestCard";
import { RevealOverlay } from "./Reveal";
import { ShareSheet } from "./ShareSheet";
import { Modal } from "./Modal";
import { Dock } from "./Dock";
import { BagDelivery } from "./BagDelivery";

export function Game({ raidTarget, bagCode }: { raidTarget?: string; bagCode?: string }) {
  const init = useGame((s) => s.init);
  const refresh = useGame((s) => s.refresh);
  const loading = useGame((s) => s.loading);
  const fatal = useGame((s) => s.fatal);
  const state = useGame((s) => s.state);
  const snap = useGame((s) => s.snap);
  const status = useGame((s) => s.status);
  const tab = useGame((s) => s.tab);
  const offline = useGame((s) => s.offline);
  const slow = useGame((s) => s.slow);
  const retry = useGame((s) => s.retry);
  const toasts = useGame((s) => s.toasts);
  const startRaid = useGame((s) => s.startRaid);
  const [invite, setInvite] = useState<string | null>(raidTarget ?? null);

  useEffect(() => {
    void init();
  }, [init]);

  // 접속 확인(수입 100% 유지)과 다른 플레이어가 털어 간 결과 반영
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 15_000);
    const onVis = () => document.visibilityState === "visible" && void refresh();
    const onOnline = () => void refresh();
    const onOffline = () => useGame.setState({ offline: true });
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [refresh]);

  // 화면은 플레이어 상태와 이번 주 스냅숏이 둘 다 있어야 그린다
  if (fatal && (!state || !snap)) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center text-fg">
        <GameIcon name="dizzy" size={84} />
        <h1 className="mt-3 text-xl font-black">{fatal.code === "no_data" ? "이번 주 AI 추천 데이터를 아직 받지 못했어요" : "게임을 불러오지 못했어요"}</h1>
        <p className="mt-2 text-fg/75">{fatal.error}</p>
        <button onClick={() => init()} className="gbtn mt-6 h-13 w-full">
          다시 시도
        </button>
        <Link href="/" className="mt-3 text-sm underline">
          처음으로
        </Link>
      </main>
    );
  }

  if (loading || !state || !snap) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center text-fg" aria-busy="true">
        <ThiefRun>
          <p className="mt-6 text-[16px] font-extrabold">아지트로 도망치는 중</p>
          <p className="mt-1 text-[13px] text-fg/75">이번 주 AI 추천 데이터를 불러오고 있어요</p>
          <p className="mt-4 text-[14px] leading-relaxed">AI 6곳이 추천한 브랜드를 사고 훔쳐 가게를 키우는 게임이에요. 순위가 바뀌는 주마다 내 브랜드의 등급과 수입도 바뀌어요.</p>
          {slow && (
            <p className="mt-3 text-[13px] text-fg/75">
              응답이 느려요. 조금만 기다려 주세요.{" "}
              <button onClick={() => init()} className="min-h-11 px-2 underline">
                다시 시도
              </button>
            </p>
          )}
        </ThiefRun>
      </main>
    );
  }

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-32">
      <Hud />
      {offline && (
        <Banner tone="bad" icon="cross">
          연결이 끊겼어요. 다시 연결되면 자동으로 이어져요.{" "}
          <button className="underline" onClick={() => retry()}>
            지금 다시 시도
          </button>
        </Banner>
      )}
      {slow && !offline && <Banner tone="info" icon="timer">서버 응답이 느려요. 코인은 안전해요</Banner>}
      {status?.stale && (
        <Banner tone="warn" icon="warn">GenRank 연결이 늦어 {status.weekLabel} 데이터로 운영 중이에요. 새 주 데이터가 들어오면 자동으로 바뀌어요.</Banner>
      )}
      {status?.source === "demo" && <Banner tone="warn" icon="flag">데모 데이터(지어낸 브랜드)로 실행 중이에요. 실제 GenRank 데이터가 아니에요.</Banner>}

      <main>
        {tab === "base" && (
          <>
            <Conveyor />
            <BaseGrid />
            <RebirthPanel />
          </>
        )}
        {tab === "raid" && <RaidTab />}
        {tab === "defense" && <DefenseTab />}
        {tab === "dex" && <DexTab />}
        {tab === "rank" && <RankTab />}
        {tab === "menu" && <MenuTab />}
      </main>

      {/* 안내 띠는 메뉴 위에 얹혀 있어서 메뉴가 커지면 같이 올라간다 */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md">
        <TutorialBar />
        <Dock />
      </div>

      <div className="pointer-events-none fixed inset-x-0 top-24 z-[60] mx-auto flex max-w-md flex-col items-center gap-1 px-3" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`pop flex items-center gap-1.5 rounded-[4px_12px_4px_10px] border-[2.5px] border-[var(--outline)] px-3 py-1.5 text-[14px] font-extrabold ${t.tone === "bad" ? "bg-danger text-white" : t.tone === "good" ? "bg-mint text-ink" : "bg-field text-fg"}`}>
            <GameIcon name={t.tone === "bad" ? "cross" : t.tone === "good" ? "check" : "raid"} size={22} />
            {t.text}
          </div>
        ))}
      </div>

      <RestCard />
      <BrandCard />
      <RaidModal />
      <RevealOverlay />
      <OfflinePopup />
      <ShareSheet />
      <WeeklyShowOverlay />
      {bagCode && <BagDelivery code={bagCode} />}
      {invite && (
        <Modal label="친구 기지 털기" onClose={() => setInvite(null)}>
          <GameIcon name="raid" size={64} />
          <h2 className="mt-2 text-xl font-black">{invite}의 창고를 털러 왔어요!</h2>
          <p className="mt-1 text-[14px] text-fg/75">털이 티켓 1장을 써요. 막 시작한 기지는 30분 동안 보호받아요.</p>
          <button
            onClick={async () => {
              const r = await fetch(`/api/base/${encodeURIComponent(invite)}`);
              const b = await r.json();
              setInvite(null);
              if (!r.ok) return useGame.getState().toast(b.error ?? "그 기지를 찾을 수 없어요", "bad");
              if (b.id === state.player.id) return useGame.getState().toast("내 기지예요! 친구에게 링크를 보내 보세요");
              await startRaid(`player:${b.id}`);
            }}
            className="gbtn mt-4 h-13 w-full"
          >
            털러 가기
          </button>
        </Modal>
      )}
    </div>
  );
}

function Banner({ children, tone, icon }: { children: React.ReactNode; tone: "bad" | "warn" | "info"; icon: IconName }) {
  const cls = tone === "bad" ? "bg-danger text-white" : tone === "warn" ? "bg-accent text-ink" : "bg-info text-ink";
  return (
    <div className={`flex items-center gap-2 border-y-[2.5px] border-[var(--outline)] px-3 py-1.5 text-[13px] font-semibold ${cls}`} role="status">
      <GameIcon name={icon} size={24} />
      <p>{children}</p>
    </div>
  );
}
