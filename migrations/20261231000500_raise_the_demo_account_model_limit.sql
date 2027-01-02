-- Every visitor to the public demo signs in to one account, so ten model calls
-- in 24 hours were shared by all of them and the eleventh visitor's deputy was
-- refused. The demo account now gets 100; every other account keeps ten.
--
-- The account is matched by the email seed.sql uses. An email belongs to one
-- account, and the auth server refuses email changes unless a setting turns them
-- on, so where the demo user exists nobody else can take the higher limit.
--
-- Only the limit differs from the claim_ai_draft() it replaces, which holds the
-- reasons for the lock and for what counts as used.

create or replace function public.claim_ai_draft()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_limit integer := 10;
  v_used integer;
  v_id bigint;
begin
  if v_uid is null then
    raise exception 'Sign in before drafting questions.' using errcode = '28000';
  end if;

  if exists (
    select 1
    from auth."user" u
    where u.id = v_uid
      and u.email = 'demo@busfactor.example'
  ) then
    v_limit := 100;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_uid, 0));

  select count(*)::integer into v_used
  from public.ai_drafts d
  where d.user_id = v_uid
    and d.created_at > now() - interval '24 hours'
    and (d.state = 'spent' or d.created_at > now() - interval '2 minutes');

  if v_used >= v_limit then
    return null;
  end if;

  insert into public.ai_drafts (user_id) values (v_uid)
  returning id into v_id;
  return v_id;
end;
$$;
