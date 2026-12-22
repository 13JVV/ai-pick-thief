// 카테고리별 마스코트 모양(100×100 좌표). 브랜드 로고 대신 "그 카테고리 사물에 얼굴을 붙인" 자체 캐릭터.
// 몸(body)은 브랜드 색으로 칠하고, 같은 경로로 2톤 음영·하이라이트를 잘라 넣고, 마지막에 두꺼운 외곽선을 그린다.

/** 색 지정: main(브랜드 색) · dark · light 는 몸 색에서 계산, 그 밖은 고정 색 */
export type Tone = "main" | "dark" | "light" | "ink" | (string & {});

export interface Part {
  d: string;
  fill?: Tone;
  /** 외곽선을 그릴지(기본 true) */
  outline?: boolean;
  opacity?: number;
  /** 선으로 그릴 때(빨대·안테나): 바깥 외곽선 + 안쪽 색 */
  line?: { color: Tone; width: number };
}

export interface Mascot {
  body: string;
  /** 몸 색을 고정하고 싶을 때(햄버거 빵 등). 없으면 브랜드 색 */
  bodyFill?: Tone;
  behind?: Part[];
  parts?: Part[];
  over?: Part[];
  face: { x: number; y: number; s: number; ink?: string };
  /** 모자·왕관·리본을 올릴 자리 */
  top: { x: number; y: number };
  feet?: boolean;
  /** 하이라이트 위치(몸 왼쪽 위) */
  hi?: [number, number];
}

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const rrect = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;

