-- Baton: a role-change handoff checklist.
--
-- One migration creates the four public tables, their column grants, row level
-- security policies, the private membership helpers the policies call, and the
-- security-definer functions that create and join a handoff. The Data API only
-- serves public; the private schema stays out of /rest/rpc.

create schema if not exists private;

revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.handoffs (
  id                bigint generated always as identity primary key,
  owner_id          text not null default auth.uid() references auth."user"(id) on delete cascade,
  title             text not null check (char_length(btrim(title)) between 1 and 120),
  description       text not null default '' check (char_length(description) <= 2000),
  join_code         text not null unique check (join_code ~ '^[A-Z2-9]{6}$'),
  incoming_owner_id text references auth."user"(id) on delete set null,
  created_at        timestamptz not null default now()
);

create index handoffs_owner_id_idx on public.handoffs (owner_id);
create index handoffs_incoming_owner_id_idx on public.handoffs (incoming_owner_id);

create table public.handoff_members (
  handoff_id   bigint not null references public.handoffs(id) on delete cascade,
  user_id      text not null references auth."user"(id) on delete cascade,
  role         text not null default 'member' check (role in ('owner', 'member')),
  -- Set from the sign-up name in the token, never from the request body.
  display_name text not null default coalesce(auth.jwt() ->> 'name', ''),
  joined_at    timestamptz not null default now(),
  primary key (handoff_id, user_id)
);

create index handoff_members_user_id_idx on public.handoff_members (user_id);

create table public.handoff_items (
  id         bigint generated always as identity primary key,
  handoff_id bigint not null references public.handoffs(id) on delete cascade,
  title      text not null check (char_length(btrim(title)) between 1 and 160),
  notes      text not null default '' check (char_length(notes) <= 4000),
  status     text not null default 'open' check (status in ('open', 'in_progress', 'handed_over')),
  created_by text not null default auth.uid(),
  created_at timestamptz not null default now()
);

create index handoff_items_handoff_id_idx on public.handoff_items (handoff_id);

create table public.handoff_questions (
  id          bigint generated always as identity primary key,
  handoff_id  bigint not null references public.handoffs(id) on delete cascade,
  item_id     bigint not null references public.handoff_items(id) on delete cascade,
  asked_by    text not null default auth.uid(),
  body        text not null check (char_length(btrim(body)) between 1 and 2000),
  answer      text check (answer is null or char_length(btrim(answer)) between 1 and 4000),
  answered_by text,
  answered_at timestamptz,
  created_at  timestamptz not null default now()
);

create index handoff_questions_handoff_id_idx on public.handoff_questions (handoff_id);
create index handoff_questions_item_id_idx on public.handoff_questions (item_id);

alter table public.handoffs enable row level security;
alter table public.handoff_members enable row level security;
alter table public.handoff_items enable row level security;
alter table public.handoff_questions enable row level security;

-- Membership helpers run as the table owner so a policy on handoff_members can
-- read handoff_members without recursing into its own policy.

create function private.my_handoff_ids() returns setof bigint
language sql
stable
security definer
set search_path = ''
as $$
  select handoff_id from public.handoff_members where user_id = (select auth.uid())
$$;

create function private.is_handoff_owner(p_handoff_id bigint) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.handoffs h
    where h.id = p_handoff_id
      and h.owner_id = (select auth.uid())
  )
$$;

revoke all on function private.my_handoff_ids() from public, anon;
revoke all on function private.is_handoff_owner(bigint) from public, anon;
grant execute on function private.my_handoff_ids() to authenticated;
grant execute on function private.is_handoff_owner(bigint) to authenticated;

-- handoffs: members read their handoffs; only the owner updates or deletes one.
-- No insert grant: a handoff is created only by public.create_handoff.

create policy "handoffs_select_members" on public.handoffs
  for select to authenticated
  using (id in (select private.my_handoff_ids()));

create policy "handoffs_update_owner" on public.handoffs
  for update to authenticated
  using (private.is_handoff_owner(id))
  with check (
    private.is_handoff_owner(id)
    and owner_id = (select auth.uid())
    and (
      incoming_owner_id is null
      or exists (
        select 1 from public.handoff_members m
        where m.handoff_id = handoffs.id and m.user_id = handoffs.incoming_owner_id
      )
    )
  );

create policy "handoffs_delete_owner" on public.handoffs
  for delete to authenticated
  using (private.is_handoff_owner(id));

grant select, delete on public.handoffs to authenticated;
grant update (title, description, incoming_owner_id) on public.handoffs to authenticated;

-- handoff_members: members see who is in their handoff. Membership rows are
-- written only by create_handoff and join_handoff.

create policy "handoff_members_select_members" on public.handoff_members
  for select to authenticated
  using (handoff_id in (select private.my_handoff_ids()));

grant select on public.handoff_members to authenticated;

-- handoff_items: any member reads, adds and changes the status of items of
-- their handoff; only the handoff owner edits title or notes or deletes an
-- item. created_by and handoff_id are set on insert and not updatable.
-- The update grant has to cover title and notes for the owner, so a trigger
-- refuses a non-owner's title or notes change.

