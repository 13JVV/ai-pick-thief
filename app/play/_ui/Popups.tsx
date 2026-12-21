"use client";
import { RARITY } from "@/lib/economy/constants";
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

export function OfflinePopup() {
  const gain = useGame((s) => s.offlineGain);
  const dismiss = useGame((s) => s.dismissOffline);
  if (!gain) return null;
  return (
    <Modal onClose={dismiss} label="오프라인 수입">
      <p className="text-4xl">🌙</p>
      <h2 className="mt-1 text-xl font-black">자리 비운 동안 🪙{fmt.coins(gain.coins)} 벌었어요</h2>
      <p className="mt-1 text-[13px] text-ink/70">{fmt.duration(gain.ms)} 동안 자리를 비웠어요. 오프라인 수입은 최대 2시간, 50% 효율이에요.</p>
      <button onClick={dismiss} className="mt-4 h-12 w-full rounded-xl bg-amber-400 font-black">
        받기
      </button>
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