export const MASCOTS: Record<string, Mascot> = {
  // 🧸 장난감: 곰 인형
  "products-baby-toys": {
    behind: [
      { d: circle(29, 32, 11) },
      { d: circle(71, 32, 11) },
      { d: circle(29, 32, 5.5), fill: "light", outline: false },
      { d: circle(71, 32, 5.5), fill: "light", outline: false },
    ],
    body: "M50 30C72 30 83 44 83 60C83 78 69 88 50 88C31 88 17 78 17 60C17 44 28 30 50 30Z",
    parts: [{ d: "M37 70C37 63 43 61 50 61C57 61 63 63 63 70C63 77 57 80 50 80C43 80 37 77 37 70Z", fill: "light", outline: false }],
    face: { x: 50, y: 55, s: 1 },
    top: { x: 50, y: 31 },
    feet: true,
    hi: [36, 40],
  },
  // 🍔 외식: 햄버거(가운데 소스 층이 브랜드 색)
  "services-restaurant-brands": {
    bodyFill: "#f4a94b",
    body: "M15 57C15 35 31 24 50 24C69 24 85 35 85 57V60C85 63 83 65 80 65V74C84 74 85 77 85 80C85 86 78 88 50 88C22 88 15 86 15 80C15 77 16 74 20 74V65C17 65 15 63 15 60Z",
    parts: [
      { d: "M15 58Q21 66 27 59T39 59T51 59T63 59T75 59T85 58V64H15Z", fill: "main", outline: false },
      { d: "M20 65H80V74H20Z", fill: "#7a3f1d", outline: false },
      { d: "M31 31l3 -1.5l0.5 2.5z M45 27l3 -1l0 2.6z M60 29l3 0l-1 2.4z M70 35l2.6 1l-1.8 1.8z", fill: "#fff3d6", outline: false },
    ],
    face: { x: 50, y: 43, s: 0.92 },
    top: { x: 50, y: 25 },
    feet: true,
    hi: [32, 36],
  },
  // 🍪 스낵·과자: 초코칩 쿠키
  "products-food-snacks": {
    body: circle(50, 58, 32),
    parts: [
      { d: circle(30, 44, 3.6), fill: "#5b3418", outline: false },
      { d: circle(71, 42, 3.2), fill: "#5b3418", outline: false },
      { d: circle(27, 70, 3.4), fill: "#5b3418", outline: false },
      { d: circle(73, 71, 3.8), fill: "#5b3418", outline: false },
      { d: circle(50, 83, 3), fill: "#5b3418", outline: false },
    ],
    face: { x: 50, y: 57, s: 1 },
    top: { x: 50, y: 27 },
    feet: true,
    hi: [38, 38],
  },
  // 🍦 아이스크림: 콘 위 한 덩이(녹아 흐르는 아랫단)
  "products-food-frozen": {
    behind: [
      { d: "M29 58L71 58L53 94Q50 98 47 94Z", fill: "#e9a956" },
      { d: "M37 66L58 86M45 62L64 78M33 74L46 88M63 66L42 86M55 62L36 80", fill: "none", outline: false, line: { color: "#c27a2c", width: 1.6 } },
    ],
    body: "M50 22C70 22 82 36 82 52C82 58 78 62 73 62C69 67 62 66 59 62C54 67 46 67 42 62C38 66 31 67 27 62C22 62 18 58 18 52C18 36 30 22 50 22Z",
    over: [
      { d: "M66 14Q70 6 76 6", fill: "none", outline: false, line: { color: "#3f7d2b", width: 2.2 } },
      { d: circle(66, 20, 5.5), fill: "#ef3b55" },
    ],
    face: { x: 50, y: 44, s: 0.92 },
    top: { x: 44, y: 23 },
    hi: [36, 32],
  },
  // 🥤 탄산·주스: 캔 + 빨대
  "products-food-softdrinks": {
    behind: [{ d: "M58 26L63 7L71 8.5", fill: "none", outline: false, line: { color: "#ffffff", width: 4.5 } }],
    body: rrect(26, 24, 48, 64, 7),
    parts: [
      { d: "M26 31H74V36H26Z", fill: "light", outline: false },
      { d: "M26 70H74V79H26Z", fill: "#ffffff", outline: false, opacity: 0.45 },
    ],
    face: { x: 50, y: 51, s: 0.95 },
    top: { x: 42, y: 25 },
    feet: true,
    hi: [34, 44],
  },
  // 📱 모바일 게임: 휴대폰(화면 위 얼굴)
  "content-gaming-mobile": {
    body: rrect(27, 17, 46, 74, 10),
    parts: [
      { d: rrect(32, 25, 36, 52, 4), fill: "#1d2742", outline: false },
      { d: circle(50, 84, 2.6), fill: "light", outline: false },
      { d: "M38 32H46", fill: "none", outline: false, line: { color: "#6ee7f9", width: 1.6 } },
    ],
    face: { x: 50, y: 52, s: 0.88, ink: "#ffffff" },
    top: { x: 50, y: 18 },
    feet: true,
    hi: [33, 22],
  },
  // 🎮 콘솔 게임: 게임 패드
  "content-gaming-console": {
    body: "M30 36H70C82 36 90 46 90 60C90 74 84 84 76 84C70 84 66 78 62 72H38C34 78 30 84 24 84C16 84 10 74 10 60C10 46 18 36 30 36Z",
    parts: [
      { d: "M21 52h5v-5h5v5h5v5h-5v5h-5v-5h-5Z", fill: "#2a2140", outline: false },
      { d: circle(76, 50, 3.3), fill: "#facc15", outline: false },
      { d: circle(82.5, 56.5, 3.3), fill: "#f43f5e", outline: false },
      { d: circle(76, 63, 3.3), fill: "#22c55e", outline: false },
      { d: circle(69.5, 56.5, 3.3), fill: "#38bdf8", outline: false },
    ],
    face: { x: 50, y: 55, s: 0.82 },
    top: { x: 50, y: 37 },
    feet: true,
    hi: [24, 44],
  },
  // 🎬 한국 영화: 슬레이트(클래퍼보드)
  "content-film-korean": {
    body: rrect(18, 40, 64, 48, 5),
    over: [
      { d: "M17 37L79 23L82 33L20 47Z", fill: "#2a2140" },
      { d: "M27 35L33 33.5L37 42.5L31 44Z M41 31.8L47 30.4L51 39.4L45 40.8Z M55 28.6L61 27.2L65 36.2L59 37.6Z M69 25.4L75 24L79 33L73 34.4Z", fill: "#ffffff", outline: false },
    ],
    parts: [{ d: "M24 78H76", fill: "none", outline: false, line: { color: "light", width: 2 } }],
    face: { x: 50, y: 63, s: 0.95 },
    top: { x: 46, y: 30 },
    feet: true,
    hi: [28, 50],
  },
  // 🎞️ 애니메이션 영화: 은색 필름 릴 + 브랜드 색 필름 띠
  "content-film-animated": {
    bodyFill: "#cfd6e4",
    behind: [
      { d: "M64 70L94 84L90 94L60 80Z", fill: "main" },
      { d: "M70 76.5l3 1.4l-1 2.2l-3 -1.4z M78 80.3l3 1.4l-1 2.2l-3 -1.4z M86 84.1l3 1.4l-1 2.2l-3 -1.4z", fill: "#fff", outline: false },
    ],
    body: circle(48, 56, 32),
    parts: [
      { d: circle(27, 44, 6.2), fill: "#64748b", outline: false },
      { d: circle(69, 44, 6.2), fill: "#64748b", outline: false },
      { d: circle(28, 70, 6.2), fill: "#64748b", outline: false },
      { d: circle(68, 70, 6.2), fill: "#64748b", outline: false },
      { d: circle(48, 81, 5.6), fill: "#64748b", outline: false },
      { d: "M48 24a32 32 0 0 1 0 64a32 32 0 0 1 0 -64Zm0 4a28 28 0 0 0 0 56a28 28 0 0 0 0 -56Z", fill: "main", outline: false, opacity: 0.85 },
    ],
    face: { x: 48, y: 55, s: 0.9 },
    top: { x: 48, y: 25 },
    feet: true,
    hi: [38, 32],
  },
  // 📺 예능: 옛날 TV(안테나·다이얼)
  "content-tv-variety": {
    behind: [
      { d: "M50 32L36 12M50 32L66 13", fill: "none", outline: false, line: { color: "#cbd5e1", width: 2.6 } },
      { d: circle(36, 11, 3.4), fill: "#f43f5e" },
      { d: circle(66, 12, 3.4), fill: "#facc15" },
    ],
    body: rrect(15, 30, 70, 54, 11),
    parts: [
      { d: rrect(21, 37, 47, 40, 7), fill: "#e6f7ff", outline: false },
      { d: circle(76.5, 47, 4), fill: "dark", outline: false },
      { d: circle(76.5, 61, 4), fill: "dark", outline: false },
    ],
    face: { x: 44.5, y: 57, s: 0.84 },
    top: { x: 50, y: 31 },
    feet: true,
    hi: [24, 36],
  },
  // 📱 웹툰: 말풍선
  "software-entertainment-webtoon": {
    body: "M50 22C72 22 86 34 86 52C86 70 72 80 54 80L38 93L41 79C25 76 14 66 14 52C14 34 28 22 50 22Z",
    over: [{ d: "M78 14L82 22M86 22L80 26M72 12L73 20", fill: "none", outline: false, line: { color: "#facc15", width: 2.4 } }],
    face: { x: 50, y: 51, s: 1 },
    top: { x: 50, y: 23 },
    hi: [32, 34],
  },
  // 📡 라이브: 마이크 + ON AIR 불빛
  "software-entertainment-live": {
    behind: [{ d: "M44 60H56V88Q56 92 52 92H48Q44 92 44 88Z", fill: "#4b5563" }],
    body: circle(50, 41, 26),
    parts: [{ d: "M26 49Q50 61 74 49L72 56Q50 68 28 56Z", fill: "dark", outline: false }],
    over: [{ d: circle(73, 19, 5), fill: "#ef4444" }],
    face: { x: 50, y: 38, s: 0.88 },
    top: { x: 50, y: 16 },
    hi: [38, 26],
  },
  // 🎲 보드게임: 주사위
  "products-baby-boardgames": {
    body: rrect(20, 26, 60, 60, 13),
    parts: [
      { d: circle(31, 37, 4.2), fill: "ink", outline: false },
      { d: circle(69, 37, 4.2), fill: "ink", outline: false },
      { d: circle(31, 75, 4.2), fill: "ink", outline: false },
      { d: circle(69, 75, 4.2), fill: "ink", outline: false },
    ],
    face: { x: 50, y: 56, s: 0.9 },
    top: { x: 50, y: 27 },
    feet: true,
    hi: [32, 33],
  },
  // 🪆 인형: 마트료시카
  "products-baby-dolls": {
    body: "M50 18C62 18 70 27 70 39C70 43 69 46 67 49C78 55 84 65 84 74C84 84 72 90 50 90C28 90 16 84 16 74C16 65 22 55 33 49C31 46 30 43 30 39C30 27 38 18 50 18Z",
    parts: [
      { d: "M36 40C36 32 42 28 50 28C58 28 64 32 64 40C64 48 58 52 50 52C42 52 36 48 36 40Z", fill: "#ffe2c6", outline: false },
      { d: circle(50, 72, 7.5), fill: "light", outline: false },
      { d: circle(50, 72, 3), fill: "#facc15", outline: false },
    ],
    face: { x: 50, y: 39, s: 0.72 },
    top: { x: 50, y: 19 },
    hi: [38, 24],
  },
  // 📚 아동 도서: 세워 둔 책
  "content-books-children": {
    body: rrect(22, 22, 56, 66, 5),
    parts: [
      { d: "M22 27Q22 22 27 22H32V88H27Q22 88 22 83Z", fill: "dark", outline: false },
      { d: "M74 25H78V85H74Z", fill: "#fffaf0", outline: false },
      { d: rrect(40, 71, 28, 8, 2), fill: "light", outline: false },
    ],
    face: { x: 54, y: 48, s: 0.92 },
    top: { x: 52, y: 23 },
    feet: true,
    hi: [40, 30],
  },
  // ⛰️ 산·등산로: 눈 덮인 봉우리
  "places-travel-mountains": {
    body: "M50 18C54 18 56 21 58 24L86 78C89 84 86 88 80 88H20C14 88 11 84 14 78L42 24C44 21 46 18 50 18Z",
    parts: [
      { d: "M42 24C44 21 46 18 50 18C54 18 56 21 58 24L64 36L58 33L54 38L50 33L45 38L41 33L36 36Z", fill: "#ffffff", outline: false },
      { d: "M24 84L34 70L40 76L46 70", fill: "none", outline: false, line: { color: "dark", width: 2 } },
    ],
    face: { x: 50, y: 60, s: 0.95 },
    top: { x: 50, y: 19 },
    feet: true,
    hi: [44, 46],
  },
};

