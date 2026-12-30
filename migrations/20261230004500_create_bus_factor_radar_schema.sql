-- Bus Factor Radar: find the tasks only one person can do and prove who else can.
--
-- This migration replaces the Baton handoff schema that the earlier migration
-- in this repository created: it drops those tables and functions, then
-- creates the radar's public tables, their column grants, row level security
-- policies, the private helpers the policies and the radar call, and the
-- security-definer functions that create and join a team and bound AI drafts.
-- The Data API only serves public; the private schema stays out of /rest/rpc.
--
-- An applied migration file is never renamed or removed, because a deployed
-- branch that applied it fails the next deploy with `missing_applied`; the
-- removal of that schema belongs here, in the new migration.
--
-- The bus factor of a task is 1 plus the number of distinct peers (never the
-- claimant) whose shadow-check attempt on that task was passed. It is computed
-- in SQL only (private.task_bus_factor), so no model and no client writes the
-- score.

-- The Baton tables and public functions this app replaces. `cascade` also
-- drops the trigger and the policies that hung off the Baton tables; the
-- Baton private helpers go with the schema drop below.
drop table if exists
  public.handoff_questions,
  public.handoff_items,
  public.handoff_members,
  public.handoffs
  cascade;

drop function if exists public.create_handoff(text, text);
drop function if exists public.join_handoff(text);

-- `local reset` drops only the objects in public, so drop the private schema
-- first: it lets this migration replay cleanly after a reset. On a fresh
-- database this is a no-op.
drop schema if exists private cascade;

create schema if not exists private;

revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.teams (
  id          bigint generated always as identity primary key,
  owner_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  join_code   text not null unique check (join_code ~ '^[A-Z2-9]{6}$'),
  created_at  timestamptz not null default now()
);

create index teams_owner_id_idx on public.teams (owner_id);

create table public.team_members (
  team_id      bigint not null references public.teams(id) on delete cascade,
  user_id      text not null references auth."user"(id) on delete cascade,
  role         text not null default 'member' check (role in ('owner', 'member')),
  -- Set from the sign-up name in the token, never from the request body.
  display_name text not null default coalesce(auth.jwt() ->> 'name', ''),
  joined_at    timestamptz not null default now(),
  primary key (team_id, user_id)
);

create index team_members_user_id_idx on public.team_members (user_id);

