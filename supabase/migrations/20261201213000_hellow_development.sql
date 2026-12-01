-- Fresh HELLOW development schema. Keep deployment atomic.
-- The prototype RPCs are deliberately omitted until server verification exists.
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;

-- 2. PROFILES (Identity, Theme, Streak Guard, Daily Scan/Open Quotas)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  profession text,
  avatar_url text,
  avatar_crop jsonb default '{"zoom": 1.05, "x": 50, "y": 18}'::jsonb,
  app_theme text default 'violet-crimson' check (app_theme in ('violet-crimson', 'forest-mint', 'silver-azure')),
  celebration_style text default 'confetti' check (celebration_style in ('confetti', 'sparkles', 'hearts')),
  points integer not null default 0 check (points >= 0),
  connections_count integer not null default 0 check (connections_count >= 0),
  radar_active boolean not null default false,
  -- Private contact fields are kept off the client API.
  private_phone text,
  private_work_email text,
  private_address text,
  -- Daily quotas & 24h streak protection
  daily_area_scans_left integer not null default 1,
  daily_signal_opens_left integer not null default 3,
  last_quota_reset_date date not null default current_date,
  last_engagement_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. LIVE USER LOCATIONS (PostGIS Geography for 5ft–1mi Radar Matching)
create table public.user_locations (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  coords extensions.geography(Point, 4326) not null,
  venue_spot text,
  accuracy_meters double precision,
  updated_at timestamptz not null default now()
);

create index idx_user_locations_geo on public.user_locations using gist (coords);

-- 4. CONNECTED SOCIAL PLATFORMS & AI ICEBREAKERS
create table public.connected_platforms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  platform_id text not null,
  handle text,
  is_connected boolean not null default true,
  synced_at timestamptz not null default now(),
  unique (user_id, platform_id)
);

create table public.icebreaker_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source text not null default 'Custom Icebreaker',
  title text not null,
  prompt text not null,
  is_custom boolean not null default false,
  is_active boolean not null default true,
  media_payload jsonb,
  created_at timestamptz not null default now()
);

-- 5. WAVES & NFC/UWB PROXIMITY HANDSHAKES
create table public.waves (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'waved' check (status in ('waved', 'confirmed', 'completed', 'declined')),
  handshake_method text default 'nfc_uwb_touch',
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);

-- 6. ACTIVE CONVERSATION SESSIONS (1-on-1 & Group +5 pts/min Timer + Party Share)
create table public.conversation_sessions (
  id uuid primary key default gen_random_uuid(),
  initiator_id uuid not null references public.profiles(id) on delete cascade,
  mode text not null default 'single' check (mode in ('single', 'group')),
  status text not null default 'active' check (status in ('active', 'ended')),
  shared_seconds integer not null default 0,
  active_party_share jsonb,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create table public.conversation_participants (
  session_id uuid not null references public.conversation_sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (session_id, user_id)
);

-- 7. IMPACT.COM PARTNER SIGNAL BEACONS & FOUND REWARDS (5-Foot GPS Open Gate)
create table public.impact_signal_drops (
  id uuid primary key default gen_random_uuid(),
  promo_id text not null,
  coords extensions.geography(Point, 4326) not null,
  -- Coarse signals visible before arriving within 5 feet
  category text not null check (category in ('Food & Drink', 'Retail', 'Travel', 'Services')),
  category_confidence text not null,
  rarity text not null check (rarity in ('Common', 'Rare', 'Epic')),
  discount_pct integer not null,
  fuzzy_value_band text not null,
  redemption_type text not null check (redemption_type in ('Promo Code', 'In-Store Visit', 'Online Purchase')),
  brand_tier text not null check (brand_tier in ('National Chain', 'Local')),
  payoff_label text not null,
  expires_at timestamptz not null,
  -- Exact partner details revealed ONLY when user GPS is within <= 5 feet (1.524m)
  actual_brand text not null,
  actual_title text not null,
  actual_subtitle text not null,
  promo_code text not null,
  emoji text not null default '🎁',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index idx_impact_drops_geo on public.impact_signal_drops using gist (coords);

create table public.found_impact_rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  drop_id uuid references public.impact_signal_drops(id) on delete set null,
  promo_id text not null,
  category text not null,
  rarity text not null check (rarity in ('Common', 'Rare', 'Epic')),
  discount_pct integer,
  fuzzy_value_band text,
  redemption_type text,
  brand_tier text,
  actual_brand text not null,
  actual_title text not null,
  actual_subtitle text,
  promo_code text not null,
  emoji text not null default '🎁',
  points_spent integer not null default 0,
  opened_at timestamptz not null default now()
);

-- 8. UNLOCKABLE POINTS REWARDS & MUTUAL REDEMPTION PASSES
create table public.reward_partners (
  id text primary key,
  partner_name text not null,
  tagline text not null,
  offer_title text not null,
  description text not null,
  points_cost integer not null,
  category text not null,
  badge text,
  is_active boolean not null default true
);

create table public.redeemed_passes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  partner_id text not null references public.reward_partners(id),
  pass_code text not null,
  redeemed_at timestamptz not null default now()
);

-- 9. LOCAL EVENTS & RSVPs
create table public.local_events (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid references public.profiles(id) on delete set null,
  category text not null,
  host_name text not null,
  source text not null default 'HELLOW Event',
  state_code text not null default 'MA',
  title text not null,
  description text,
  when_label text not null,
  where_label text not null,
  cost_label text not null default 'Free',
  image_url text,
  external_url text,
  created_at timestamptz not null default now()
);

create table public.event_rsvps (
  event_id uuid not null references public.local_events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

-- Define table grants explicitly, including on projects with legacy default grants.
revoke all on table
  public.profiles, public.user_locations, public.connected_platforms,
  public.icebreaker_cards, public.waves, public.conversation_sessions,
  public.conversation_participants, public.impact_signal_drops,
  public.found_impact_rewards, public.reward_partners, public.redeemed_passes,
  public.local_events, public.event_rsvps
from public, anon, authenticated;

alter table public.profiles enable row level security;
alter table public.user_locations enable row level security;
alter table public.connected_platforms enable row level security;
alter table public.icebreaker_cards enable row level security;
alter table public.waves enable row level security;
alter table public.conversation_sessions enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.impact_signal_drops enable row level security;
alter table public.found_impact_rewards enable row level security;
alter table public.reward_partners enable row level security;
alter table public.redeemed_passes enable row level security;
alter table public.local_events enable row level security;
alter table public.event_rsvps enable row level security;

grant select (id, username, display_name, profession, avatar_url, avatar_crop,
  app_theme, celebration_style, points, connections_count, radar_active)
  on public.profiles to authenticated;
grant update (display_name, profession, avatar_url, avatar_crop, app_theme, celebration_style)
  on public.profiles to authenticated;

create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- A server-side Auth trigger provisions a profile without trusting signup metadata.
create function public.create_hellow_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, display_name)
  values (new.id, 'member_' || replace(new.id::text, '-', ''), 'HELLOW member')
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.create_hellow_profile() from public, anon, authenticated;
create trigger on_hellow_auth_user_created
  after insert on auth.users
  for each row execute function public.create_hellow_profile();

insert into public.profiles (id, username, display_name)
select id, 'member_' || replace(id::text, '-', ''), 'HELLOW member'
from auth.users
on conflict (id) do nothing;
