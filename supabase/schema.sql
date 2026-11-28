-- APEX-VERSE Supabase Schema (Postgres + Realtime + RLS)
-- Run this in your Supabase SQL Editor

create extension if not exists "pgcrypto";

-- 1. Profiles (Real Usernames)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  color text not null default '#10b981',
  created_at timestamptz default now()
);

-- 2. Playlists & Liked Tracks
create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner text not null,
  is_public boolean not null default true,
  tracks jsonb not null default '[]'::jsonb,
  created_at timestamptz default now()
);

create table if not exists public.liked_tracks (
  username text not null,
  yt_id text not null,
  track jsonb not null,
  created_at timestamptz default now(),
  primary key (username, yt_id)
);

-- 3. Real-time Chat & Direct Messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  room text not null,
  sender text not null,
  color text not null default '#10b981',
  text text not null,
  ts bigint not null default (extract(epoch from now()) * 1000)::bigint
);

-- 4. Community Forum
create table if not exists public.forum_threads (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'General',
  title text not null,
  body text not null,
  author text not null,
  upvotes jsonb not null default '[]'::jsonb,
  replies jsonb not null default '[]'::jsonb,
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

-- 5. Racing Leaderboard
create table if not exists public.race_records (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  mode text not null,
  car_id text not null,
  best_lap_ms integer not null,
  total_ms integer not null,
  created_at timestamptz default now()
);

-- 6. Shared Voxel World Edits
create table if not exists public.voxel_edits (
  coord_key text primary key,
  block_type integer not null,
  updated_by text,
  updated_at timestamptz default now()
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.playlists enable row level security;
alter table public.liked_tracks enable row level security;
alter table public.messages enable row level security;
alter table public.forum_threads enable row level security;
alter table public.race_records enable row level security;
alter table public.voxel_edits enable row level security;

-- Public read / authenticated write policies
create policy "Public read profiles" on public.profiles for select using (true);
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);

create policy "Read playlists" on public.playlists for select using (is_public or auth.role() = 'authenticated');
create policy "Auth write playlists" on public.playlists for all using (auth.role() = 'authenticated');

create policy "Auth liked tracks" on public.liked_tracks for all using (auth.role() = 'authenticated');
create policy "Read messages" on public.messages for select using (true);
create policy "Auth insert messages" on public.messages for insert with check (auth.role() = 'authenticated');

create policy "Read forum" on public.forum_threads for select using (true);
create policy "Auth write forum" on public.forum_threads for all using (auth.role() = 'authenticated');

create policy "Read records" on public.race_records for select using (true);
create policy "Auth insert records" on public.race_records for insert with check (auth.role() = 'authenticated');

create policy "Read voxel" on public.voxel_edits for select using (true);
create policy "Auth write voxel" on public.voxel_edits for all using (auth.role() = 'authenticated');

-- Enable Realtime for live chat, forum, and voxel edits
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.forum_threads;
alter publication supabase_realtime add table public.voxel_edits;
