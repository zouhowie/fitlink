-- FitLink database schema
-- Run this in Supabase SQL Editor: https://app.supabase.com → your project → SQL Editor

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- Users table
create table users (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  emoji text not null default '💪',
  slogan text not null default '',
  gym text not null,
  created_at timestamptz not null default now()
);

-- Workouts table
create table workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  gym text not null,
  date date not null,
  time_window text not null check (time_window in ('morning', 'afternoon', 'evening')),
  exercises jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create index idx_workouts_gym on workouts(gym);
create index idx_workouts_gym_date_window on workouts(gym, date, time_window);
create index idx_workouts_user_id on workouts(user_id);

-- Interest signals table
create table signals (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references users(id),
  to_workout_id uuid not null references workouts(id),
  created_at timestamptz not null default now(),
  unique(from_user_id, to_workout_id)
);

create index idx_signals_to_workout on signals(to_workout_id);
create index idx_signals_from_user on signals(from_user_id);

-- Matches table
create table matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references users(id),
  user_b uuid not null references users(id),
  created_at timestamptz not null default now(),
  unique(user_a, user_b)
);

create index idx_matches_users on matches(user_a, user_b);

-- Enable RLS (Row Level Security) — everyone can read/write for alpha
-- Tighten these policies before public launch
alter table users enable row level security;
alter table workouts enable row level security;
alter table signals enable row level security;
alter table matches enable row level security;

-- Public read/write policies for alpha
create policy "Enable read for all" on users for select using (true);
create policy "Enable insert for all" on users for insert with check (true);

create policy "Enable read for all" on workouts for select using (true);
create policy "Enable insert for all" on workouts for insert with check (true);

create policy "Enable read for all" on signals for select using (true);
create policy "Enable insert for all" on signals for insert with check (true);

create policy "Enable read for all" on matches for select using (true);
create policy "Enable insert for all" on matches for insert with check (true);
