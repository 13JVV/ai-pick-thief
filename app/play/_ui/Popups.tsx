"use client";
import { ECONOMY, RARITY } from "@/lib/economy/constants";
import { CoinIcon } from "@/app/_components/CoinIcon";
import * as fmt from "@/lib/client/format";
import { useGame } from "./store";
import { Modal } from "./Modal";
import { shareLink } from "./share";

/** 주간 시즌 교체 "AI 리포트 데이" */
export function WeeklyEventPopup() {
  const ev = useGame((s) => s.event);
  const dismiss = useGame((s) => s.dismissEvent);
  if (!ev) return null;
  return (
    <Modal onClose={dismiss} label="AI 리포트 데이">
      <p className="text-4xl">📰</p>
      <h2 className="mt-1 text-xl font-black">AI 리포트 데이! {ev.weekLabel}</h2>
      <p className="mt-1 text-[14px]">GenRank 새 주 순위가 나왔어요. 내 브랜드 등급이 실제 순위대로 바뀌었어요.</p>
      {ev.newLeaders.length > 0 && (
        <ul className="mt-3 space-y-1 text-[13px]">
          {ev.newLeaders.slice(0, 5).map((l) => (
            <li key={l.category} className="rounded-lg bg-amber-100 px-2 py-1">
              👑 {l.label} 1위가 {l.previous ? `${l.previous} → ` : ""}
              <b>{l.name}</b>(으)로 바뀌었어요
            </li>
          ))}
        </ul>
      )}
      {(ev.promoted.length > 0 || ev.demoted.length > 0) && (
        <ul className="mt-3 space-y-1 text-[13px]">
          {ev.promoted.map((u, i) => (
            <li key={`p${i}`}>
              ⬆️ {u.name}: {RARITY[u.from].label} → <b>{RARITY[u.to].label}</b>
            </li>
          ))}
          {ev.demoted.map((u, i) => (
            <li key={`d${i}`}>
              ⬇️ {u.name}: {RARITY[u.from].label} → {RARITY[u.to].label}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-[12px] text-ink/60">주간 리더보드가 초기화됐어요. 이번 주 급상승 브랜드가 레드카펫에 먼저 나와요.</p>
      <button onClick={dismiss} className="mt-3 h-12 w-full rounded-xl bg-ink font-black text-white">
        확인
      </button>
    </Modal>
  );
}

/** 자리 비운 사이 리포트(리서치 문서 U9): 오프라인 수입 + 털린 것·막아 낸 것. 알림은 보내지 않고 다시 들어왔을 때만 보여 준다 */
export function OfflinePopup() {
  const r = useGame((s) => s.offlineGain);
  const dismiss = useGame((s) => s.dismissOffline);
  const startRaid = useGame((s) => s.startRaid);
  const setTab = useGame((s) => s.setTab);
  const losses = useGame((s) => s.state?.player.losses);
  if (!r) return null;
  const quiet = !r.stolen.length && !r.defended;
  return (
    <Modal onClose={dismiss} label="자리 비운 사이">
      <p className="text-4xl">{r.stolen.length ? "🕵️" : r.defended ? "🛡️" : "🌙"}</p>
      <h2 className="mt-1 text-xl font-black">자리 비운 사이 ({fmt.duration(r.ms)})</h2>
      <ul className="mt-3 space-y-2 text-left text-[14px]">
        {r.coins > 0 && (
          <li className="flex items-center gap-2 rounded-xl bg-amber-100 px-3 py-2">
            <CoinIcon size={20} />
            <span className="flex-1">
              <b>{fmt.coins(r.coins)}코인</b> 벌었어요
              <span className="block text-[11px] text-ink/60">오프라인 수입은 최대 2시간, 50% 효율</span>
            </span>
          </li>
        )}
        {r.defended > 0 && (
          <li className="rounded-xl bg-emerald-100 px-3 py-2">
            🛡️ 털이 <b>{r.defended}번</b>을 막아 냈어요{r.reward > 0 && <> · 보상 <b>+{fmt.coins(r.reward)}코인</b></>}
          </li>
        )}
        {r.stolen.map((s, i) => (
          <li key={i} className="flex items-center gap-2 rounded-xl bg-rose-100 px-3 py-2">
            <span className="min-w-0 flex-1">
              😱 <b>{s.byNickname}</b>에게 &lsquo;{s.unitName}&rsquo;을(를) 털렸어요
            </span>
            {s.canRevenge && (
              <button
                onClick={() => {
                  dismiss();
                  void startRaid(`player:${s.by}`);
                }}
                className="h-9 shrink-0 rounded-lg bg-rose-500 px-2 text-[13px] font-black text-white"
              >
                복수(무료)
              </button>
            )}
          </li>
        ))}
      </ul>
      {r.stolen.length > 0 && (
        <p className="mt-2 text-[12px] text-ink/60">
          금고 {ECONOMY.vaultSlots}칸에 넣은 브랜드는 털리지 않아요. 한 기지는 하루 {losses?.max ?? 3}번까지만 털려요{losses ? ` (오늘 ${losses.today}번)` : ""}.
        </p>
      )}
      <div className="mt-4 grid gap-2">
        {r.stolen.length > 0 && !r.defended && (
          <button
            onClick={() => {
              dismiss();
              setTab("defense");
            }}
            className="h-12 rounded-xl bg-ink font-black text-white"
          >
            방어물 놓으러 가기
          </button>
        )}
        <button onClick={dismiss} className="h-12 rounded-xl bg-amber-400 font-black">
          {quiet ? "받기" : "확인"}
        </button>
      </div>
    </Modal>
  );
}

/** 60초 튜토리얼: 화면을 막지 않는 안내 띠 */
export function TutorialBar() {
  const state = useGame((s) => s.state);
  const tab = useGame((s) => s.tab);
  const setTab = useGame((s) => s.setTab);
  const act = useGame((s) => s.act);
  if (!state) return null;
  const p = state.player;
  const step = p.tutorialStep;
  let text: string | null = null;
  let action: { label: string; run: () => void } | null = null;
  if (step === 0) text = "👆 컨베이어에 흐르는 브랜드를 하나 눌러 보세요. 첫 일반·레어 브랜드는 무료예요!";
  else if (step === 1 || step === 2) {
    if (tab !== "raid") {
      text = "🪙 기지에 놓은 브랜드가 1초마다 코인을 벌어요. 이제 AI 창고를 털어 볼까요?";
      action = { label: "털이로", run: () => setTab("raid") };
    } else text = "🎓 ChatGPT 창고를 눌러 첫 털이를 해 보세요. 함정이 없고 티켓도 안 써요!";
  } else if (step === 3) {
    text = "🎉 첫 털이 성공! 다른 사람도 내 기지를 털 수 있어요. 방어물을 놓아 지키세요.";
    action = { label: "방어로", run: () => { setTab("defense"); void act({ type: "tutorial", step: 4 }); } };
  } else if (step === 4) {
    text = "📨 친구에게 '내 창고 털어봐' 링크를 보내 보세요. 100만 코인 + 신화 1개면 환생!";
    action = {
      label: "공유",
      run: () => {
        void shareLink(p.nickname, "AI가 추천한 브랜드로 가득한 내 창고, 털 수 있으면 털어 봐!");
        void act({ type: "tutorial", step: 5 });
      },
    };
  }
  if (!text) return null;
  return (
    <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-md items-center gap-2 bg-amber-300 px-3 py-2 text-[14px] font-bold text-ink shadow-lg" data-testid="tutorial">
      <span className="flex-1">{text}</span>
      {action && (
        <button onClick={action.run} className="h-10 shrink-0 rounded-lg bg-ink px-3 text-white">
          {action.label}
        </button>
      )}
      {step >= 4 && (
        <button onClick={() => act({ type: "tutorial", step: 5 })} className="h-10 shrink-0 px-1 text-[12px] underline" aria-label="튜토리얼 닫기">
          닫기
        </button>
      )}
    </div>
  );
}