-- A task is a critical duty a team member claims only they can do: owner_id is
-- the claimant. The unique key on (id, team_id) lets the tables below pin their
-- team_id to the task's team with a composite foreign key.
create table public.tasks (
  id         bigint generated always as identity primary key,
  team_id    bigint not null references public.teams(id) on delete cascade,
  owner_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  title      text not null check (char_length(btrim(title)) between 1 and 160),
  notes      text not null default '' check (char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  constraint tasks_id_team_key unique (id, team_id)
);

create index tasks_team_id_idx on public.tasks (team_id);
create index tasks_owner_id_idx on public.tasks (owner_id);

-- Three questions a peer answers to show they can do the task. Written by the
-- claimant, or drafted from the task notes and then saved by the claimant.
create table public.shadow_checks (
  id         bigint generated always as identity primary key,
  task_id    bigint not null,
  team_id    bigint not null,
  question_1 text not null check (char_length(btrim(question_1)) between 3 and 500),
  question_2 text not null check (char_length(btrim(question_2)) between 3 and 500),
  question_3 text not null check (char_length(btrim(question_3)) between 3 and 500),
  source     text not null default 'manual' check (source in ('manual', 'bedrock')),
  created_by text not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shadow_checks_task_key unique (task_id),
  constraint shadow_checks_id_task_team_key unique (id, task_id, team_id),
  constraint shadow_checks_task_fkey foreign key (task_id, team_id)
    references public.tasks (id, team_id) on delete cascade
);

create index shadow_checks_team_id_idx on public.shadow_checks (team_id);

-- A peer's answers to a shadow check. result starts 'pending'; the task's
-- claimant or the team owner marks it 'passed' or 'failed'. Only a passed
-- attempt by someone other than the claimant raises the task's bus factor.
create table public.attempts (
  id          bigint generated always as identity primary key,
  check_id    bigint not null,
  task_id     bigint not null,
  team_id     bigint not null,
  peer_id     text not null default auth.uid() references auth."user"(id) on delete cascade,
  answer_1    text not null check (char_length(btrim(answer_1)) between 1 and 2000),
  answer_2    text not null check (char_length(btrim(answer_2)) between 1 and 2000),
  answer_3    text not null check (char_length(btrim(answer_3)) between 1 and 2000),
  result      text not null default 'pending' check (result in ('pending', 'passed', 'failed')),
  -- Not a foreign key: the review record keeps the reviewer's id when an
  -- account is deleted. A foreign key's ON DELETE SET NULL would clear the
  -- id while result stays passed and break attempts_review_state below.
  reviewed_by text,
  reviewed_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint attempts_check_peer_key unique (check_id, peer_id),
  constraint attempts_check_fkey foreign key (check_id, task_id, team_id)
    references public.shadow_checks (id, task_id, team_id) on delete cascade,
  constraint attempts_review_state check (
    (result = 'pending' and reviewed_by is null and reviewed_at is null)
    or (result in ('passed', 'failed') and reviewed_by is not null and reviewed_at is not null)
  )
);

create index attempts_task_id_idx on public.attempts (task_id);
create index attempts_team_id_idx on public.attempts (team_id);
create index attempts_peer_id_idx on public.attempts (peer_id);

-- One row per AI draft reservation. public.claim_ai_draft() counts the
-- caller's spent rows in the last 24 hours plus any reservation still inside
-- its two-minute window, so a signed-in user cannot spend without bound and a
-- model call that never answered costs no budget. Rows are written only by
-- claim_ai_draft() and confirm_ai_draft(); there is no delete grant or release
-- function, so a caller cannot clear their own rows to reset the budget.
create table public.ai_drafts (
  id         bigint generated always as identity primary key,
  user_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  state      text not null default 'reserved' check (state in ('reserved', 'spent')),
  created_at timestamptz not null default now()
);

create index ai_drafts_user_id_created_at_idx on public.ai_drafts (user_id, created_at desc);

alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.tasks enable row level security;
alter table public.shadow_checks enable row level security;
alter table public.attempts enable row level security;
alter table public.ai_drafts enable row level security;

-- Membership helpers run as the table owner so a policy on team_members can
-- read team_members without recursing into its own policy.

create function private.my_team_ids() returns setof bigint
language sql
stable
security definer
set search_path = ''
as $$
  select team_id from public.team_members where user_id = (select auth.uid())
$$;

create function private.is_team_owner(p_team_id bigint) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.teams t
    where t.id = p_team_id
      and t.owner_id = (select auth.uid())
  )
$$;

create function private.is_task_claimant(p_task_id bigint) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tasks t
    where t.id = p_task_id
      and t.owner_id = (select auth.uid())
  )
$$;

-- Returns the join code only when the caller owns the team, so the select
-- grant on teams can leave join_code out and a member's direct select of it is
-- refused. my_radar() and team_radar() run as the caller and read the code
-- through this helper.

create function private.team_join_code(p_team_id bigint) returns text
language sql
stable
security definer
set search_path = ''
as $$
  select t.join_code
  from public.teams t
  where t.id = p_team_id
    and t.owner_id = (select auth.uid())
$$;

revoke all on function private.my_team_ids() from public, anon;
revoke all on function private.is_team_owner(bigint) from public, anon;
revoke all on function private.is_task_claimant(bigint) from public, anon;
revoke all on function private.team_join_code(bigint) from public, anon;
grant execute on function private.my_team_ids() to authenticated;
grant execute on function private.is_team_owner(bigint) to authenticated;
grant execute on function private.is_task_claimant(bigint) to authenticated;
grant execute on function private.team_join_code(bigint) to authenticated;

-- teams: members read their teams; only the owner updates name or description
-- or deletes the team. No insert grant: a team is created only by create_team.

create policy "teams_select_members" on public.teams
  for select to authenticated
  using (id in (select private.my_team_ids()));

create policy "teams_update_owner" on public.teams
  for update to authenticated
  using (private.is_team_owner(id))
  with check (private.is_team_owner(id) and owner_id = (select auth.uid()));

create policy "teams_delete_owner" on public.teams
  for delete to authenticated
  using (private.is_team_owner(id));

