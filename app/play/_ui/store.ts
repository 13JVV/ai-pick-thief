"use client";
// 화면 상태(Zustand). 서버 응답이 진실이고, 화면은 코인 증가만 시간에 맞춰 예측해서 보여 준다.
import { create } from "zustand";
import type { ClientSnapshot } from "@/lib/genrank/client-snapshot";
import type { BrandSnap, Snapshot } from "@/lib/genrank/snapshot";
import type { RaidEndResponse, RaidStartResponse, RaidTargetsResponse, StateResponse, WeeklyEvent } from "@/lib/server/game";
import type { DataStatus } from "@/lib/server/snapshot-service";
import type { Cosmetic, Rarity } from "@/lib/economy/constants";
import { tierMult } from "@/lib/economy/core";
import * as fmt from "@/lib/client/format";
import { sfx } from "@/lib/client/sound";

export type Tab = "base" | "raid" | "defense" | "dex" | "rank" | "menu";

export interface Toast {
  id: number;
  text: string;
  tone: "info" | "good" | "bad";
}

/** 등급 공개 연출에 넘기는 것 */
export interface RevealItem {
  brandKey: string;
  name: string;
  category: string;
  rarity: Rarity;
  cosmetic: Cosmetic;
  /** 이번 주 세트 도장을 새로 찍었는지 */
  stamped: boolean;
}

/** 주간 발표 쇼. replay 는 순위 탭에서 다시 볼 때(내 브랜드 변화 없음) */
export type WeeklyShow = WeeklyEvent & { replay?: boolean };

export interface ApiError {
  error: string;
  code: string;
}

interface GameStore {
  snap: Snapshot | null;
  idx: Map<string, BrandSnap>;
  state: StateResponse | null;
  status: DataStatus | null;
  /** 서버 시각 - 기기 시각 */
  offset: number;
  /** 마지막 상태를 받은 기기 시각 */
  receivedAt: number;
  loading: boolean;
  fatal: ApiError | null;
  offline: boolean;
  slow: boolean;
  pending: number;
  tab: Tab;
  toasts: Toast[];
  cardKey: string | null;
  cardUnitId: string | null;
  event: WeeklyShow | null;
  offlineGain: StateResponse["offline"] | null;
  raid: RaidStartResponse["raid"] | null;
  raidResult: Omit<RaidEndResponse, "state"> | null;
  targets: RaidTargetsResponse | null;
  reveal: RevealItem | null;
  /** 공유 창. headline 은 글 첫 줄에 넣을 말 */
  share: { headline?: string } | null;
  sound: boolean;
  lastFailed: (() => Promise<unknown>) | null;

  init(): Promise<void>;
  refresh(): Promise<void>;
  act(body: Record<string, unknown>, okText?: string | ((r: unknown) => string)): Promise<boolean>;
  setTab(t: Tab): void;
  toast(text: string, tone?: Toast["tone"]): void;
  openCard(key: string | null, unitId?: string | null): void;
  loadTargets(): Promise<void>;
  startRaid(target: string): Promise<boolean>;
  endRaid(pedestal: number | null, outcome: "escaped" | "caught" | "timeout"): Promise<void>;
  closeRaid(): void;
  dismissEvent(): void;
  replayWeekly(): void;
  dismissOffline(): void;
  showReveal(r: RevealItem | null): void;
  toggleSound(): void;
  retry(): Promise<void>;
  now(): number;
}

let toastId = 0;

async function call<T>(url: string, init?: RequestInit, onSlow?: (slow: boolean) => void): Promise<T> {
  const timer = setTimeout(() => onSlow?.(true), 3000);
  try {
    const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) }, cache: "no-store" });
    const body = await res.json().catch(() => ({ error: "응답을 읽을 수 없어요", code: "parse" }));
    if (!res.ok) throw body as ApiError;
    return body as T;
  } catch (e) {
    if ((e as ApiError).code) throw e;
    throw { error: "연결이 끊겼어요. 인터넷을 확인해 주세요", code: "network" } as ApiError;
  } finally {
    clearTimeout(timer);
    onSlow?.(false);
  }
}

