// 게임에 쓰는 GenRank 카테고리와 AI 서비스(=AI 보스 창고) 설정.
// 카테고리는 2026-12-21 /categories?language=ko 응답에서 기획안 6.4 기준으로 골랐다.
// 제외: 주류·담배·금융·의료·정치·성인·지역 사업자, 사람(가수·배우) 카테고리
//   → 트로트(content-music-trot)는 우선 후보였지만 "사람을 훔친다"는 표현이 부적절해 제외.

export interface CategoryConfig {
  key: string;
  label: string;
  /** 자체 캐릭터 모양(로고 대신). 이모지는 모자처럼 얹는 장식이다. */
  icon: string;
  color: string;
}

export const GAME_CATEGORIES: CategoryConfig[] = [
  { key: "products-baby-toys", label: "장난감", icon: "🧸", color: "#f59e0b" },
  { key: "services-restaurant-brands", label: "외식 프랜차이즈", icon: "🍔", color: "#ef4444" },
  { key: "products-food-snacks", label: "스낵·과자", icon: "🍪", color: "#d97706" },
  { key: "products-food-frozen", label: "아이스크림", icon: "🍦", color: "#ec4899" },
  { key: "products-food-softdrinks", label: "탄산·주스", icon: "🥤", color: "#06b6d4" },
  { key: "content-gaming-mobile", label: "모바일 게임", icon: "🎮", color: "#8b5cf6" },
  { key: "content-gaming-console", label: "콘솔 게임", icon: "🕹️", color: "#6366f1" },
  { key: "content-film-korean", label: "한국 영화", icon: "🎬", color: "#64748b" },
  { key: "content-film-animated", label: "애니메이션 영화", icon: "🎞️", color: "#f97316" },
  { key: "content-tv-variety", label: "예능 프로그램", icon: "📺", color: "#22c55e" },
  { key: "software-entertainment-webtoon", label: "웹툰 플랫폼", icon: "📱", color: "#10b981" },
  { key: "software-entertainment-live", label: "라이브 스트리밍", icon: "📡", color: "#0ea5e9" },
  { key: "products-baby-boardgames", label: "보드게임·퍼즐", icon: "🎲", color: "#a855f7" },
  { key: "products-baby-dolls", label: "인형·피규어", icon: "🪆", color: "#f43f5e" },
  { key: "content-books-children", label: "아동 도서", icon: "📚", color: "#84cc16" },
  { key: "places-travel-mountains", label: "산·등산로", icon: "⛰️", color: "#15803d" },
];

export interface AiConfig {
  id: string;
  label: string;
  /** model_id 가 매주 바뀔 수 있어(예: gpt-6-luna) 앞부분으로 찾는다. */
  match: (modelId: string) => boolean;
  /** 털이 난이도 1(쉬움)~6(어려움). 기획안 6.2 순서. */
  difficulty: number;
  color: string;
}

export const AI_SERVICES: AiConfig[] = [
  { id: "chatgpt", label: "ChatGPT", match: (m) => m.startsWith("openai/"), difficulty: 1, color: "#10a37f" },
  { id: "naver-briefing", label: "네이버 AI 브리핑", match: (m) => m.includes("naver-ai-overview"), difficulty: 2, color: "#03c75a" },
  { id: "gemini", label: "Gemini", match: (m) => m.startsWith("google/gemini"), difficulty: 3, color: "#4285f4" },
  { id: "claude", label: "Claude", match: (m) => m.startsWith("anthropic/"), difficulty: 4, color: "#d97757" },
  { id: "google-overview", label: "구글 AI 개요", match: (m) => m.includes("google-ai-overview"), difficulty: 5, color: "#ea4335" },
  { id: "naver-tab", label: "네이버 AI탭", match: (m) => m.includes("naver-ai-mode"), difficulty: 6, color: "#00b843" },
];

export function aiIdForModel(modelId: string): string | null {
  return AI_SERVICES.find((a) => a.match(modelId))?.id ?? null;
}

export const CITATION_TYPE_LABEL: Record<string, string> = {
  portal: "포털·블로그",
  social: "소셜미디어",
  community: "커뮤니티",
  directory: "디렉터리",
  shopping: "쇼핑몰",
  media: "언론",
  reference: "백과·참고",
  public: "공공기관",
  other: "기타",
};

export const GENRANK_SITE = "https://www.genrank.com";
export const genrankCategoryUrl = (key: string) => `${GENRANK_SITE}/ko-kr/c/${key}`;
export const genrankBrandUrl = (slug: string) => `${GENRANK_SITE}/ko-kr/e/${encodeURIComponent(slug)}`;

export const genrankQuestionUrl = (slug: string) => `${GENRANK_SITE}/ko-kr/q/${encodeURIComponent(slug)}`;

/** 2026-12-20(주 시작일) → "2026-52주" (ISO 주차: 주 시작이 일요일이라 다음 날 기준) */
export function weekLabel(weekStart: string): string {
  const d = new Date(weekStart + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 1); // 월요일 기준 ISO 주차
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-${String(week).padStart(2, "0")}주`;
}