-- The select grant leaves join_code out: the code is the team's invite
-- secret, and a member's direct select of it is refused. The owner reads it
-- through private.team_join_code() from my_radar() and team_radar().
grant select (id, owner_id, name, description, created_at) on public.teams to authenticated;
grant delete on public.teams to authenticated;
grant update (name, description) on public.teams to authenticated;

-- team_members: members see who is on their team. Membership rows are written
-- only by create_team and join_team.

create policy "team_members_select_members" on public.team_members
  for select to authenticated
  using (team_id in (select private.my_team_ids()));

grant select on public.team_members to authenticated;

-- tasks: any member reads and adds a claim on their own team; only the
-- claimant edits title or notes; the claimant or the team owner deletes one.

create policy "tasks_select_members" on public.tasks
  for select to authenticated
  using (team_id in (select private.my_team_ids()));

create policy "tasks_insert_members" on public.tasks
  for insert to authenticated
  with check (
    team_id in (select private.my_team_ids())
    and owner_id = (select auth.uid())
  );

create policy "tasks_update_claimant" on public.tasks
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and team_id in (select private.my_team_ids())
  );

create policy "tasks_delete_claimant_or_owner" on public.tasks
  for delete to authenticated
  using (owner_id = (select auth.uid()) or private.is_team_owner(team_id));

grant select, delete on public.tasks to authenticated;
grant insert (team_id, title, notes) on public.tasks to authenticated;
grant update (title, notes) on public.tasks to authenticated;

-- shadow_checks: members read the check; only the task's claimant writes,
-- edits or deletes it. created_by and the task pin are set on insert.

create policy "shadow_checks_select_members" on public.shadow_checks
  for select to authenticated
  using (team_id in (select private.my_team_ids()));

create policy "shadow_checks_insert_claimant" on public.shadow_checks
  for insert to authenticated
  with check (
    team_id in (select private.my_team_ids())
    and private.is_task_claimant(task_id)
    and created_by = (select auth.uid())
  );

create policy "shadow_checks_update_claimant" on public.shadow_checks
  for update to authenticated
  using (private.is_task_claimant(task_id))
  with check (
    private.is_task_claimant(task_id)
    and team_id in (select private.my_team_ids())
  );

create policy "shadow_checks_delete_claimant" on public.shadow_checks
  for delete to authenticated
  using (private.is_task_claimant(task_id));

grant select, delete on public.shadow_checks to authenticated;
grant insert (task_id, team_id, question_1, question_2, question_3, source)
  on public.shadow_checks to authenticated;
grant update (question_1, question_2, question_3, source, updated_at)
  on public.shadow_checks to authenticated;

-- attempts: members read every attempt on their team. A member who is not the
-- task's claimant submits their own attempt (it starts pending) and may revise
-- their answers while it is pending or failed; the task's claimant or the team
-- owner reviews a pending attempt and marks it passed or failed, never their
-- own. Two permissive update policies are safe together because each with
-- check pins who may write what: a peer's row must stay pending and unreviewed,
-- a reviewer's row must be reviewed by the caller.

create policy "attempts_select_members" on public.attempts
  for select to authenticated
  using (team_id in (select private.my_team_ids()));

create policy "attempts_insert_peers" on public.attempts
  for insert to authenticated
  with check (
    team_id in (select private.my_team_ids())
    and peer_id = (select auth.uid())
    and result = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and not private.is_task_claimant(task_id)
  );

create policy "attempts_update_peer" on public.attempts
  for update to authenticated
  using (
    peer_id = (select auth.uid())
    and result in ('pending', 'failed')
  )
  with check (
    peer_id = (select auth.uid())
    and result = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and team_id in (select private.my_team_ids())
  );

create policy "attempts_update_reviewer" on public.attempts
  for update to authenticated
  using (
    result = 'pending'
    and peer_id <> (select auth.uid())
    and (private.is_task_claimant(task_id) or private.is_team_owner(team_id))
  )
  with check (
    peer_id <> (select auth.uid())
    and result in ('passed', 'failed')
    and reviewed_by = (select auth.uid())
    and reviewed_at is not null
    and (private.is_task_claimant(task_id) or private.is_team_owner(team_id))
  );

grant select on public.attempts to authenticated;
grant insert (check_id, task_id, team_id, answer_1, answer_2, answer_3)
  on public.attempts to authenticated;