create policy "handoff_items_select_members" on public.handoff_items
  for select to authenticated
  using (handoff_id in (select private.my_handoff_ids()));

create policy "handoff_items_insert_members" on public.handoff_items
  for insert to authenticated
  with check (handoff_id in (select private.my_handoff_ids()) and created_by = (select auth.uid()));

create policy "handoff_items_update_members" on public.handoff_items
  for update to authenticated
  using (handoff_id in (select private.my_handoff_ids()))
  with check (handoff_id in (select private.my_handoff_ids()));

create policy "handoff_items_delete_owner" on public.handoff_items
  for delete to authenticated
  using (private.is_handoff_owner(handoff_id));

grant select, delete on public.handoff_items to authenticated;
grant insert (handoff_id, title, notes, status) on public.handoff_items to authenticated;
grant update (title, notes, status) on public.handoff_items to authenticated;

create function private.guard_handoff_item_update() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.title is distinct from old.title or new.notes is distinct from old.notes)
     and not private.is_handoff_owner(old.handoff_id) then
    raise exception 'Only the handoff owner can change an item''s title or notes.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function private.guard_handoff_item_update() from public, anon;
grant execute on function private.guard_handoff_item_update() to authenticated;

create trigger handoff_items_guard_update
  before update on public.handoff_items
  for each row execute function private.guard_handoff_item_update();

-- handoff_questions: any member reads and asks on an item of their handoff;
-- only the handoff owner answers; the asker may withdraw an unanswered question.

create policy "handoff_questions_select_members" on public.handoff_questions
  for select to authenticated
  using (handoff_id in (select private.my_handoff_ids()));

create policy "handoff_questions_insert_members" on public.handoff_questions
  for insert to authenticated
  with check (
    handoff_id in (select private.my_handoff_ids())
    and asked_by = (select auth.uid())
    and answer is null
    and answered_by is null
    and answered_at is null
    and exists (
      select 1
      from public.handoff_items i
      where i.id = handoff_questions.item_id
        and i.handoff_id = handoff_questions.handoff_id
    )
  );

create policy "handoff_questions_update_owner" on public.handoff_questions
  for update to authenticated
  using (private.is_handoff_owner(handoff_id))
  with check (
    private.is_handoff_owner(handoff_id)
    and answered_by = (select auth.uid())
    and answered_at is not null
    and answer is not null
  );

create policy "handoff_questions_delete_member" on public.handoff_questions
  for delete to authenticated
  using (
    private.is_handoff_owner(handoff_id)
    or (asked_by = (select auth.uid()) and answered_at is null)
  );

grant select, delete on public.handoff_questions to authenticated;
grant insert (handoff_id, item_id, body) on public.handoff_questions to authenticated;
grant update (answer, answered_by, answered_at) on public.handoff_questions to authenticated;

-- public.create_handoff: creates the handoff with a short join code and makes
-- the caller its owner member. Execute is granted only to authenticated.

create function public.create_handoff(title text, description text default '')
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_variable
declare
  v_uid text := (select auth.uid());
  v_code text;
  v_id bigint;
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  i integer;
begin
  if v_uid is null then
    raise exception 'Sign in before creating a handoff.' using errcode = '28000';
  end if;
  if title is null or char_length(btrim(title)) = 0 then
    raise exception 'A handoff title is required.' using errcode = '22023';
  end if;
  if char_length(btrim(title)) > 120 then
    raise exception 'A handoff title is limited to 120 characters.' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(description, ''))) > 2000 then
    raise exception 'A description is limited to 2000 characters.' using errcode = '22023';
  end if;

  loop
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(
        v_alphabet,
        (get_byte(uuid_send(gen_random_uuid()), i - 1) % 32) + 1,
        1
      );
    end loop;
    exit when not exists (select 1 from public.handoffs h where h.join_code = v_code);
  end loop;

  insert into public.handoffs (owner_id, title, description, join_code)
  values (v_uid, btrim(title), btrim(coalesce(description, '')), v_code)
  returning id into v_id;

  insert into public.handoff_members (handoff_id, user_id, role)
  values (v_id, v_uid, 'owner');

  return v_id;
end;
$$;

-- public.join_handoff: adds the caller as a member of the handoff with the
-- matching short code and returns its id. Execute is granted only to authenticated.

create function public.join_handoff(code text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_id bigint;
begin
  if v_uid is null then
    raise exception 'Sign in before joining a handoff.' using errcode = '28000';
  end if;

  select h.id into v_id
  from public.handoffs h
  where h.join_code = upper(btrim(coalesce(code, '')));

  if v_id is null then
    raise exception 'No handoff matches that join code.' using errcode = 'P0002';
  end if;

  insert into public.handoff_members (handoff_id, user_id, role)
  values (v_id, v_uid, 'member')
  on conflict (handoff_id, user_id) do nothing;

  return v_id;
end;
$$;

revoke all on function public.create_handoff(text, text) from public, anon;
revoke all on function public.join_handoff(text) from public, anon;
grant execute on function public.create_handoff(text, text) to authenticated;
grant execute on function public.join_handoff(text) to authenticated;
