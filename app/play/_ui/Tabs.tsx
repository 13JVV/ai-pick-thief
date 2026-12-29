"use client";
// 도감 · 순위 · 메뉴(공유·기록·닉네임·설정)
import { useEffect, useState } from "react";
import Link from "next/link";
import { CONVEYOR, COSMETIC, ECONOMY, RARITIES, RARITY, RUSH, WEEK_SET } from "@/lib/economy/constants";
import { rarityOdds, tierMult } from "@/lib/economy/core";
import * as fmt from "@/lib/client/format";
import { BrandCharacter, RarityBadge } from "@/app/_components/BrandCharacter";
import { DISCLAIMER, SourceLine } from "@/app/_components/Source";
import { ThemePicker } from "@/app/_components/ThemePicker";
import { CategoryIcon, GameIcon } from "@/app/_components/GameIcon";
import { TabHead } from "@/app/_components/TabHead";
import { useGame } from "./store";
import { useNow } from "./hooks";
import { AiBadge, RivalFace } from "@/app/_components/RivalFace";

export function DexTab() {
  const snap = useGame((s) => s.snap)!;
  const state = useGame((s) => s.state)!;
  const openCard = useGame((s) => s.openCard);
  const [open, setOpen] = useState<string | null>(null);
  const owned = new Set(state.player.collection);
  const total = snap.categories.reduce((n, c) => n + c.brands.length, 0);

  return (
    <section className="px-3 pt-3 text-fg">
      <TabHead icon="dex" title="도감" side={<span className="text-[15px] font-black tabular-nums">{state.player.collection.length} / {total}</span>} />
      <WeekSetAlbum />
      <h2 className="mt-8 text-[18px] font-black">카테고리 도감</h2>
      <p className="mt-0.5 text-[13px] text-fg/75">
        카테고리 상위 {ECONOMY.collectionTopN}개 중 {ECONOMY.collectionTiers.map((t) => `${t.need}개 ×${t.mult}`).join(", ")}로 그 카테고리 수입이 영구히 올라요.
      </p>
      <ul className="sheet rows mt-3">
        {snap.categories.map((c) => {
          const top = c.brands.filter((b) => b.rank <= ECONOMY.collectionTopN);
          const got = top.filter((b) => owned.has(b.key)).length;
          const tier = state.player.categoryTiers[c.key] ?? 0;
          const next = ECONOMY.collectionTiers[tier];
          return (
            <li key={c.key} className="relative">
              <span className="absolute -left-[9px] top-3 h-9 w-[9px] rounded-l-[4px] border-[2.5px] border-r-0 border-[var(--outline)]" style={{ background: c.color }} aria-hidden />
              <button className="flex w-full items-center gap-2.5 px-2.5 py-2 text-left" onClick={() => setOpen(open === c.key ? null : c.key)} aria-expanded={open === c.key}>
                <CategoryIcon category={c.key} color={c.color} size={44} />
                <span className="min-w-0 flex-1">
                  <b className="font-black">{c.label}</b> {tier > 0 && <span className="stamp-tag px-1 text-[12px] font-black">×{tierMult(tier)}</span>}
                  <span className="gauge relative mt-1 block h-3">
                    <span style={{ width: `${(got / Math.max(1, top.length)) * 100}%` }} />
                    {ECONOMY.collectionTiers.slice(0, -1).map((t) => (
                      <span key={t.need} className="absolute inset-y-0 !h-auto w-0.5 !bg-[var(--outline)] !bg-none" style={{ left: `${(t.need / ECONOMY.collectionTopN) * 100}%` }} />
                    ))}
                  </span>
                  <span className="mt-0.5 block text-[12px] text-fg/75">{next ? `${Math.max(1, next.need - got)}개 더 모으면 수입 ×${next.mult}` : "완성! 가장 높은 배수예요"}</span>
                </span>
                <span className="text-[15px] font-black tabular-nums">
                  {got}/{top.length}
                </span>
              </button>
              {open === c.key && (
                <div className="px-2.5 pb-2.5">
                  {c.topCitation && <p className="mb-2 text-[12px] text-fg/75">AI가 가장 많이 인용한 곳: {c.topCitation.domain}</p>}
                  <div className="grid grid-cols-5 gap-1.5">
                    {top.map((b, i) => {
                      const has = owned.has(b.key);
                      return (
                        <button key={b.key} onClick={() => openCard(b.key)} className={`flex flex-col items-center p-1 text-center ${has ? "album-got" : "album-slot text-fg/75"}`}>
                          <span className={has ? "" : "opacity-30 grayscale"}>
                            <BrandCharacter category={c.key} name={b.name} color={c.color} rarity={b.rarity} size={36} seed={i} />
                          </span>
                          <span className="text-[12px] font-bold">{b.rank}위</span>
                          <span className="line-clamp-1 w-full text-[12px] leading-3">{b.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** 이번 주 세트 앨범 12칸(리서치 문서 U8): 못 모은 칸은 실루엣, 환영 선물은 선물 상자 표시 */
function WeekSetAlbum() {
  const snap = useGame((s) => s.snap)!;
  const idx = useGame((s) => s.idx);
  const set = useGame((s) => s.state!.player.weekSet);
  const openCard = useGame((s) => s.openCard);
  const got = new Set(set.got);
  const n = set.keys.filter((k) => got.has(k)).length;
  return (
    <div className={`album mr-1 mt-4 ${set.done ? "album-done" : ""}`} data-testid="week-set">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[19px] font-black">이번 주 세트</h2>
        <span className="text-[19px] font-black tabular-nums">
          {n}/{set.keys.length}
        </span>
      </div>
      <p className={`text-[12px] ${set.done ? "font-bold" : "text-fg/75"}`}>
        {set.done ? `완성! 이번 주 동안 모든 수입 ×${set.mult}` : `${snap.weekLabel} AI 추천 브랜드 12개를 모으면 이번 주 동안 수입 ×${set.mult}. 컨베이어의 세트 표시를 찾아보세요.`}
      </p>
      <div className={`gauge mt-2 h-4 ${set.done ? "gauge-gold" : ""}`}>
        <span style={{ width: `${(n / set.keys.length) * 100}%` }} />
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {set.keys.map((k, i) => {
          const b = idx.get(k);
          if (!b) return <div key={k} />;
          const has = got.has(k);
          const gift = set.gift.includes(k);
          return (
            <button
              key={k}
              onClick={() => openCard(k)}
              className={`relative flex flex-col items-center px-0.5 pb-1.5 pt-1 text-center ${has ? "album-got" : "album-slot text-fg/75"}`}
              aria-label={`${b.name} ${has ? "모음" : "아직"}`}
            >
              {gift && has && <GameIcon name="gift" size={22} className="absolute -right-1.5 -top-1.5 rotate-12" title="환영 선물" />}
              <span style={has ? undefined : { filter: "var(--silhouette)", opacity: 0.4 }}>
                <BrandCharacter category={b.category} name={b.name} rarity={b.rarity} size={44} seed={i} />
              </span>
              <span className="mt-0.5 line-clamp-2 h-[24px] w-full text-[12px] font-bold leading-3">{b.name}</span>
              <span className="mt-0.5 text-[12px] font-black leading-3" style={{ color: has ? RARITY[b.rarity].color : undefined }}>
                {RARITY[b.rarity].label}
              </span>
            </button>
          );
        })}
      </div>
      <p className={`mt-2 text-[12px] ${set.done ? "" : "text-fg/75"}`}>놓쳐도 괜찮아요. GenRank 순위가 바뀌는 다음 주에 새 세트가 나와요.</p>
    </div>
  );
}

interface Row {
  id: string;
  nickname: string;
  value: number;
  ai?: { color: string; difficulty: number };
}

interface Board {
  weekLabel: string;
  netWorth: Row[];
  raids: Row[];
  collection: Row[];
  totalBrands: number;
}

export function RankTab() {
  const p = useGame((s) => s.state!.player);
  const me = p.id;
  const [board, setBoard] = useState<Board | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [kind, setKind] = useState<"netWorth" | "raids" | "collection">("netWorth");
  useEffect(() => {
    fetch("/api/leaderboard")
      .then(async (r) => {
        const b = await r.json();
        if (!r.ok) throw new Error(b.error);
        setBoard(b);
      })
      .catch((e) => setErr(e.message || "순위를 불러오지 못했어요"));
  }, []);
  const rows = board?.[kind] ?? [];
  const unit = kind === "netWorth" ? "코인" : kind === "raids" ? "회" : "개";
  const show = (v: number) => `${kind === "netWorth" ? fmt.coins(v) : v}${unit}`;
  const mine = kind === "netWorth" ? p.netWorth : kind === "raids" ? p.weeklyRaidWins : p.collection.length;
  // 바로 위 상대까지 얼마나 남았는지(순위표는 높은 순서라 뒤에서부터 찾는다)
  const target = [...rows].reverse().find((r) => r.id !== me && r.value > mine);
  return (
    <section className="px-3 pt-3 text-fg">
      <TabHead icon="rank" title="순위" side={board?.weekLabel} />
      <p className="mt-2 text-[12px] text-fg/75">매주 GenRank 순위가 바뀌는 날 새로 시작해요. 도감은 계속 쌓여요.</p>
      <button onClick={() => useGame.getState().replayWeekly()} className="gbtn gbtn-blue mt-3 w-full pl-12" data-testid="weekly-replay">
        <GameIcon name="tv" size={46} className="absolute -top-2.5 left-2.5 -rotate-6" />
        이번 주 AI 순위 발표 보기
      </button>
      <div className="tabs mt-4 grid-cols-3">
        {(
          [
            ["netWorth", "순자산"],
            ["raids", "털이 성공"],
            ["collection", "도감"],
          ] as const
        ).map(([k, l]) => (
          <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k}>
            {l}
          </button>
        ))}
      </div>
      {err && <p className="mt-3 text-bad">{err}</p>}
      {!board && !err && <div className="skeleton mt-3 h-40 rounded-2xl" />}
      {board && rows.length === 0 && <p className="mt-4 text-center text-fg/75">아직 기록이 없어요. 첫 1등이 되어 보세요!</p>}
      {target && (
        <p className="mt-3 flex items-center gap-1.5 text-[14px] font-extrabold" data-testid="next-rival">
          <GameIcon name="target" size={26} />
          다음 상대 {target.nickname}까지 {show(Math.ceil(target.value - mine))}
        </p>
      )}
      {rows.length > 0 && (
        <ol className="mt-4 grid grid-cols-3 items-end px-1" aria-label="1위부터 3위">
          {rows.slice(0, 3).map((r, i) => (
            <li key={r.id} className={`flex min-w-0 flex-col items-center ${["order-2", "order-1", "order-3"][i]}`}>
              <Entry r={r} big />
              <span className={`podium podium-${i + 1} ${r.id === me ? "podium-me" : ""}`}>
                <GameIcon name={(["first", "second", "third"] as const)[i]} size={i ? 34 : 42} />
                <b className="tabular-nums">{show(r.value)}</b>
              </span>
            </li>
          ))}
        </ol>
      )}
      {rows.length > 3 && (
        <ol start={4} className="board">
          {rows.slice(3).map((r, i) => (
            <li key={r.id} className={r.id === me ? "board-me" : ""}>
              <b className="w-6 shrink-0 text-center text-[15px] font-black tabular-nums">{i + 4}</b>
              <Entry r={r} />
              <span className="shrink-0 font-bold tabular-nums">{show(r.value)}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-3 text-[12px] text-fg/75">AI 표시는 게임이 정한 목표 점수를 가진 가상 경쟁자예요. 실제 AI 서비스가 플레이하는 것이 아니에요.</p>
    </section>
  );
}

/** 순위표의 한 사람: 누르면 AI 는 털이 화면으로, 플레이어는 그 가게로 간다 */
function Entry({ r, big = false }: { r: Row; big?: boolean }) {
  const setTab = useGame((s) => s.setTab);
  const cls = big ? "flex w-full min-w-0 flex-col items-center gap-0.5 px-0.5 pb-1 text-center" : "flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left";
  const size = big ? 52 : 32;
  const name = <span className={`truncate font-extrabold ${big ? "max-w-full text-[13px]" : ""}`}>{r.nickname}</span>;
  return r.ai ? (
    <button onClick={() => setTab("raid")} className={cls} aria-label={`AI 경쟁자 ${r.nickname}, 창고 털러 가기`}>
      <RivalFace color={r.ai.color} difficulty={r.ai.difficulty} size={size} />
      {name}
      <AiBadge />
    </button>
  ) : (
    <Link href={`/base/${encodeURIComponent(r.nickname)}`} className={cls}>
      <GameIcon name="raid" size={size} />
      {name}
      {big && <span className="h-4" aria-hidden />}
    </Link>
  );
}

export function MenuTab() {
  const state = useGame((s) => s.state)!;
  const snap = useGame((s) => s.snap)!;
  const act = useGame((s) => s.act);
  const startRaid = useGame((s) => s.startRaid);
  const sound = useGame((s) => s.sound);
  const toggleSound = useGame((s) => s.toggleSound);
  const now = useNow(10000);
  const p = state.player;
  const [name, setName] = useState(p.nickname);

  return (
    <section className="px-3 pt-3 text-fg">
      <TabHead icon="menu" title="메뉴" />

      <div className="mt-4 flex items-center gap-4">
        <div className="polaroid shrink-0" aria-hidden>
          <div className="flex h-[84px] w-[92px] items-end justify-center overflow-hidden bg-[#a9d9e6]">
            <GameIcon name="base" size={84} className="translate-y-2" />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[18px] font-black leading-6">이번 주 내 가게 자랑하기</h2>
          <p className="mt-0.5 text-[13px] leading-snug text-fg/75">친구가 링크로 바로 털러 와요. 방어물을 먼저 놓아 두세요!</p>
          <button onClick={() => useGame.setState({ share: {} })} className="gbtn mt-2 w-full">
            카드 보기
          </button>
        </div>
      </div>

      <div className="notebook mt-7">
        <h2 className="flex items-center gap-1.5 text-[17px] font-black">
          <GameIcon name="clue" size={28} />
          사건 기록
        </h2>
        {p.log.length === 0 ? (
          <p className="text-[13px] text-fg/75">아직 누가 털러 오지 않았어요.</p>
        ) : (
          <ul className="text-[13px]">
            {p.log.slice(0, 10).map((l, i) => {
              const canRevenge = p.revengeTargets.some((r) => r.id === l.by);
              return (
                <li key={i} className="flex items-center gap-2">
                  <GameIcon name={l.kind === "stolen" ? "raid" : l.kind === "alarm" ? "alarm" : "defense"} size={22} />
                  <span className="min-w-0 flex-1 truncate">
                    {l.kind === "stolen" ? `${l.byNickname}에게 '${l.unitName}' 털림` : l.kind === "alarm" ? `${l.byNickname}, 경보에 걸려 잡힘` : `${l.byNickname}의 털이를 막음${l.reward ? ` +${fmt.coins(l.reward)}코인` : ""}`}
                  </span>
                  <span className="shrink-0 text-[12px] text-fg/75">{fmt.ago(now - l.at)}</span>
                  {l.kind === "stolen" && canRevenge && (
                    <button onClick={() => startRaid(`player:${l.by}`)} className="gbtn gbtn-red shrink-0 px-2 text-[13px]">
                      복수
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <form
        className="idcard mt-7"
        onSubmit={(e) => {
          e.preventDefault();
          void act({ type: "nickname", name }, "닉네임을 바꿨어요");
        }}
      >
        <div className="flex items-center gap-3">
          <GameIcon name="raid" size={64} />
          <div className="min-w-0 flex-1">
            <label htmlFor="nickname" className="text-[13px] font-extrabold">
              닉네임
            </label>
            <div className="mt-1 flex items-center gap-2">
              <input id="nickname" value={name} onChange={(e) => setName(e.target.value)} maxLength={10} className="field min-w-0 flex-1 text-[17px] font-black" />
              <button className="gbtn gbtn-plain">저장</button>
            </div>
          </div>
        </div>
        <p className="mt-2 text-[12px] text-fg/75">2~10자 한글, 영문, 숫자. 욕설과 브랜드 이름은 쓸 수 없어요.</p>
      </form>

      <h2 className="mt-7 flex items-center gap-1.5 text-[17px] font-black">
        <GameIcon name="gear" size={28} />
        설정
      </h2>
      <div className="rows">
        <button onClick={toggleSound} role="switch" aria-checked={sound} className="flex h-16 w-full items-center gap-3 text-left text-[15px] font-extrabold">
          <GameIcon name={sound ? "soundOn" : "soundOff"} size={34} />
          <span className="flex-1">소리</span>
          <span className="switch mr-1" aria-hidden />
        </button>
        <div className="flex items-center gap-3 py-2">
          <span className="flex-1 text-[15px] font-extrabold">화면 색</span>
          <ThemePicker />
        </div>
        <OddsPanel />
      </div>

      <div className="mt-5 space-y-1 text-[12px] text-fg/75">
        <p>기록은 이 기기에 저장돼요. 브라우저 쿠키를 지우면 새로 시작해요.</p>
        <SourceLine weekLabel={snap.weekLabel} demo={snap.source === "demo"} />
        <p>{DISCLAIMER}</p>
        <Link href="/about" className="inline-flex min-h-11 items-center underline">
          데이터 사용, AI 도구 공개, 출처 안내
        </Link>
      </div>
    </section>
  );
}

/** 컨베이어 확률 공개(리서치 문서 U13). 숫자는 실제 추첨이 쓰는 상수·함수에서 바로 가져온다 */
function OddsPanel() {
  const normal = rarityOdds(false);
  const boost = rarityOdds(true);
  const pct = (x: number) => `${(x * 100).toFixed(x < 0.1 ? 2 : 1)}%`;
  const min = (slots: number) => (slots * CONVEYOR.intervalMs) / 60_000;
  return (
    <details className="py-1" data-testid="odds">
      <summary className="flex min-h-14 cursor-pointer items-center gap-3 text-[15px] font-extrabold">
        <GameIcon name="dice" size={34} />
        컨베이어 확률 보기</summary>
      <table className="mt-2 w-full text-[13px] tabular-nums">
        <thead>
          <tr className="text-[12px] text-fg/75">
            <th className="pb-1 text-left font-semibold">등급</th>
            <th className="pb-1 text-right font-semibold">평소</th>
            <th className="pb-1 text-right font-semibold">신화 {CONVEYOR.mythicBoostMult}배 시간</th>
          </tr>
        </thead>
        <tbody>
          {RARITIES.map((r) => (
            <tr key={r} className="border-t border-line">
              <td className="py-1.5">
                <RarityBadge rarity={r} />
              </td>
              <td className="text-right">{pct(normal[r])}</td>
              <td className="text-right">{pct(boost[r])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="mt-2 list-disc space-y-1 pl-4 text-[12px] leading-relaxed text-fg/75">
        <li>
          신화 {CONVEYOR.mythicBoostMult}배 시간은 {min(CONVEYOR.mythicBoostEverySlots)}분마다 {min(CONVEYOR.mythicBoostLengthSlots)}분 동안이에요.
        </li>
        <li>레드카펫은 {min(CONVEYOR.redCarpetEverySlots)}분마다 1번, 10위 안에서 순위가 오른 브랜드가 나와요.</li>
        <li>
          등급이 정해진 뒤 {WEEK_SET.conveyorShare * 100}%는 이번 주 세트에서, 급상승 러시 중에는 {RUSH.share * 100}%가 급상승 브랜드에서 먼저 나와요. 등급 확률은 그대로예요.
        </li>
        <li>
          {COSMETIC.gold.label} {pct(COSMETIC.gold.chance)}, {COSMETIC.diamond.label} {pct(COSMETIC.diamond.chance)} 확률로 특별한 색이 나와요.
        </li>
        <li>코인은 게임에서만 얻을 수 있고 돈으로 살 수 없어요.</li>
      </ul>
    </details>
  );
}