grant update (answer_1, answer_2, answer_3, result, reviewed_by, reviewed_at, updated_at)
  on public.attempts to authenticated;

-- ai_drafts: a signed-in user may read their own rows; rows come only from
-- claim_ai_draft() and only confirm_ai_draft() changes one, so no caller can
-- delete or reset a reservation.

create policy "ai_drafts_select_own" on public.ai_drafts
  for select to authenticated
  using (user_id = (select auth.uid()));

grant select on public.ai_drafts to authenticated;

-- The score: 1 plus the number of distinct peers (never the claimant) whose
-- attempt on the task was passed. Runs as the caller, so RLS limits what it
-- can read; a caller outside the team sees no attempts and gets 1.

create function private.task_bus_factor(p_task_id bigint) returns integer
language sql
stable
set search_path = ''
as $$
  select 1 + (
    select count(distinct a.peer_id)::integer
    from public.attempts a
    join public.tasks t on t.id = a.task_id
    where a.task_id = p_task_id
      and a.result = 'passed'
      and a.peer_id <> t.owner_id
  )
$$;

-- The team summary: goal is three verified people per task, or two on a team
-- of one or two people (a task only one person can do is never covered).
-- coverage_percent is 0 when every task rests on one person and 100 when every
-- task reaches the goal.

create function private.team_summary(p_team_id bigint) returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_members integer;
  v_goal integer;
  v_tasks integer;
  v_min integer;
  v_at_risk integer;
  v_thin integer;
  v_covered integer;
  v_units integer;
  v_coverage integer;
begin
  select count(*)::integer into v_members
  from public.team_members m
  where m.team_id = p_team_id;
  v_goal := least(3, greatest(v_members, 2));

  select
    count(*)::integer,
    coalesce(min(private.task_bus_factor(t.id)), 0),
    (count(*) filter (where private.task_bus_factor(t.id) <= 1))::integer,
    (count(*) filter (
      where private.task_bus_factor(t.id) > 1 and private.task_bus_factor(t.id) < v_goal
    ))::integer,
    (count(*) filter (where private.task_bus_factor(t.id) >= v_goal))::integer,
    coalesce(sum(least(private.task_bus_factor(t.id), v_goal) - 1), 0)::integer
  into v_tasks, v_min, v_at_risk, v_thin, v_covered, v_units
  from public.tasks t
  where t.team_id = p_team_id;

  if v_tasks = 0 then
    v_coverage := 0;
  else
    v_coverage := round(100.0 * v_units / ((v_goal - 1) * v_tasks))::integer;
  end if;

  return jsonb_build_object(
    'tasks', v_tasks,
    'members', v_members,
    'goal', v_goal,
    'bus_factor', v_min,
    'at_risk', v_at_risk,
    'thin', v_thin,
    'covered', v_covered,
    'coverage_percent', v_coverage
  );
end;
$$;

revoke all on function private.task_bus_factor(bigint) from public, anon;
revoke all on function private.team_summary(bigint) from public, anon;
grant execute on function private.task_bus_factor(bigint) to authenticated;
grant execute on function private.team_summary(bigint) to authenticated;

-- public.create_team: creates the team with a short join code and makes the
-- caller its owner member. Execute is granted only to authenticated.

create function public.create_team(name text, description text default '')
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
    raise exception 'Sign in before creating a team.' using errcode = '28000';
  end if;
  if name is null or char_length(btrim(name)) = 0 then
    raise exception 'A team name is required.' using errcode = '22023';
  end if;
  if char_length(btrim(name)) > 120 then
    raise exception 'A team name is limited to 120 characters.' using errcode = '22023';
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
    exit when not exists (select 1 from public.teams t where t.join_code = v_code);
  end loop;

  insert into public.teams (owner_id, name, description, join_code)
  values (v_uid, btrim(name), btrim(coalesce(description, '')), v_code)
  returning id into v_id;

  insert into public.team_members (team_id, user_id, role)
  values (v_id, v_uid, 'owner');

  return v_id;
end;
$$;

-- public.join_team: adds the caller as a member of the team with the matching
-- short code and returns its id. Execute is granted only to authenticated.

