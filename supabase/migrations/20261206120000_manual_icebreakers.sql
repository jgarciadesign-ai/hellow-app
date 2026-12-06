begin;
alter table public.icebreaker_cards enable row level security;
grant select, insert, update, delete on public.icebreaker_cards to authenticated;
create policy "Manage own manual icebreakers" on public.icebreaker_cards
  for all to authenticated using (user_id=(select auth.uid()) and is_custom)
  with check (user_id=(select auth.uid()) and is_custom);

alter table public.icebreaker_cards add unique (id,user_id);
alter table public.hellow_featured_icebreakers add column card_id uuid,
  add foreign key (card_id,user_id) references public.icebreaker_cards(id,user_id) on delete cascade;
create function public.hellow_unfeature_hidden_card()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if not new.is_active then
    delete from public.hellow_featured_icebreakers where card_id=new.id and user_id=new.user_id;
  end if;
  return new;
end $$;
revoke all on function public.hellow_unfeature_hidden_card() from public,anon,authenticated;
create trigger hellow_unfeature_hidden_card after update of is_active on public.icebreaker_cards
for each row execute function public.hellow_unfeature_hidden_card();
commit;
