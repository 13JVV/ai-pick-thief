"use client";
// 손맛(주스) 효과 레이어. React 렌더와 분리해 화면 맨 위 레이어에 DOM 으로 그리고, 끝나면 지운다.
// 세기는 희귀도에 비례한다(Kao 2020: 효과가 없거나 과하면 둘 다 경험이 나빠짐). 동작 줄이기 설정이면 대부분 생략한다.
import type { Rarity } from "@/lib/economy/constants";

export const LEVEL: Record<Rarity, number> = { common: 0, rare: 1, epic: 2, legendary: 3, mythic: 4 };

/** 희귀도별 세기 표 */
export const INTENSITY = [
  { coins: 4, particles: 6, flash: null, haptic: 8 },
  { coins: 6, particles: 10, flash: null, haptic: 12 },
  { coins: 8, particles: 16, flash: "#c084fc", haptic: 18 },
  { coins: 12, particles: 26, flash: "#fcd34d", haptic: [20, 40, 30] },
  { coins: 16, particles: 40, flash: "rainbow", haptic: [30, 40, 30, 40, 80] },
] as const;

const PARTICLE_COLORS = ["#fcd34d", "#f472b6", "#60a5fa", "#4ade80", "#fb923c", "#ffffff"];

export function reducedMotion(): boolean {
  return typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * 효과 레이어는 둘이다. 창(z 50~80)을 기준으로 나눈다.
 * - back: 떠오르는 숫자·날아가는 코인. 창이 열리면 그 뒤로 가려져 글을 가리지 않는다
 * - front: 폭죽·테두리 빛. 등급 공개·순위 발표(z 80) 위에서 터져야 보인다
 */
function layer(at: "back" | "front"): HTMLElement {
  const id = `fx-${at}`;
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement("div");
    el.id = id;
    el.setAttribute("aria-hidden", "true");
    Object.assign(el.style, { position: "fixed", inset: "0", pointerEvents: "none", zIndex: at === "back" ? "45" : "90", overflow: "hidden" });
    document.body.appendChild(el);
  }
  return el;
}

export interface Pt {
  x: number;
  y: number;
}

export function centerOf(el: Element | null | undefined): Pt | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (!r.width && !r.height) return null;
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function spawn(html: string, x: number, y: number, extra: Partial<CSSStyleDeclaration> = {}, at: "back" | "front" = "back"): HTMLElement {
  const el = document.createElement("div");
  el.innerHTML = html;
  Object.assign(el.style, { position: "absolute", left: `${x}px`, top: `${y}px`, transform: "translate(-50%, -50%)", willChange: "transform, opacity", ...extra });
  layer(at).appendChild(el);
  return el;
}

function done(a: Animation, el: HTMLElement): Promise<void> {
  return a.finished.then(
    () => el.remove(),
    () => el.remove(),
  );
}