create function public.join_team(code text)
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
    raise exception 'Sign in before joining a team.' using errcode = '28000';
  end if;

  select t.id into v_id
  from public.teams t
  where t.join_code = upper(btrim(coalesce(code, '')));

  if v_id is null then
    raise exception 'No team matches that join code.' using errcode = 'P0002';
  end if;

  insert into public.team_members (team_id, user_id, role)
  values (v_id, v_uid, 'member')
  on conflict (team_id, user_id) do nothing;

  return v_id;
end;
$$;

revoke all on function public.create_team(text, text) from public, anon;
revoke all on function public.join_team(text) from public, anon;
grant execute on function public.create_team(text, text) to authenticated;
grant execute on function public.join_team(text) to authenticated;

-- public.my_radar: the caller's teams, each with its live summary. The join
-- code comes from private.team_join_code(), which answers only for the owner.
-- Runs as the caller, so RLS applies.

create function public.my_radar()
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Sign in to view your radar.' using errcode = '28000';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'team', jsonb_build_object(
        'id', t.id,
        'name', t.name,
        'description', t.description,
        'owner_id', t.owner_id,
        'join_code', private.team_join_code(t.id),
        'created_at', t.created_at
      ),
      'role', m.role,
      'summary', private.team_summary(t.id)
    ) order by t.created_at desc, t.id desc), '[]'::jsonb)
  into v_result
  from public.team_members m
  join public.teams t on t.id = m.team_id
  where m.user_id = v_uid;

  return v_result;
end;
$$;

-- public.team_radar: everything the team's radar page shows for one member:
-- team, members, summary, tasks with their shadow check and attempts, and the
-- heatmap. Runs as the caller, so RLS applies and a non-member is refused.

create function public.team_radar(p_team_id bigint)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_team_id bigint;
  v_team_name text;
  v_team_description text;
  v_team_owner_id text;
  v_team_created_at timestamptz;
  v_members jsonb;
  v_tasks jsonb;
  v_heatmap jsonb;
