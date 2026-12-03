begin;

create function public.remove_hellow_connection(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
declare peer uuid;
begin
  select case when c.requester_id=me then c.recipient_id else c.requester_id end
    into peer from public.hellow_connections c
    where c.id=p_id and c.accepted_at is not null and me in (c.requester_id,c.recipient_id);
  if peer is null then raise exception 'Connection no longer exists' using errcode = '22023'; end if;

  perform public.hellow_conversation(peer,'end');
  delete from public.hellow_live_conversations
    where member_a=least(me,peer) and member_b=greatest(me,peer);
  delete from public.hellow_connections c
    where c.id=p_id and me in (c.requester_id,c.recipient_id);
end;
$$;

revoke all on function public.remove_hellow_connection(uuid) from public, anon;
grant execute on function public.remove_hellow_connection(uuid) to authenticated;

commit;
