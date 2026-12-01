-- ============================================================================
-- HELLOW — PRODUCTION DATABASE SCHEMA (PostgreSQL + PostGIS for Supabase)
-- Includes: Profiles, 11-Tier Progression, Live GPS Radar, NFC/UWB Handshakes,
-- Multi-Person Conversations (+5 pts/min), Impact.com Signal Beacons & Found
-- Rewards (Categorized by Rarity), Mutual Partner Passes, Events & RLS.
-- ============================================================================

-- 1. Enable Spatial & UUID Extensions
create extension if not exists "uuid-ossp";
create extension if not exists "postgis";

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
  points integer not null default 340 check (points >= 0),
  connections_count integer not null default 0 check (connections_count >= 0),
  radar_active boolean not null default true,
  -- Private vCard fields shared only via QR code scan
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
  coords geography(Point, 4326) not null,
  venue_spot text,
  accuracy_meters double precision,
  updated_at timestamptz not null default now()
);

create index idx_user_locations_geo on public.user_locations using gist (coords);

-- 4. CONNECTED SOCIAL PLATFORMS & AI ICEBREAKERS
create table public.connected_platforms (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  platform_id text not null,
  handle text,
  is_connected boolean not null default true,
  synced_at timestamptz not null default now(),
  unique (user_id, platform_id)
);