begin
  if v_uid is null then
    raise exception 'Sign in to view a team radar.' using errcode = '28000';
  end if;

  -- Named columns only: join_code is not in the select grant on teams.
  select t.id, t.name, t.description, t.owner_id, t.created_at
  into v_team_id, v_team_name, v_team_description, v_team_owner_id, v_team_created_at
  from public.teams t
  where t.id = p_team_id
    and t.id in (select private.my_team_ids());

  if not found then
    raise exception 'You are not a member of that team.' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'user_id', m.user_id,
      'display_name', coalesce(nullif(btrim(m.display_name), ''), 'Member'),
      'role', m.role,
      'joined_at', m.joined_at,
      'verified_tasks', (
        select count(distinct a.task_id)::integer
        from public.attempts a
        where a.team_id = p_team_id
          and a.peer_id = m.user_id
          and a.result = 'passed'
      )
    ) order by m.joined_at, m.user_id), '[]'::jsonb)
  into v_members
  from public.team_members m
  where m.team_id = p_team_id;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', t.id,
      'title', t.title,
      'notes', t.notes,
      'owner_id', t.owner_id,
      'owner_name', coalesce((
        select nullif(btrim(tm.display_name), '')
        from public.team_members tm
        where tm.team_id = t.team_id and tm.user_id = t.owner_id
      ), 'Member'),
      'created_at', t.created_at,
      'bus_factor', private.task_bus_factor(t.id),
      'check', (
        select jsonb_build_object(
          'id', c.id,
          'question_1', c.question_1,
          'question_2', c.question_2,
          'question_3', c.question_3,
          'source', c.source,
          'created_by', c.created_by,
          'updated_at', c.updated_at
        )
        from public.shadow_checks c
        where c.task_id = t.id
      ),
      'attempts', coalesce((
        select jsonb_agg(jsonb_build_object(
            'id', a.id,
            'peer_id', a.peer_id,
            'peer_name', coalesce((
              select nullif(btrim(pm.display_name), '')
              from public.team_members pm
              where pm.team_id = a.team_id and pm.user_id = a.peer_id
            ), 'Member'),
            'answer_1', a.answer_1,
            'answer_2', a.answer_2,
            'answer_3', a.answer_3,
            'result', a.result,
            'reviewed_by', a.reviewed_by,
            'reviewed_by_name', (
              select nullif(btrim(rm.display_name), '')
              from public.team_members rm
              where rm.team_id = a.team_id and rm.user_id = a.reviewed_by
            ),
            'reviewed_at', a.reviewed_at,
            'created_at', a.created_at,
            'updated_at', a.updated_at
          ) order by a.created_at, a.id)
        from public.attempts a
        where a.task_id = t.id
      ), '[]'::jsonb)
    ) order by private.task_bus_factor(t.id), t.created_at, t.id), '[]'::jsonb)
  into v_tasks
  from public.tasks t
  where t.team_id = p_team_id;

  select coalesce(jsonb_agg(jsonb_build_object(
      'task_id', s.id,
      'title', s.title,
      'bus_factor', s.bus_factor,
      'cells', s.cells
    ) order by s.bus_factor, s.created_at, s.id), '[]'::jsonb)
  into v_heatmap
  from (
    select
      t.id,
      t.title,
      t.created_at,
      private.task_bus_factor(t.id) as bus_factor,
      coalesce((
        select jsonb_agg(jsonb_build_object(
            'user_id', m.user_id,
            'display_name', coalesce(nullif(btrim(m.display_name), ''), 'Member'),
            'state', case
              when t.owner_id = m.user_id then 'owner'
              when exists (
                select 1 from public.attempts a
                where a.task_id = t.id and a.peer_id = m.user_id and a.result = 'passed'
              ) then 'verified'
              when exists (
                select 1 from public.attempts a
                where a.task_id = t.id and a.peer_id = m.user_id and a.result = 'pending'
              ) then 'pending'
              when exists (
                select 1 from public.attempts a
                where a.task_id = t.id and a.peer_id = m.user_id and a.result = 'failed'
              ) then 'failed'
              else 'none'
            end
          ) order by m.joined_at, m.user_id)
        from public.team_members m
        where m.team_id = t.team_id
      ), '[]'::jsonb) as cells
    from public.tasks t
    where t.team_id = p_team_id
  ) s;

  return jsonb_build_object(
    'team', jsonb_build_object(
      'id', v_team_id,
      'name', v_team_name,
      'description', v_team_description,
      'owner_id', v_team_owner_id,
      'join_code', private.team_join_code(v_team_id),
      'created_at', v_team_created_at
    ),
    'viewer', jsonb_build_object(
      'user_id', v_uid,
      'is_owner', v_team_owner_id = v_uid
    ),
    'members', v_members,
    'summary', private.team_summary(p_team_id),
    'tasks', v_tasks,
    'heatmap', v_heatmap
  );
end;
$$;

-- public.claim_ai_draft: reserves one AI draft for the caller and returns the
-- reservation id, or null when the budget is spent. A row counts against the
-- ten-per-24-hours limit when it is spent, or while it is an unconfirmed
-- reservation younger than two minutes; a reservation the route never confirms
-- (the model call failed before answering) therefore stops counting on its
-- own, and no caller can delete a row to get a slot back. The
-- transaction-scoped advisory lock serializes two concurrent calls by the same
-- user, so both cannot slip past the count.

create function public.claim_ai_draft()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_used integer;
  v_id bigint;
  v_limit constant integer := 10;
begin
  if v_uid is null then
    raise exception 'Sign in before drafting questions.' using errcode = '28000';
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

-- public.confirm_ai_draft: marks the caller's own reservation spent once the
-- model answered, so the call counts against the 24-hour budget whether or not
-- its reply parsed. It touches no other user's row and returns false when the
-- reservation is not the caller's or is already spent.

create function public.confirm_ai_draft(p_id bigint)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Sign in before drafting questions.' using errcode = '28000';
  end if;

  update public.ai_drafts d
  set state = 'spent'
  where d.id = p_id
    and d.user_id = v_uid
    and d.state = 'reserved';
  return found;
end;
$$;

revoke all on function public.my_radar() from public, anon;
revoke all on function public.team_radar(bigint) from public, anon;
revoke all on function public.claim_ai_draft() from public, anon;
revoke all on function public.confirm_ai_draft(bigint) from public, anon;
grant execute on function public.my_radar() to authenticated;
grant execute on function public.team_radar(bigint) to authenticated;
grant execute on function public.claim_ai_draft() to authenticated;
grant execute on function public.confirm_ai_draft(bigint) to authenticated;
