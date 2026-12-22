-- AI 픽 도둑 초기 스키마
-- 모든 테이블은 RLS 를 켜고 정책을 두지 않는다 → 브라우저(anon 키)는 아무것도 읽고 쓸 수 없고,
-- 서버(Next.js Route Handler)만 service_role 키로 접근한다. 경제 행동은 전부 서버가 검증(서버 권위).

create table if not exists players (
  id text primary key,
  nickname text not null unique,
  data jsonb not null,
  version integer not null default 0,
  summary jsonb not null,
  net_worth bigint not null default 0,
  weekly_raid_wins integer not null default 0,
  collection_count integer not null default 0,
  week text not null default '',
  updated_at timestamptz not null default now()
);
create index if not exists players_net_worth_idx on players (net_worth desc);
create index if not exists players_week_idx on players (week, weekly_raid_wins desc);

create table if not exists raids (
  id text primary key,
  attacker text not null references players (id) on delete cascade,
  data jsonb not null,
  started_at timestamptz not null default now()
);
create index if not exists raids_attacker_idx on raids (attacker, started_at desc);

-- GenRank 주별 스냅숏(게임에 쓰는 16개 카테고리 상위 100위만). 게임 화면은 이것만 읽는다.
create table if not exists genrank_snapshot (
  week text primary key,
  data jsonb not null,
  synced_at timestamptz not null default now()
);

create table if not exists app_meta (
  key text primary key,
  value jsonb not null
);

alter table players enable row level security;
alter table raids enable row level security;
alter table genrank_snapshot enable row level security;
alter table app_meta enable row level security;

-- 2026-05-30 이후 만든 Supabase 프로젝트는 새 테이블을 Data API 에 자동으로 열지 않는다.
-- 서버(service_role)에만 필요한 권한을 직접 주고, 브라우저 역할(anon·authenticated)에서는 거둔다.
grant usage on schema public to service_role;
grant select, insert, update, delete on players, raids, genrank_snapshot, app_meta to service_role;
revoke all on players, raids, genrank_snapshot, app_meta from anon, authenticated;

-- 하루 지난 털이 기록은 매일 도는 크론(/api/cron/sync-genrank)이 지운다.
