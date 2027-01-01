-- MACHOKOTO MUSIC — Supabase starter schema
-- Run in Supabase SQL Editor after creating a project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  role text not null default 'listener' check (role in ('listener','artist','admin')),
  created_at timestamptz not null default now()
);
create table if not exists public.artists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  name text not null,
  bio text,
  image_url text,
  created_at timestamptz not null default now()
);
create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid references public.artists(id) on delete cascade,
  title text not null,
  cover_url text,
  release_date date,
  created_at timestamptz not null default now()
);
create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid references public.artists(id) on delete set null,
  album_id uuid references public.albums(id) on delete set null,
  title text not null,
  audio_path text not null,
  cover_url text,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.playlist_tracks (
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  position integer not null default 0,
  added_at timestamptz not null default now(),
  primary key (playlist_id, track_id)
);
create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, track_id)
);

alter table public.profiles enable row level security;
alter table public.artists enable row level security;
alter table public.albums enable row level security;
alter table public.tracks enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_tracks enable row level security;
alter table public.favorites enable row level security;

create policy "Profiles readable by everyone" on public.profiles for select using (true);
create policy "Users create own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create policy "Artists are public" on public.artists for select using (true);
create policy "Artist owners create profiles" on public.artists for insert to authenticated with check (auth.uid() = owner_id);
create policy "Artist owners update profiles" on public.artists for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "Published albums are public" on public.albums for select using (exists (select 1 from public.artists a where a.id = artist_id));
create policy "Published tracks are public" on public.tracks for select using (is_published = true);
create policy "Artist owners manage tracks" on public.tracks for all to authenticated
 using (exists (select 1 from public.artists a where a.id = artist_id and a.owner_id = auth.uid()))
 with check (exists (select 1 from public.artists a where a.id = artist_id and a.owner_id = auth.uid()));

create policy "Public playlists or own playlists readable" on public.playlists for select using (is_public = true or user_id = auth.uid());
create policy "Users create own playlists" on public.playlists for insert to authenticated with check (user_id = auth.uid());
create policy "Users update own playlists" on public.playlists for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users delete own playlists" on public.playlists for delete to authenticated using (user_id = auth.uid());

create policy "Playlist tracks visible with playlist" on public.playlist_tracks for select using (exists (select 1 from public.playlists p where p.id = playlist_id and (p.is_public or p.user_id = auth.uid())));
create policy "Playlist owners manage tracks" on public.playlist_tracks for all to authenticated
 using (exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid()))
 with check (exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid()));

create policy "Users read own favorites" on public.favorites for select to authenticated using (user_id = auth.uid());
create policy "Users add own favorites" on public.favorites for insert to authenticated with check (user_id = auth.uid());
create policy "Users remove own favorites" on public.favorites for delete to authenticated using (user_id = auth.uid());

-- Create a private Storage bucket named music-audio in Supabase Dashboard.
-- Do not make it public unless you intentionally want direct public audio URLs.
-- Storage access policies should be added after deciding whether tracks are public,
-- paid, or restricted to signed-in listeners. Never expose a service_role key in the app.
