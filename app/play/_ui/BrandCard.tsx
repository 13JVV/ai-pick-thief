"use client";
// 브랜드 카드: 등급·특성(왜 붙었는지)·AI 6곳 언급 막대·8주 순위·GenRank 원문 링크·고지 문구
import { useState } from "react";
import { AI_SERVICES, genrankBrandUrl, genrankCategoryUrl } from "@/lib/genrank/config";
import { ECONOMY, RARITIES, RARITY, TRAIT } from "@/lib/economy/constants";
import * as fmt from "@/lib/client/format";
import { CoinIcon } from "@/app/_components/CoinIcon";
import { BrandCharacter, RarityBadge } from "@/app/_components/BrandCharacter";
import { DISCLAIMER, GAME_VALUE_NOTE } from "@/app/_components/Source";
import { GameIcon, TraitIcon } from "@/app/_components/GameIcon";
import { useGame } from "./store";
import { useCategory } from "./hooks";
import { Modal } from "./Modal";

export function BrandCard() {
  // 에픽 이상은 실수로 팔지 않게 한 번 더 묻는다. 어느 브랜드를 묻는 중인지 기억해 카드를 바꾸면 풀린다
  const [askSell, setAskSell] = useState<string | null>(null);
  const key = useGame((s) => s.cardKey);
  const unitId = useGame((s) => s.cardUnitId);
  const idx = useGame((s) => s.idx);
  const snap = useGame((s) => s.snap);
  const state = useGame((s) => s.state);
  const openCard = useGame((s) => s.openCard);
  const act = useGame((s) => s.act);
  const cat = useCategory();
  if (!key || !snap || !state) return null;
  const b = idx.get(key);
  const unit = unitId ? state.player.units.find((u) => u.id === unitId) : undefined;
  const c = cat(key);
  const close = () => {
    setAskSell(null);
    openCard(null);
  };
  const name = b?.name ?? unit?.name ?? "?";
  const rarity = b?.rarity ?? unit?.rarity ?? "common";
  const maxMention = Math.max(1, ...Object.values(b?.mentions ?? {}));
  const perAiTrials = b?.trials ? Math.round(b.trials / 6) : null;
  const vaultCount = state.player.units.filter((u) => u.vault).length;

  return (
    <Modal onClose={close} label={`${name} 카드`}>
      <div className="flex items-center gap-3">
        <BrandCharacter category={c?.key} name={name} color={c?.color} rarity={rarity} cosmetic={unit?.cosmetic} size={92} animate />
        <div className="min-w-0">
          <p className="text-[13px] font-bold text-fg/75">{c?.label}</p>
          <h2 className="pr-10 text-[22px] font-black leading-tight">{name}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-1 text-[13px]">
            <RarityBadge rarity={rarity} />
            {b ? (
              <span>
                이번 주 <b>{b.rank}위</b>
                {b.previousRank ? ` (지난주 ${b.previousRank}위)` : " (신규 진입)"}
              </span>
            ) : (
              <span>이번 주 100위 밖</span>
            )}
          </p>
        </div>
      </div>

      {b && b.traits.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {b.traits.map((t) => (
            <li key={t} className="flex items-center gap-2 text-[13px] leading-snug">
              <TraitIcon trait={t} size={28} />
              <span>
                <b className="text-hl">
                  {TRAIT[t].label} ×{TRAIT[t].mult}
                </b>{" "}
                {TRAIT[t].why}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 grid grid-cols-2 divide-x-2 divide-dashed divide-line border-y-2 border-dashed border-line py-2 text-center text-[13px]">
        <div>
          초당 수입
          <br />
          <b className="text-[22px] font-black leading-7 text-good">+{fmt.rate(unit?.income ?? b?.income ?? RARITY[rarity].baseIncome)}</b>
        </div>
        <div>
          {unit ? "팔면" : "가격"}
          <br />
          <b className="inline-flex items-center gap-1 text-[22px] font-black leading-7">
            <CoinIcon size={24} />
            {fmt.coins(unit ? unit.price * ECONOMY.sellRate : (b?.price ?? 0))}</b>
        </div>
      </div>

      {b?.mentions && (
        <section className="mt-3">
          <h3 className="text-[14px] font-black">AI 6곳이 추천한 횟수 {perAiTrials ? `(각 ${perAiTrials}번 질문 중)` : ""}</h3>
          <ul className="mt-1 space-y-1">
            {AI_SERVICES.map((a) => {
              const n = b.mentions?.[a.id] ?? 0;
              return (
                <li key={a.id} className="flex items-center gap-2 text-[12px]">
                  <span className="w-24 shrink-0 truncate">{a.label}</span>
                  <span className="h-3.5 flex-1 overflow-hidden rounded-[4px] border-2 border-[var(--outline)] bg-track">
                    <span className="block h-full" style={{ width: `${(n / maxMention) * 100}%`, background: a.color }} />
                  </span>
                  <b className="w-6 text-right tabular-nums">{n}</b>
                </li>
              );
            })}
          </ul>
          {snap.matrixWindow && (
            <p className="mt-1 text-[12px] text-fg/75">
              {snap.matrixWindow.from} ~ {snap.matrixWindow.to} 4주 합계
            </p>
          )}
        </section>
      )}

      {b && b.history.some((r) => r !== null) && <Sparkline ranks={b.history} weeks={snap.historyWeeks} />}

      {c?.topCitation && (
        <p className="mt-3 flex items-center gap-2 text-[12px] leading-snug">
          <GameIcon name="horn" size={28} />
          <span>
            이 카테고리에서 AI가 가장 많이 인용한 곳은 <b>{c.topCitation.domain}</b> ({c.topCitation.typeLabel}). 소문 부스터 시간에는 이 카테고리 수입이 ×1.2!
          </span>
        </p>
      )}

      {unit && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            onClick={() => act({ type: "vault", unitId: unit.id, on: !unit.vault }, unit.vault ? "금고에서 뺐어요" : "금고에 넣었어요. 이제 털리지 않아요")}
            disabled={!unit.vault && vaultCount >= ECONOMY.vaultSlots}
            className="gbtn gbtn-blue text-[14px]"
          >
            <GameIcon name={unit.vault ? "unlock" : "lock"} size={26} />
            {unit.vault ? "금고에서 빼기" : `금고 넣기 (${vaultCount}/${ECONOMY.vaultSlots})`}
          </button>
          <button
            onClick={async () => {
              if (RARITIES.indexOf(rarity) >= RARITIES.indexOf("epic") && askSell !== unit.id) return setAskSell(unit.id);
              setAskSell(null);
              if (await act({ type: "sell", unitId: unit.id }, (r) => `${fmt.coins((r as { coins: number }).coins)}코인에 팔았어요`)) close();
            }}
            className="gbtn gbtn-red text-[14px]"
          >
            {askSell === unit.id ? "정말 팔까요?" : "팔기 (50%)"}
          </button>
        </div>
      )}
      {unit?.via === "raid" && unit.from && <p className="mt-2 flex items-center gap-1.5 text-[12px] font-bold">
          <GameIcon name="raid" size={22} />
          {unit.from}에서 훔쳐 왔어요
        </p>}

      <div className="mt-3 flex gap-2 text-[12px]">
        {b && (
          <a className="gbtn flex-1 px-1" href={genrankBrandUrl(b.slug)} target="_blank" rel="noopener">
            GenRank에서 원문 보기
          </a>
        )}
        {c && (
          <a className="gbtn gbtn-plain flex-1 px-1" href={genrankCategoryUrl(c.key)} target="_blank" rel="noopener">
            {c.label} 전체 순위
          </a>
        )}
      </div>
      <p className="mt-2 text-[12px] leading-snug text-fg/75">
        {snap.weekLabel}, 출처: GenRank.com. {DISCLAIMER} {GAME_VALUE_NOTE}
      </p>
    </Modal>
  );
}

function Sparkline({ ranks, weeks }: { ranks: (number | null)[]; weeks: string[] }) {
  const w = 280;
  const h = 64;
  const vals = ranks.filter((r): r is number => r !== null);
  const max = Math.max(...vals, 10);
  const pts = ranks.map((r, i) => (r === null ? null : { x: 10 + (i * (w - 20)) / Math.max(1, ranks.length - 1), y: 8 + ((r - 1) / Math.max(1, max - 1)) * (h - 22) }));
  const path = pts.reduce((d, p, i) => (p ? d + `${d && pts[i - 1] ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}` : d), "");
  return (
    <section className="mt-3">
      <h3 className="text-[14px] font-black">최근 {ranks.length}주 순위 (위로 갈수록 높음)</h3>
      <svg viewBox={`0 0 ${w} ${h}`} className="mt-1 w-full" role="img" aria-label={`최근 순위 ${ranks.map((r) => r ?? "-").join(", ")}`}>
        <path d={path} fill="none" stroke="var(--color-accent-deep)" strokeWidth="2.5" strokeLinejoin="round" />
        {pts.map((p, i) =>
          p ? (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r={i === pts.length - 1 ? 4.5 : 3} fill={i === pts.length - 1 ? "#ef4444" : "var(--color-accent-deep)"} />
              <text x={p.x} y={p.y - 6} fontSize="9" textAnchor="middle" fill="var(--color-fg)">
                {ranks[i]}
              </text>
            </g>
          ) : null,
        )}
        <text x="10" y={h - 2} fontSize="9" fill="#888">
          {weeks[0]?.slice(5)}
        </text>
        <text x={w - 10} y={h - 2} fontSize="9" fill="#888" textAnchor="end">
          {weeks.at(-1)?.slice(5)}
        </text>
      </svg>
    </section>
  );
}