/** "+120" 같은 글자가 떠올랐다 사라짐 */
export function floatText(p: Pt, text: string, opts: { color?: string; size?: number; rise?: number; delay?: number } = {}) {
  const el = spawn("", p.x, p.y, {
    font: `900 ${opts.size ?? 14}px system-ui, sans-serif`,
    color: opts.color ?? "var(--fx)",
    textShadow: "var(--fx-shadow)",
    whiteSpace: "nowrap",
  });
  el.textContent = text;
  const rise = opts.rise ?? 34;
  const a = el.animate(
    [
      { transform: "translate(-50%, -50%) scale(0.6)", opacity: 0 },
      { transform: "translate(-50%, -80%) scale(1.15)", opacity: 1, offset: 0.2 },
      { transform: `translate(-50%, calc(-50% - ${rise}px)) scale(1)`, opacity: 0 },
    ],
    { duration: reducedMotion() ? 600 : 950, delay: opts.delay ?? 0, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" },
  );
  return done(a, el);
}

/** 사방으로 튀는 색종이·별 */
export function burst(p: Pt, count: number, opts: { colors?: readonly string[]; spread?: number; stars?: boolean } = {}) {
  if (reducedMotion()) return;
  const colors = opts.colors ?? PARTICLE_COLORS;
  const spread = opts.spread ?? 70;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    const dist = spread * (0.45 + Math.random() * 0.75);
    const dx = Math.cos(ang) * dist;
    const dy = Math.sin(ang) * dist - 18;
    const size = 5 + Math.random() * 6;
    const color = colors[i % colors.length];
    const star = opts.stars && i % 3 === 0;
    const el = spawn("", p.x, p.y, {
      width: `${star ? size * 1.9 : size}px`,
      height: `${star ? size * 1.9 : size * (i % 2 ? 1 : 0.55)}px`,
      background: color,
      // 네 갈래 별
      clipPath: star ? "polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%)" : "none",
      borderRadius: !star && i % 4 === 0 ? "50%" : "2px",
    }, "front");
    const rot = (Math.random() - 0.5) * 540;
    const a = el.animate(
      [
        { transform: "translate(-50%, -50%) scale(0.4) rotate(0deg)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotate(${rot / 2}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(calc(-50% + ${dx * 1.1}px), calc(-50% + ${dy + 34}px)) scale(0.8) rotate(${rot}deg)`, opacity: 0 },
      ],
      { duration: 650 + Math.random() * 350, easing: "cubic-bezier(.15,.7,.35,1)" },
    );
    void done(a, el);
  }
}

const COIN_HTML =
  '<div style="width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff7c2 0 18%,#fcd34d 30%,#e8a10c 100%);border:2px solid #33231f;box-shadow:inset -2px -2px 0 rgba(0,0,0,.15)"></div>';

/** 코인이 포물선을 그리며 날아감(사거나 받을 때). 마지막 코인이 닿으면 끝난다 */
export function flyCoins(from: Pt, to: Pt, n: number, opts: { duration?: number; stagger?: number; onLand?: () => void } = {}): Promise<void> {
  if (reducedMotion()) {
    opts.onLand?.();
    return Promise.resolve();
  }
  const duration = opts.duration ?? 560;
  const stagger = opts.stagger ?? 45;
  const jobs: Promise<void>[] = [];
  for (let i = 0; i < n; i++) {
    const jx = (Math.random() - 0.5) * 26;
    const jy = (Math.random() - 0.5) * 18;
    const el = spawn(COIN_HTML, from.x + jx, from.y + jy);
    const dx = to.x - from.x - jx;
    const dy = to.y - from.y - jy;
    const lift = -60 - Math.random() * 40;
    const a = el.animate(
      [
        { transform: "translate(-50%, -50%) scale(0.5)", opacity: 0 },
        { transform: `translate(calc(-50% + ${dx * 0.35}px), calc(-50% + ${dy * 0.35 + lift}px)) scale(1.15)`, opacity: 1, offset: 0.35 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.7)`, opacity: 1 },
      ],
      { duration, delay: i * stagger, easing: "cubic-bezier(.45,0,.55,1)", fill: "backwards" },
    );
    jobs.push(
      done(a, el).then(() => {
        if (i === n - 1) opts.onLand?.();
      }),
    );
  }
  return Promise.all(jobs).then(() => undefined);
}

/** 요소의 복제본을 from 에서 to 로 포물선을 그리며 날린다(산 브랜드가 기지 칸으로 날아감) */
export function flyClone(source: Element, to: Element, duration = 520): Promise<void> {
  const a0 = source.getBoundingClientRect();
  const b0 = to.getBoundingClientRect();
  if (reducedMotion() || !a0.width || !b0.width) return Promise.resolve();
  const clone = source.cloneNode(true) as HTMLElement;
  const holder = document.createElement("div");
  Object.assign(holder.style, { position: "absolute", left: `${a0.left}px`, top: `${a0.top}px`, width: `${a0.width}px`, height: `${a0.height}px`, willChange: "transform" });
  clone.setAttribute("width", String(a0.width));
  clone.setAttribute("height", String(a0.height));
  holder.appendChild(clone);
  layer("back").appendChild(holder);
  const dx = b0.left + b0.width / 2 - (a0.left + a0.width / 2);
  const dy = b0.top + b0.height / 2 - (a0.top + a0.height / 2);
  const k = b0.width / a0.width;
  const lift = Math.min(-80, dy * 0.4 - 60);
  const a = holder.animate(
    [
      { transform: "translate(0,0) scale(1) rotate(0deg)" },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 + lift}px) scale(${Math.max(1.25, k * 1.2)}) rotate(-10deg)`, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(${k}) rotate(0deg)` },
    ],
    { duration, easing: "cubic-bezier(.4,0,.4,1)" },
  );
  return done(a, holder);
}

/** 눌림·착지: 납작해졌다가 튀어 오름 */
export function squash(el: Element | null | undefined, strength = 1) {
  if (!el || reducedMotion()) return;
  const s = 0.22 * strength;
  (el as HTMLElement).animate(
    [
      { transform: "scale(1,1)" },
      { transform: `scale(${1 + s}, ${1 - s})`, offset: 0.25 },
      { transform: `scale(${1 - s * 0.5}, ${1 + s * 0.6})`, offset: 0.55 },
      { transform: "scale(1,1)" },
    ],
    { duration: 320, easing: "ease-out" },
  );
}

/** 안 될 때: 좌우로 흔들기 */
export function shake(el: Element | null | undefined, px = 6) {
  if (!el || reducedMotion()) return;
  (el as HTMLElement).animate(
    [0, -px, px, -px * 0.6, px * 0.6, 0].map((x) => ({ transform: `translateX(${x}px)` })),
    { duration: 320, easing: "ease-out" },
  );
}

/** 화면 가장자리가 한 번 빛남(에픽 이상) */
export function edgeFlash(color: string) {
  if (reducedMotion()) return;
  const glow =
    color === "rainbow"
      ? "inset 0 0 0 4px #f472b6, inset 0 0 40px 12px #ff9d7a, inset 0 0 90px 30px rgba(250,204,21,.55)"
      : `inset 0 0 0 3px ${color}, inset 0 0 70px 18px ${color}`;
  const el = spawn("", 0, 0, { inset: "0", left: "0", top: "0", transform: "none", boxShadow: glow }, "front");
  const a = el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], { duration: color === "rainbow" ? 1100 : 700, easing: "ease-out" });
  void done(a, el);
}

/** 지원 기기에서만 짧게 진동 */
export function haptic(pattern: number | readonly number[]) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(pattern as number | number[]);
  } catch {
    // 진동을 막은 브라우저는 조용히 넘어간다
  }
}

export const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
