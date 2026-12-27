-- Engagement helpers that must stay consistent without granting broad write access.

-- Increment view counter for a published offer (called when an offer detail page renders).
create or replace function public.track_offer_view(p_offer_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.offers
     set view_count = view_count + 1
   where id = p_offer_id
     and status = 'published';
$$;
revoke all on function public.track_offer_view(uuid) from public;
grant execute on function public.track_offer_view(uuid) to anon, authenticated;

-- Toggle a saved offer for the signed-in user and keep offers.save_count in sync.
-- Returns true when the offer is now saved, false when removed.
create or replace function public.toggle_favorite(p_offer_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_deleted boolean := false;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not exists (select 1 from public.offers o where o.id = p_offer_id and o.status = 'published') then
    raise exception 'offer not found' using errcode = 'P0002';
  end if;

  delete from public.favorites f where f.user_id = v_user and f.offer_id = p_offer_id;
  if found then
    v_deleted := true;
    update public.offers o
       set save_count = greatest(o.save_count - 1, 0)
     where o.id = p_offer_id;
    return false;
  end if;

  insert into public.favorites (user_id, offer_id)
  values (v_user, p_offer_id)
  on conflict (user_id, offer_id) do nothing;

  update public.offers o
     set save_count = o.save_count + 1
   where o.id = p_offer_id;

  return true;
end;
$$;
revoke all on function public.toggle_favorite(uuid) from public;
grant execute on function public.toggle_favorite(uuid) to authenticated;

-- One-off admin grant helper for local setup. Not executable by app users.
create or replace function public.grant_role_by_email(p_email text, p_role public.app_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  select id into v_uid from auth.users where email = lower(p_email);
  if v_uid is null then
    raise exception 'No auth user with email %', p_email;
  end if;
  insert into public.user_roles (user_id, role)
  values (v_uid, p_role)
  on conflict (user_id, role) do nothing;
end;
$$;
revoke all on function public.grant_role_by_email(text, public.app_role) from public, anon, authenticated;
grant execute on function public.grant_role_by_email(text, public.app_role) to service_role;
