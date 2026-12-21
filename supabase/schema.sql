-- 코트부자: Supabase SQL Editor에서 한 번 실행하세요.
-- 사용자(호스트)마다 앱 전체 데이터를 JSON 한 행으로 저장합니다.

create table if not exists public.app_state (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.app_state enable row level security;

drop policy if exists "app_state select own" on public.app_state;
drop policy if exists "app_state insert own" on public.app_state;
drop policy if exists "app_state update own" on public.app_state;
drop policy if exists "app_state delete own" on public.app_state;

create policy "app_state select own" on public.app_state
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "app_state insert own" on public.app_state
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "app_state update own" on public.app_state
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "app_state delete own" on public.app_state
  for delete to authenticated using ((select auth.uid()) = user_id);
