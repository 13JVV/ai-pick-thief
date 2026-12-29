"use client";
import { ECONOMY } from "@/lib/economy/constants";
import { CoinIcon } from "@/app/_components/CoinIcon";
import * as fmt from "@/lib/client/format";
import { GameIcon } from "@/app/_components/GameIcon";
import { useGame } from "./store";
import { Modal } from "./Modal";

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
      <GameIcon name={r.stolen.length ? "spy" : r.defended ? "defense" : "moon"} size={64} />
      <h2 className="mt-2 text-xl font-black">자리 비운 사이 ({fmt.duration(r.ms)})</h2>
      <ul className="rows mt-2 text-left text-[14px]">
        {r.coins > 0 && (
          <li className="flex items-center gap-3 py-2.5">
            <CoinIcon size={34} />
            <span className="flex-1">
              <b>{fmt.coins(r.coins)}코인</b> 벌었어요
              <span className="block text-[12px] text-fg/75">오프라인 수입은 최대 2시간, 50% 효율</span>
            </span>
          </li>
        )}
        {r.defended > 0 && (
          <li className="flex items-center gap-3 py-2.5">
            <GameIcon name="defense" size={34} />
            <span>
              털이 <b>{r.defended}번</b>을 막아 냈어요{r.reward > 0 && <>. 보상 <b className="text-good">+{fmt.coins(r.reward)}코인</b></>}
            </span>
          </li>
        )}
        {r.stolen.map((s, i) => (
          <li key={i} className="flex items-center gap-3 py-2.5">
            <GameIcon name="raid" size={34} />
            <span className="min-w-0 flex-1">
              <b>{s.byNickname}</b>에게 &lsquo;{s.unitName}&rsquo;{fmt.josa(s.unitName, ["을", "를"]).slice(s.unitName.length)} 털렸어요
            </span>
            {s.canRevenge && (
              <button
                onClick={() => {
                  dismiss();
                  void startRaid(`player:${s.by}`);
                }}
                className="gbtn gbtn-red shrink-0 px-2.5 text-[13px]"
              >
                복수(무료)
              </button>
            )}
          </li>
        ))}
      </ul>
      {r.stolen.length > 0 && (
        <p className="mt-2 text-[12px] text-fg/75">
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
            className="gbtn gbtn-blue h-13"
          >
            방어물 놓으러 가기
          </button>
        )}
        <button onClick={dismiss} className="gbtn h-13">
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
  if (step === 0) {
    text = "컨베이어에 흐르는 브랜드를 하나 눌러 보세요. 첫 일반, 레어 브랜드는 무료예요!";
    if (tab !== "base") action = { label: "기지로", run: () => setTab("base") };
  } else if (step === 1 || step === 2) {
    if (tab !== "raid") {
      text = "기지에 놓은 브랜드가 1초마다 코인을 벌어요. 이제 AI 창고를 털어 볼까요?";
      action = { label: "털이로", run: () => setTab("raid") };
    } else text = "ChatGPT 창고를 눌러 첫 털이를 해 보세요. 함정이 없고 티켓도 안 써요!";
  } else if (step === 3) {
    text = "첫 털이 성공! 다른 사람도 내 기지를 털 수 있어요. 방어물을 놓아 지키세요.";
    action = { label: "방어로", run: () => { setTab("defense"); void act({ type: "tutorial", step: 4 }); } };
  } else if (step === 4) {
    text = "친구에게 '내 창고 털어봐' 링크를 보내 보세요. 100만 코인 + 신화 1개면 환생!";
    action = {
      label: "공유",
      run: () => {
        useGame.setState({ share: {} });
        void act({ type: "tutorial", step: 5 });
      },
    };
  }
  if (!text) return null;
  return (
    <div className="pointer-events-auto mx-2 mb-4 flex items-end" data-testid="tutorial">
      <GameIcon name="raid" size={58} className="-mr-1 -rotate-3" />
      <div className="speech flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-[14px] font-extrabold leading-snug text-ink">
      <span className="flex-1">{text}</span>
      {action && (
        <button onClick={action.run} className="gbtn shrink-0">
          {action.label}
        </button>
      )}
      {step >= 4 && (
        <button onClick={() => act({ type: "tutorial", step: 5 })} className="h-10 shrink-0 px-1 text-[12px] underline" aria-label="튜토리얼 닫기">
          닫기
        </button>
      )}
      </div>
    </div>
  );
}
