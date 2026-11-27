-- ============================================================
-- 礎・日本語 (KISO) — Supabase Free Tier Database Schema
-- 請至 Supabase Dashboard -> SQL Editor 貼上執行即可啟用跨裝置雲端同步
-- ============================================================

-- 1. 使用者學習設定與進度總覽
create table if not exists public.kiso_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  target_level text not null default 'N3' check (target_level in ('N5', 'N4', 'N3', 'N2', 'N1')),
  required_lock_streak integer not null default 4 check (required_lock_streak between 2 and 10),
  show_furigana boolean not null default true,
  show_translation boolean not null default true,
  speech_rate real not null default 1.0,
  last_active_item_id text,
  last_active_category text,
  last_active_level text,
  daily_streak integer not null default 0,
  last_study_date text,
  total_reviews integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 2. 單題掌握度與記憶衰減 (SRS + 地基健康度)
create table if not exists public.kiso_item_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  level text not null check (level in ('N5', 'N4', 'N3', 'N2', 'N1')),
  category text not null,
  mastery integer not null default 0 check (mastery between 0 and 100),
  interval_days real not null default 1,
  ease_factor real not null default 2.5,
  reps integer not null default 0,
  consecutive_correct integer not null default 0,
  fail_count integer not null default 0,
  last_reviewed_at timestamptz,
  next_due_at timestamptz,
  last_result text check (last_result in ('correct', 'wrong')),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- 3. 地基鎖定狀態 (Foundation-Lock Adaptive Recovery)
create table if not exists public.kiso_foundation_lock (
  user_id uuid primary key references auth.users(id) on delete cascade,
  is_locked boolean not null default false,
  locked_level text check (locked_level in ('N5', 'N4', 'N3', 'N2', 'N1')),
  locked_category text,
  trigger_item_id text,
  trigger_item_label text,
  current_streak integer not null default 0,
  required_streak integer not null default 4,
  locked_at timestamptz,
  updated_at timestamptz not null default now()
);

-- 4. 自訂卡片（Anki / CSV 匯入單字 + 日常口語收藏句）
create table if not exists public.kiso_custom_cards (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null default 'anki' check (source in ('anki', 'spoken', 'manual')),
  level text not null default 'N4' check (level in ('N5', 'N4', 'N3', 'N2', 'N1')),
  category text not null default 'vocab',
  front_jp text not null,
  reading text,
  meaning_zh text not null,
  example_jp text,
  example_zh text,
  notes text,
  tags jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 啟用 Row Level Security (RLS)，確保每位使用者只能讀寫自己的資料
alter table public.kiso_profiles enable row level security;
alter table public.kiso_item_progress enable row level security;
alter table public.kiso_foundation_lock enable row level security;
alter table public.kiso_custom_cards enable row level security;

-- RLS Policies
create policy "Users manage own profile"
  on public.kiso_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own item progress"
  on public.kiso_item_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own foundation lock"
  on public.kiso_foundation_lock for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own custom cards"
  on public.kiso_custom_cards for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 加速查詢索引
create index if not exists idx_kiso_progress_user_level on public.kiso_item_progress(user_id, level);
create index if not exists idx_kiso_progress_user_due on public.kiso_item_progress(user_id, next_due_at);
create index if not exists idx_kiso_custom_user on public.kiso_custom_cards(user_id, source);
