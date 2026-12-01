-- Apply AFTER original schema, in a fresh test project only.
-- Fail closed until verified server-side reward and conversation flows exist.
begin;
alter table public.conversation_sessions enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.impact_signal_drops enable row level security;
alter table public.reward_partners enable row level security;
alter table public.local_events enable row level security;
alter table public.event_rsvps enable row level security;
-- Prevent direct reads of private contact fields and writes to balances/quotas.
revoke all on public.profiles from public, anon, authenticated;
grant select (id, username, display_name, profession, avatar_url, avatar_crop, app_theme, celebration_style, points, connections_count, radar_active) on public.profiles to authenticated;
grant update (username, display_name, profession, avatar_url, avatar_crop, app_theme, celebration_style, radar_active) on public.profiles to authenticated;
-- Disable unsafe RPCs until authenticated, rate-limited replacements are implemented.
revoke execute on function public.get_nearby_people(double precision,double precision,double precision) from public, anon, authenticated;
revoke execute on function public.open_impact_signal_drop(uuid,double precision,double precision) from public, anon, authenticated;
revoke execute on function public.award_conversation_minute(uuid) from public, anon, authenticated;
-- Explicitly deny direct client access to hidden reward details and session state.
revoke all on public.impact_signal_drops, public.conversation_sessions, public.conversation_participants from public, anon, authenticated;
commit;
