begin;

create function public.prevent_profile_username_change()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.username is distinct from old.username
    and exists (select from public.profile_details where user_id = old.id)
  then
    raise exception 'Your HELLOW username is permanent' using errcode = '22023';
  end if;
  return new;
end;
$$;

revoke all on function public.prevent_profile_username_change() from public, anon, authenticated;

create trigger prevent_profile_username_change
before update of username on public.profiles
for each row execute function public.prevent_profile_username_change();

commit;
