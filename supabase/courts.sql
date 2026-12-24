-- 코트부자: 공용 코트장 목록. Supabase SQL Editor에서 한 번 실행하세요. (여러 번 실행해도 안전)
-- 로그인한 사용자는 모두 볼 수 있고, 새 코트장은 누구나 추가할 수 있습니다.
-- 수정·삭제는 추가한 본인만 가능합니다. (아래 기본 목록은 대시보드에서만 수정)

create table if not exists public.courts (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,                -- 정식 이름 (예: 수내 테니스장)
  tag        text not null unique,         -- 앱에 보이는 짧은 이름 (예: 수내)
  address    text not null default '',
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.courts enable row level security;

drop policy if exists "courts select all" on public.courts;
drop policy if exists "courts insert own" on public.courts;
drop policy if exists "courts update own" on public.courts;
drop policy if exists "courts delete own" on public.courts;

create policy "courts select all" on public.courts
  for select to authenticated using (true);
create policy "courts insert own" on public.courts
  for insert to authenticated with check ((select auth.uid()) = created_by);
create policy "courts update own" on public.courts
  for update to authenticated using ((select auth.uid()) = created_by) with check ((select auth.uid()) = created_by);
create policy "courts delete own" on public.courts
  for delete to authenticated using ((select auth.uid()) = created_by);

-- 기본 코트장. 주소가 다르면 고친 뒤 다시 실행하면 덮어씁니다.
insert into public.courts (name, tag, address, created_by) values
  ('양벌돔',             '양벌돔',   '경기 광주시 오포읍 청석로 85',        null),
  ('수내 테니스장',       '수내',     '경기 성남시 분당구 발이봉북로 7',      null),
  ('양지 테니스장',       '성남양지', '경기 성남시 수정구 양지동 986',        null),  -- 확인 필요: 양지공원 내(성남도시개발공사). 예약 사이트엔 양지동 967
  ('야탑 테니스장',       '야탑',     '경기 성남시 분당구 야탑동 555',        null),  -- 확인 필요: 지번만 확인됨
  ('구미 테니스장',       '구미',     '경기 성남시 분당구 미금일로 123',      null),  -- 확인 필요: 구미동에 테니스장이 여러 곳
  ('탄천 종합운동장 테니스장', '탄천', '경기 성남시 분당구 탄천로 215',        null)
on conflict (tag) do update set name = excluded.name, address = excluded.address;
