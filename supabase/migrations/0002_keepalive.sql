-- 無料プランの休止を防ぐため、Vercel Cron が時刻を書き込むテーブル（常に1行だけ）
create table if not exists public.keepalive (
  id smallint primary key default 1 check (id = 1),
  pinged_at timestamptz not null default now()
);

-- ポリシーを作らず、サーバー（service_role）以外からは読み書きできないようにする
alter table public.keepalive enable row level security;
revoke all on public.keepalive from anon, authenticated;
grant select, insert, update on public.keepalive to service_role;
