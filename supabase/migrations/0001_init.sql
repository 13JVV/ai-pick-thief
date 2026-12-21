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

-- 하루 지난 털이 기록은 지워도 된다(Supabase 대시보드에서 pg_cron 으로 실행 권장)
-- delete from raids where started_at < now() - interval '1 day';
