"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useGame, type Tab } from "./store";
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

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: "base", icon: "🏠", label: "기지" },
  { id: "raid", icon: "🦝", label: "털이" },
  { id: "defense", icon: "🛡️", label: "방어" },
  { id: "dex", icon: "📖", label: "도감" },
  { id: "rank", icon: "🏆", label: "순위" },
  { id: "menu", icon: "☰", label: "메뉴" },
];

export function Game({ raidTarget }: { raidTarget?: string }) {
  const init = useGame((s) => s.init);
  const refresh = useGame((s) => s.refresh);
  const loading = useGame((s) => s.loading);
  const fatal = useGame((s) => s.fatal);
  const state = useGame((s) => s.state);
  const snap = useGame((s) => s.snap);
  const status = useGame((s) => s.status);
  const tab = useGame((s) => s.tab);
  const setTab = useGame((s) => s.setTab);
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
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center text-white">
        <p className="text-5xl">😵</p>
        <h1 className="mt-3 text-xl font-black">{fatal.code === "no_data" ? "이번 주 AI 추천 데이터를 아직 받지 못했어요" : "게임을 불러오지 못했어요"}</h1>
        <p className="mt-2 text-white/70">{fatal.error}</p>
        <button onClick={() => init()} className="mt-6 h-12 w-full rounded-xl bg-amber-400 font-black text-ink">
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
      <main className="mx-auto max-w-md px-3 pt-4 text-white" aria-busy="true">
        <div className="skeleton h-14 rounded-2xl" />
        <p className="mt-6 text-center text-[15px] font-bold">이번 주 AI 추천 데이터를 불러오는 중…</p>
        {slow && (
          <p className="mt-2 text-center text-[13px] text-white/70">
            응답이 느려요. 조금만 기다려 주세요.{" "}
            <button onClick={() => init()} className="underline">
              다시 시도
            </button>
          </p>
        )}
        <div className="skeleton mt-6 h-32 rounded-2xl" />
        <div className="mt-4 grid grid-cols-5 gap-1.5">
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="skeleton aspect-[4/5] rounded-xl" />
          ))}
        </div>
      </main>
    );
  }

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-36">
      <Hud />
      {offline && (
        <Banner tone="bad">
          📴 연결이 끊겼어요. 다시 연결되면 자동으로 이어져요.{" "}
          <button className="underline" onClick={() => retry()}>
            지금 다시 시도
          </button>
        </Banner>
      )}
      {slow && !offline && <Banner tone="info">⏳ 서버 응답이 느려요… 코인은 안전해요</Banner>}
      {status?.stale && (
        <Banner tone="warn">⚠️ GenRank 연결이 늦어 {status.weekLabel} 데이터로 운영 중이에요. 새 주 데이터가 들어오면 자동으로 바뀌어요.</Banner>
      )}
      {status?.source === "demo" && <Banner tone="warn">🧪 데모 데이터(지어낸 브랜드)로 실행 중이에요. 실제 GenRank 데이터가 아니에요.</Banner>}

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

      <TutorialBar />
      <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto grid max-w-md grid-cols-6 border-t border-white/10 bg-[#1b1630] pb-[env(safe-area-inset-bottom)] text-white" aria-label="메뉴">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[12px] font-bold ${tab === t.id ? "text-amber-300" : "text-white/70"}`}
            aria-current={tab === t.id ? "page" : undefined}
            data-testid={`tab-${t.id}`}
          >
            <span className="text-xl leading-6">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>

      <div className="pointer-events-none fixed inset-x-0 top-24 z-[60] mx-auto flex max-w-md flex-col items-center gap-1 px-3" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`pop rounded-full px-4 py-2 text-[14px] font-bold shadow-lg ${t.tone === "bad" ? "bg-rose-500 text-white" : t.tone === "good" ? "bg-emerald-400 text-ink" : "bg-white text-ink"}`}>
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
      {invite && (
        <Modal label="친구 기지 털기" onClose={() => setInvite(null)}>
          <p className="text-4xl">🦝</p>
          <h2 className="mt-1 text-xl font-black">{invite}의 창고를 털러 왔어요!</h2>
          <p className="mt-1 text-[14px] text-ink/70">털이 티켓 1장을 써요. 막 시작한 기지는 30분 동안 보호받아요.</p>
          <button
            onClick={async () => {
              const r = await fetch(`/api/base/${encodeURIComponent(invite)}`);
              const b = await r.json();
              setInvite(null);
              if (!r.ok) return useGame.getState().toast(b.error ?? "그 기지를 찾을 수 없어요", "bad");
              if (b.id === state.player.id) return useGame.getState().toast("내 기지예요! 친구에게 링크를 보내 보세요");
              await startRaid(`player:${b.id}`);
            }}
            className="mt-4 h-12 w-full rounded-xl bg-amber-400 font-black"
          >
            털러 가기
          </button>
        </Modal>
      )}
    </div>
  );
}

function Banner({ children, tone }: { children: React.ReactNode; tone: "bad" | "warn" | "info" }) {
  const cls = tone === "bad" ? "bg-rose-600" : tone === "warn" ? "bg-amber-500 text-ink" : "bg-sky-600";
  return (
    <div className={`px-3 py-2 text-[13px] font-semibold text-white ${cls}`} role="status">
      {children}
    </div>
  );
}