create table public.icebreaker_cards (
  id uuid primary key default uuid_generate_v4(),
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
  id uuid primary key default uuid_generate_v4(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'waved' check (status in ('waved', 'confirmed', 'completed', 'declined')),
  handshake_method text default 'nfc_uwb_touch',
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);

-- 6. ACTIVE CONVERSATION SESSIONS (1-on-1 & Group +5 pts/min Timer + Party Share)
create table public.conversation_sessions (
  id uuid primary key default uuid_generate_v4(),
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
  id uuid primary key default uuid_generate_v4(),
  promo_id text not null,
  coords geography(Point, 4326) not null,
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
  id uuid primary key default uuid_generate_v4(),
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
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  partner_id text not null references public.reward_partners(id),
  pass_code text not null,
  redeemed_at timestamptz not null default now()
);

-- 9. LOCAL EVENTS & RSVPs
create table public.local_events (
  id uuid primary key default uuid_generate_v4(),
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

-- ============================================================================
-- RPC FUNCTIONS (PostGIS Proximity Radar, 5-Foot Signal Open & +5 pts/min)
-- ============================================================================

-- Find nearby active peers within radius_meters (default 1609m = 1 mile)
create or replace function public.get_nearby_people(
  user_lat double precision,
  user_lng double precision,
  radius_meters double precision default 1609
)
returns table (
  user_id uuid,
  username text,
  display_name text,
  profession text,
  avatar_url text,
  connections_count integer,
  venue_spot text,
  distance_meters double precision,
  distance_feet integer
)
language sql
security definer
as $$
  select
    p.id as user_id,
    p.username,
    p.display_name,
    p.profession,
    p.avatar_url,
    p.connections_count,
    ul.venue_spot,
    st_distance(
      ul.coords,
      st_setsrid(st_makepoint(user_lng, user_lat), 4326)::geography
    ) as distance_meters,
    round(
      st_distance(
        ul.coords,
        st_setsrid(st_makepoint(user_lng, user_lat), 4326)::geography
      ) * 3.28084
    )::integer as distance_feet
  from public.profiles p
  join public.user_locations ul on ul.user_id = p.id
  where p.radar_active = true
    and p.id <> auth.uid()
    and st_dwithin(
      ul.coords,
      st_setsrid(st_makepoint(user_lng, user_lat), 4326)::geography,
      radius_meters
    )
  order by distance_meters asc;
$$;

-- Open an Impact.com Signal Drop ONLY when user GPS is <= 5 feet (1.524m)
-- Uses 1 of 3 daily free opens, or deducts 50 points thereafter
create or replace function public.open_impact_signal_drop(
  p_drop_id uuid,
  p_user_lat double precision,
  p_user_lng double precision
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_user_id uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_drop public.impact_signal_drops%rowtype;
  v_distance_ft integer;
  v_pts_cost integer := 0;
begin
  select * into v_profile from public.profiles where id = v_user_id for update;
  select * into v_drop from public.impact_signal_drops where id = p_drop_id;

  if not found or not v_drop.is_active then
    raise exception 'Signal drop not found or inactive';
  end if;

  -- Reset daily quotas if new calendar day
  if v_profile.last_quota_reset_date < current_date then
    update public.profiles
    set daily_area_scans_left = 1,
        daily_signal_opens_left = 3,
        last_quota_reset_date = current_date
    where id = v_user_id
    returning * into v_profile;
  end if;

  -- Enforce 5-foot GPS proximity gate
  v_distance_ft := round(
    st_distance(
      v_drop.coords,
      st_setsrid(st_makepoint(p_user_lng, p_user_lat), 4326)::geography
    ) * 3.28084
  )::integer;

  if v_distance_ft > 5 then
    return jsonb_build_object(
      'status', 'too_far',
      'distance_ft', v_distance_ft,
      'message', 'Move within 5 feet to open this partner signal.'
    );
  end if;

  -- Check 3 free daily opens vs 50-point cost
  if v_profile.daily_signal_opens_left > 0 then
    update public.profiles
    set daily_signal_opens_left = daily_signal_opens_left - 1
    where id = v_user_id;
  elsif v_profile.points >= 50 then
    v_pts_cost := 50;
    update public.profiles
    set points = points - 50
    where id = v_user_id;
  else
    return jsonb_build_object(
      'status', 'insufficient_points',
      'message', 'Daily 3 free opens used and under 50 points. Connect & chat nearby to earn more!'
    );
  end if;

  -- Consolation refund if promotion expired upon arrival
  if v_drop.expires_at < now() then
    update public.profiles
    set points = points + case when v_pts_cost > 0 then v_pts_cost else 15 end
    where id = v_user_id;

    return jsonb_build_object(
      'status', 'refunded',
      'consolation_pts', case when v_pts_cost > 0 then v_pts_cost else 15 end
    );
  end if;

  -- Save revealed reward into user's Found Rewards wallet
  insert into public.found_impact_rewards (
    user_id, drop_id, promo_id, category, rarity, discount_pct,
    fuzzy_value_band, redemption_type, brand_tier, actual_brand,
    actual_title, actual_subtitle, promo_code, emoji, points_spent
  ) values (
    v_user_id, v_drop.id, v_drop.promo_id, v_drop.category, v_drop.rarity,
    v_drop.discount_pct, v_drop.fuzzy_value_band, v_drop.redemption_type,
    v_drop.brand_tier, v_drop.actual_brand, v_drop.actual_title,
    v_drop.actual_subtitle, v_drop.promo_code, v_drop.emoji, v_pts_cost
  );

  return jsonb_build_object(
    'status', 'opened',
    'brand', v_drop.actual_brand,
    'title', v_drop.actual_title,
    'promo_code', v_drop.promo_code,
    'rarity', v_drop.rarity,
    'points_spent', v_pts_cost
  );
end;
$$;

-- Award +5 points per minute during an active conversation
create or replace function public.award_conversation_minute(p_session_id uuid)
returns integer
language plpgsql
security definer
as $$
declare
  v_new_points integer;
begin
  update public.conversation_sessions
  set shared_seconds = shared_seconds + 60
  where id = p_session_id and status = 'active';

  update public.profiles
  set points = points + 5,
      last_engagement_at = now()
  where id = auth.uid()
  returning points into v_new_points;

  return v_new_points;
end;
$$;

-- ============================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.user_locations enable row level security;
alter table public.connected_platforms enable row level security;
alter table public.icebreaker_cards enable row level security;
alter table public.waves enable row level security;
alter table public.found_impact_rewards enable row level security;
alter table public.redeemed_passes enable row level security;

create policy "Public profiles are viewable by authenticated users"
  on public.profiles for select to authenticated using (true);

create policy "Users can update own profile"
  on public.profiles for update to authenticated using (auth.uid() = id);

create policy "Users manage own location"
  on public.user_locations for all to authenticated using (auth.uid() = user_id);

create policy "Users manage own platforms"
  on public.connected_platforms for all to authenticated using (auth.uid() = user_id);

create policy "Active icebreakers viewable by authenticated users"
  on public.icebreaker_cards for select to authenticated using (is_active = true or auth.uid() = user_id);

create policy "Users manage own icebreakers"
  on public.icebreaker_cards for all to authenticated using (auth.uid() = user_id);

create policy "Users view own found rewards"
  on public.found_impact_rewards for select to authenticated using (auth.uid() = user_id);

create policy "Users view own redeemed passes"
  on public.redeemed_passes for select to authenticated using (auth.uid() = user_id);