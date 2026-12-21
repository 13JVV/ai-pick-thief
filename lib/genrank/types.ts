// GenRank API v2 응답 타입 (docs/api-samples 의 실제 응답으로 확인한 필드만)

export interface ApiMeta {
  api_version: string;
  language: string;
  scope: string;
  methodology_version: string;
  week_start: string | null;
  generated_at: string;
}

export interface ApiCategory {
  key: string;
  name_ko: string;
  name_en: string;
  level: number;
  parent_key: string | null;
  questions: number;
  brands: number;
  leaders: { id: string; slug: string; name: string; score: number }[];
}

export interface CategoriesResponse {
  meta: ApiMeta;
  total: number;
  categories: ApiCategory[];
}

export interface RankingItem {
  id: string;
  slug: string;
  name: string;
  rank: number;
  score: number;
  previous_rank: number | null;
}

export interface RankingsResponse {
  meta: ApiMeta;
  category: { key: string; name_ko: string; name_en: string };
  week_start: string;
  previous_week: string | null;
  methodology_version: string;
  total: number;
  offset: number;
  rankings: RankingItem[];
}

export interface MatrixSurface {
  model_id: string;
  name: string;
  role: string;
  weight: number;
}

export interface MatrixCell {
  model_id: string;
  trials: number;
  mentions: number;
}

export interface MatrixRow {
  id: string;
  slug: string;
  name: string;
  rank: number;
  cells: MatrixCell[];
  total: { trials: number; mentions: number };
}

export interface MatrixResponse {
  meta: ApiMeta;
  window: { from_week: string; to_week: string };
  surfaces: MatrixSurface[];
  rows: MatrixRow[];
}

export interface CitationDomain {
  domain: string;
  type: string;
  responses: number;
  questions: number;
  models: number;
}

export interface CitationType {
  type: string;
  by_model: { model_id: string; responses: number; questions: number; answers: number }[];
}

export interface CitationsResponse {
  meta: ApiMeta;
  week_start: string;
  types: CitationType[];
  domains: CitationDomain[];
}

export interface HistoryResponse {
  meta: ApiMeta;
  weeks: { week_start: string; methodology_version: string }[];
  entities: { id: string; slug: string; name: string; current_rank: number }[];
  points: { week_start: string; entity_id: string; rank: number; score: number }[];
}

export interface RunItem {
  id: string;
  week_start: string;
  status: string;
  questions_total: number;
  questions_completed: number;
  completed_at: string | null;
}

export interface RunsResponse {
  meta: ApiMeta;
  runs: RunItem[];
}
