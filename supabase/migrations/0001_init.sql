-- BookTab Supabase Schema (Ready for Phase 2 Multi-User Sync)
-- Profiles: one row per user, created on sign-up
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

-- Saved sites: a user's personal list
-- Either points to a guest site (site_slug) or is a custom link (custom_url)
create table if not exists public.saved_sites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  site_slug text,
  custom_title text,
  custom_url text,
  custom_description text check (char_length(custom_description) <= 280),
  custom_category text,
  custom_price_model text check (
    custom_price_model is null
    or custom_price_model in ('free', 'freemium', 'paid', 'donation', 'open-source')
  ),
  custom_tags text[] default '{}',
  note text check (char_length(note) <= 280),
  created_at timestamptz not null default now(),
  constraint one_source check (
    (site_slug is not null and custom_url is null)
    or (site_slug is null and custom_url is not null)
  ),
  constraint custom_has_title check (
    custom_url is null or char_length(custom_title) between 1 and 120
  ),
  constraint custom_url_https check (
    custom_url is null or custom_url like 'https://%'
  )
);

create unique index if not exists saved_sites_user_slug_uniq
  on public.saved_sites (user_id, site_slug)
  where site_slug is not null;

create index if not exists saved_sites_user_idx
  on public.saved_sites (user_id, created_at desc);

-- Row Level Security: users see and change only their own rows
alter table public.profiles enable row level security;
alter table public.saved_sites enable row level security;

create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "own saved sites" on public.saved_sites
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Create a profile row on sign-up
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
