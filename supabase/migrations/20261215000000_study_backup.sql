-- 공부 기록(자료 팩·진도·타이머) 계정 백업용. 한 계정당 한 행. 앱의 백업 JSON과 같은 모양을 저장한다.
create table if not exists public.study_backups (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.study_backups enable row level security;
revoke all on public.study_backups from public, anon, authenticated;
grant select, insert, update on public.study_backups to authenticated;
create policy "Own study backup" on public.study_backups for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
