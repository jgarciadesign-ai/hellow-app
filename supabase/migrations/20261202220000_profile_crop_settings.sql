begin;

create function public.save_hellow_profile_with_crop(
  p_username text, p_name text, p_title text, p_contact_email text,
  p_contact_phone text, p_business_name text, p_business_website text,
  p_business_address text, p_avatar text, p_avatar_crop jsonb
) returns void
language plpgsql set search_path = '' as $$
begin
  if p_avatar_crop is not null and (
    jsonb_typeof(p_avatar_crop) is distinct from 'object'
    or jsonb_typeof(p_avatar_crop -> 'x') is distinct from 'number'
    or jsonb_typeof(p_avatar_crop -> 'y') is distinct from 'number'
    or jsonb_typeof(p_avatar_crop -> 'zoom') is distinct from 'number'
    or (p_avatar_crop ->> 'x')::numeric not between 0 and 100
    or (p_avatar_crop ->> 'y')::numeric not between 0 and 100
    or (p_avatar_crop ->> 'zoom')::numeric not between 1 and 2.2
  ) then raise exception 'Invalid photo framing' using errcode = '22023'; end if;

  perform public.save_hellow_profile(p_username, p_name, p_title, p_contact_email,
    p_contact_phone, p_business_name, p_business_website, p_business_address, p_avatar);

  if p_avatar_crop is not null then
    update public.profiles
    set avatar_crop = jsonb_build_object(
      'x', p_avatar_crop -> 'x', 'y', p_avatar_crop -> 'y', 'zoom', p_avatar_crop -> 'zoom'
    )
    where id = auth.uid();
  end if;
end;
$$;

revoke all on function public.save_hellow_profile_with_crop(text,text,text,text,text,text,text,text,text,jsonb) from public, anon;
grant execute on function public.save_hellow_profile_with_crop(text,text,text,text,text,text,text,text,text,jsonb) to authenticated;

commit;