export const useGame = create<GameStore>((set, get) => {
  const loadSnap = async () => {
    const snap = (await call<ClientSnapshot>("/api/snapshot", undefined, onSlow)) as unknown as Snapshot;
    const idx = new Map<string, BrandSnap>();
    for (const c of snap.categories) for (const b of c.brands) idx.set(b.key, b);
    set({ snap, idx });
  };
  const applyState = (s: StateResponse) => {
    const prev = get().state;
    set({ state: s, offset: s.now - Date.now(), receivedAt: Date.now(), offline: false });
    if (prev && prev.player.id === s.player.id)
      for (const [key, tier] of Object.entries(s.player.categoryTiers))
        if (tier > (prev.player.categoryTiers[key] ?? 0)) get().toast(`${get().snap?.categories.find((c) => c.key === key)?.label ?? "카테고리"} 수집 단계 달성! 수입 ×${tierMult(tier)}`, "good");
    // 켜 둔 채로 주가 바뀌면 새 스냅숏을 먼저 받고 발표 쇼를 연다(옛 순위로 발표하거나 컨베이어가 서버와 어긋나지 않게)
    const event = s.event;
    const snap = get().snap;
    if (snap && snap.week !== s.week)
      void Promise.all([loadSnap(), call<DataStatus>("/api/status")])
        .then(([, status]) => set({ status, ...(event ? { event } : {}) }))
        .catch(() => {});
    else if (event) set({ event });
    if (s.offline) set({ offlineGain: s.offline });
    // 플레이 중에 누가 털러 왔다 갔으면 바로 알려 준다(자리 비운 사이 리포트가 없을 때만)
    else if (prev) {
      const last = prev.player.log[0]?.at ?? 0;
      for (const l of s.player.log.filter((x) => x.at > last).slice(0, 2)) {
        if (l.kind === "stolen") get().toast(`${l.byNickname}에게 '${l.unitName}'${fmt.josa(l.unitName ?? "", ["을", "를"]).slice((l.unitName ?? "").length)} 털렸어요`, "bad");
        else get().toast(`${l.byNickname}의 털이를 막았어요${l.reward ? ` +${fmt.coins(l.reward)}코인` : ""}`, "good");
      }
    }
  };
  const onSlow = (slow: boolean) => set({ slow });

  return {
    snap: null,
    idx: new Map(),
    state: null,
    status: null,
    offset: 0,
    receivedAt: 0,
    loading: true,
    fatal: null,
    offline: false,
    slow: false,
    pending: 0,
    tab: "base",
    toasts: [],
    cardKey: null,
    cardUnitId: null,
    event: null,
    offlineGain: null,
    raid: null,
    raidResult: null,
    targets: null,
    reveal: null,
    share: null,
    sound: typeof localStorage !== "undefined" ? localStorage.getItem("apt_sound") !== "off" : true,
    lastFailed: null,

    now: () => Date.now() + get().offset,

    async init() {
      set({ loading: true, fatal: null });
      try {
        const [status, state] = await Promise.all([
          call<DataStatus>("/api/status", undefined, onSlow),
          call<StateResponse>("/api/state", undefined, onSlow),
        ]);
        await loadSnap();
        set({ status });
        applyState(state);
        set({ loading: false });
      } catch (e) {
        set({ loading: false, fatal: e as ApiError, lastFailed: () => get().init() });
      }
    },

    async refresh() {
      // 첫 불러오기가 끝나지 않았으면(실패 포함) 부분 갱신 대신 처음부터 다시 불러온다
      if (!get().snap) {
        if (!get().loading) await get().init();
        return;
      }
      try {
        applyState(await call<StateResponse>("/api/state"));
      } catch (e) {
        if ((e as ApiError).code === "network") set({ offline: true });
      }
    },

    async act(body, okText) {
      set({ pending: get().pending + 1 });
      try {
        const r = await call<{ result: unknown; state: StateResponse }>("/api/action", { method: "POST", body: JSON.stringify(body) }, onSlow);
        applyState(r.state);
        if (okText) get().toast(typeof okText === "function" ? okText(r.result) : okText, "good");
        return true;
      } catch (e) {
        const err = e as ApiError;
        if (err.code === "network") set({ offline: true, lastFailed: () => get().act(body, okText) });
        get().toast(err.error ?? "문제가 생겼어요", "bad");
        if (get().sound) sfx.error();
        return false;
      } finally {
        set({ pending: get().pending - 1 });
      }
    },

    setTab(tab) {
      const same = get().tab === tab;
      set({ tab });
      // 새 탭은 맨 위부터 보여 준다. 같은 탭을 다시 누르면 맨 위로 올라간다
      window.scrollTo({ top: 0, behavior: same ? "smooth" : "instant" });
      if (tab === "raid") void get().loadTargets();
    },

    toast(text, tone = "info") {
      const id = ++toastId;
      set({ toasts: [...get().toasts.slice(-2), { id, text, tone }] });
      setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== id) }), 2600);
    },

    openCard(key, unitId = null) {
      set({ cardKey: key, cardUnitId: unitId });
    },

    async loadTargets() {
      try {
        set({ targets: await call<RaidTargetsResponse>("/api/raid/targets", undefined, onSlow) });
      } catch (e) {
        get().toast((e as ApiError).error, "bad");
      }
    },

    async startRaid(target) {
      try {
        const r = await call<RaidStartResponse>("/api/raid/start", { method: "POST", body: JSON.stringify({ target }) }, onSlow);
        applyState(r.state);
        set({ raid: r.raid, raidResult: null });
        return true;
      } catch (e) {
        get().toast((e as ApiError).error, "bad");
        if (get().sound) sfx.error();
        return false;
      }
    },

    async endRaid(pedestal, outcome) {
      const raid = get().raid;
      if (!raid) return;
      try {
        const r = await call<RaidEndResponse>("/api/raid/end", { method: "POST", body: JSON.stringify({ raidId: raid.id, pedestal, outcome }) }, onSlow);
        applyState(r.state);
        const { state: _s, ...rest } = r;
        set({ raidResult: rest });
        if (get().sound) (r.result === "won" ? sfx.win : sfx.lose)();
      } catch (e) {
        set({ raidResult: { result: "lost", message: (e as ApiError).error } });
      }
    },

    closeRaid() {
      set({ raid: null, raidResult: null });
      void get().loadTargets();
    },

    dismissEvent() {
      set({ event: null });
    },
    replayWeekly() {
      const snap = get().snap;
      if (snap) set({ event: { week: snap.week, weekLabel: snap.weekLabel, promoted: [], demoted: [], replay: true } });
    },
    dismissOffline() {
      set({ offlineGain: null });
    },
    showReveal(reveal) {
      set({ reveal });
    },
    toggleSound() {
      const sound = !get().sound;
      localStorage.setItem("apt_sound", sound ? "on" : "off");
      set({ sound });
    },
    async retry() {
      const f = get().lastFailed;
      set({ lastFailed: null, offline: false });
      if (f) await f();
      else await get().refresh();
    },
  };
});