/** 카테고리를 모를 때(데모 등) 쓰는 기본 몸 */
export const DEFAULT_MASCOT: Mascot = {
  body: "M50 24C70 24 84 38 84 58C84 78 68 88 50 88C32 88 16 78 16 58C16 38 30 24 50 24Z",
  face: { x: 50, y: 56, s: 1 },
  top: { x: 50, y: 25 },
  feet: true,
  hi: [36, 38],
};

export function mascotFor(category: string | undefined): Mascot {
  if (!category) return DEFAULT_MASCOT;
  const key = Object.keys(MASCOTS).find((k) => category === k || category.startsWith(k + ":"));
  return key ? MASCOTS[key] : DEFAULT_MASCOT;
}

// ── 색 계산 ─────────────────────────────────────────────

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

/** 쉼표 표기: 공유 카드 이미지 변환기(resvg)가 띄어쓰기 표기를 못 읽어 몸이 검게 나왔다 */
function hsl(h: number, s: number, l: number): string {
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  return `hsl(${Math.round(((h % 360) + 360) % 360)}, ${Math.round(clamp(s) * 100)}%, ${Math.round(clamp(l) * 100)}%)`;
}

/** 브랜드 이름으로 정해지는 작은 변화(같은 카테고리 안에서도 서로 달라 보이게) */
export function hashName(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export interface Palette {
  main: string;
  dark: string;
  light: string;
}

export function palette(hex: string, hueShift = 0): Palette {
  const [h, s, l] = hexToHsl(hex.startsWith("#") && hex.length === 7 ? hex : "#8b5cf6");
  const L = Math.min(0.62, Math.max(0.5, l));
  return { main: hsl(h + hueShift, s * 0.95, L), dark: hsl(h + hueShift, s, L - 0.17), light: hsl(h + hueShift, s * 0.9, L + 0.2) };
}

export const OUTLINE = "#33231f";
