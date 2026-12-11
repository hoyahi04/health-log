-- Supabase 대시보드 → SQL Editor 에 붙여넣고 Run 하세요.
create table if not exists public.health_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.health_data enable row level security;

-- 로그인한 사용자가 API로 이 테이블에 접근할 수 있게 해요 (실제 접근 범위는 아래 규칙으로 본인 행만)
grant select, insert, update, delete on public.health_data to authenticated;

-- 본인 행만 읽고 쓸 수 있어요
create policy "own row select" on public.health_data for select using (auth.uid() = user_id);
create policy "own row insert" on public.health_data for insert with check (auth.uid() = user_id);
create policy "own row update" on public.health_data for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own row delete" on public.health_data for delete using (auth.uid() = user_id);
