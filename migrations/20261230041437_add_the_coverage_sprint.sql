-- Coverage sprint: one live lock per duty, a sprint baseline, and a team
-- summary that can be read at a past time.
--
-- This migration adds to the radar schema the previous migration created and
-- replaces two of its functions: private.task_bus_factor and
-- private.team_summary now take the time to read the score at, and
-- public.team_radar returns the sprint and each duty's live lock. No applied
-- migration file is edited.

-- The moment the owner fixed as the sprint's "before". A team row is written
-- only by start_sprint() and the seed; no client column grant covers it.
alter table public.teams add column sprint_started_at timestamptz;

-- One row per lock a member takes on a duty while they answer its shadow
-- check. A row is live while released_at is null; the partial unique index
-- below is what keeps a duty to one live lock.
create table public.duty_locks (
  id          bigint generated always as identity primary key,
  task_id     bigint not null,
  team_id     bigint not null,
  holder_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  created_at  timestamptz not null default now(),
  released_at timestamptz,
  -- Not a foreign key, like attempts.reviewed_by: the release record keeps the
  -- releaser's id when an account is deleted.
  released_by text,
  -- 'passed' when the duty's attempt was marked passed, 'released' when the
  -- holder let it go, 'owner_released' when the duty's claimant or the team
  -- owner freed someone else's lock.
  outcome     text check (outcome in ('passed', 'released', 'owner_released')),
  constraint duty_locks_task_fkey foreign key (task_id, team_id)
    references public.tasks (id, team_id) on delete cascade,
  constraint duty_locks_release_state check (
    (released_at is null and released_by is null and outcome is null)
    or (released_at is not null and released_by is not null and outcome is not null)
  )
);

create index duty_locks_task_id_team_id_idx on public.duty_locks (task_id, team_id);
create index duty_locks_team_id_idx on public.duty_locks (team_id);
create index duty_locks_holder_id_idx on public.duty_locks (holder_id);

create unique index duty_locks_one_live_per_task on public.duty_locks (task_id)
  where released_at is null;

-- duty_locks: members read the locks on their team. Rows are written only by
-- claim_duty(), release_duty() and the pass trigger, so a caller has no insert,
-- update or delete grant.

alter table public.duty_locks enable row level security;

create policy "duty_locks_select_members" on public.duty_locks
  for select to authenticated
  using (team_id in (select private.my_team_ids()));

grant select on public.duty_locks to authenticated;

-- The caller reads sprint_started_at through this helper because the select
-- grant on teams names its columns and leaves this one out, as it does the
-- join code. It answers only for a team the caller belongs to.

create function private.team_sprint_started_at(p_team_id bigint) returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select t.sprint_started_at
  from public.teams t
  where t.id = p_team_id
    and t.id in (select private.my_team_ids())
$$;

-- The score at a time: a pass counts when it was reviewed at or before p_at,
-- so the sprint's "before" is the same duties and the same goal with only the
-- passes that existed then. A pass is final (a reviewed attempt cannot be
-- reviewed again), so a later read of the same row cannot disagree with this.

drop function private.task_bus_factor(bigint);

create function private.task_bus_factor(p_task_id bigint, p_at timestamptz default null)
returns integer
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
      and a.reviewed_at <= coalesce(p_at, now())
  )
$$;

drop function private.team_summary(bigint);

create function private.team_summary(p_team_id bigint, p_at timestamptz default null)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_at timestamptz := coalesce(p_at, now());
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
    coalesce(min(private.task_bus_factor(t.id, v_at)), 0),
    (count(*) filter (where private.task_bus_factor(t.id, v_at) <= 1))::integer,
    (count(*) filter (
      where private.task_bus_factor(t.id, v_at) > 1 and private.task_bus_factor(t.id, v_at) < v_goal
    ))::integer,
    (count(*) filter (where private.task_bus_factor(t.id, v_at) >= v_goal))::integer,
    coalesce(sum(least(private.task_bus_factor(t.id, v_at), v_goal) - 1), 0)::integer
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

-- Marking an attempt passed closes the duty's live lock, whoever holds it, so
-- the next teammate can take the duty. The trigger is security definer because
-- the reviewer has no write grant on duty_locks; it only ever touches the live
-- lock of the passed attempt's duty.

create function private.release_lock_on_pass() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.duty_locks l
  set released_at = now(),
      released_by = new.reviewed_by,
      outcome = 'passed'
  where l.task_id = new.task_id
    and l.released_at is null;
  return new;
end;
$$;

create trigger attempts_release_lock_on_pass
  after update on public.attempts
  for each row
  when (new.result = 'passed' and old.result is distinct from 'passed')
  execute function private.release_lock_on_pass();

-- A review time comes from the database, never from the caller: the sprint
-- baseline counts a pass from when it was reviewed, so a browser clock could
-- backdate a pass into the baseline or future-date one out of today's score.
-- The trigger stamps every signed-in review; the seed runs with no signed-in
-- user and keeps its historical review times.

create function private.stamp_review_time() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.result in ('passed', 'failed') and (select auth.uid()) is not null then
    new.reviewed_at := now();
  end if;
  return new;
end;
$$;

create trigger attempts_stamp_review_time
  before update on public.attempts
  for each row
  execute function private.stamp_review_time();

-- public.claim_duty: locks a duty for the caller and returns the lock id, or
-- null when the duty already has a live lock. The insert, not a lookup, decides
-- that: two members pressing Lock duty at once cannot both win, because the
-- partial unique index rejects the second row. The caller is refused when they
-- are not on the duty's team, when they are the duty's claimant, or when they
-- already passed its shadow check.

create function public.claim_duty(p_task_id bigint)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_team_id bigint;
  v_owner_id text;
  v_id bigint;
begin
  if v_uid is null then
    raise exception 'Sign in before locking a duty.' using errcode = '28000';
  end if;

  select t.team_id, t.owner_id into v_team_id, v_owner_id
  from public.tasks t
  where t.id = p_task_id;

  if v_team_id is null then
    raise exception 'No duty matches that id.' using errcode = 'P0002';
  end if;

  if not exists (
    select 1
    from public.team_members m
    where m.team_id = v_team_id
      and m.user_id = v_uid
  ) then
    raise exception 'You are not a member of that team.' using errcode = '42501';
  end if;

  if v_owner_id = v_uid then
    raise exception 'You already own this duty. Lock another one.' using errcode = '42501';
  end if;

  if exists (
    select 1
    from public.attempts a
    where a.task_id = p_task_id
      and a.peer_id = v_uid
      and a.result = 'passed'
  ) then
    raise exception 'You already passed this duty''s shadow check.' using errcode = '42501';
  end if;

  insert into public.duty_locks (task_id, team_id, holder_id)
  values (p_task_id, v_team_id, v_uid)
  on conflict (task_id) where released_at is null do nothing
  returning id into v_id;

  return v_id;
end;
$$;

-- public.release_duty: frees the duty's live lock and returns true, or returns
-- false when the duty has none. The holder frees their own lock; the duty's
-- claimant and the team owner can free anyone's, which is how a lock whose
-- holder went quiet is reopened. The row is locked for the update so two
-- callers cannot both be told they released it.

create function public.release_duty(p_task_id bigint)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_lock_id bigint;
  v_holder_id text;
  v_team_id bigint;
  v_task_owner_id text;
begin
  if v_uid is null then
    raise exception 'Sign in before releasing a duty.' using errcode = '28000';
  end if;

  select l.id, l.holder_id, l.team_id into v_lock_id, v_holder_id, v_team_id
  from public.duty_locks l
  where l.task_id = p_task_id
    and l.released_at is null
  for update;

  if v_lock_id is null then
    return false;
  end if;

  select t.owner_id into v_task_owner_id
  from public.tasks t
  where t.id = p_task_id;

  if v_holder_id <> v_uid
    and v_task_owner_id is distinct from v_uid
    and not exists (
      select 1
      from public.teams t
      where t.id = v_team_id
        and t.owner_id = v_uid
    )
  then
    raise exception 'Only the lock holder, the duty''s claimant or the team owner can release this lock.'
      using errcode = '42501';
  end if;

  update public.duty_locks l
  set released_at = now(),
      released_by = v_uid,
      outcome = case when l.holder_id = v_uid then 'released' else 'owner_released' end
  where l.id = v_lock_id
    and l.released_at is null;

  return found;
end;
$$;

-- public.start_sprint: fixes "now" as the team's sprint start and returns it.
-- Only the team owner can start one, and a team starts once: a second call
-- returns the start it already has, so the before-and-now comparison never
-- loses the baseline it is measured against.

create function public.start_sprint(p_team_id bigint)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_started timestamptz;
begin
  if v_uid is null then
    raise exception 'Sign in before starting a sprint.' using errcode = '28000';
  end if;

  update public.teams t
  set sprint_started_at = now()
  where t.id = p_team_id
    and t.owner_id = v_uid
    and t.sprint_started_at is null
  returning sprint_started_at into v_started;

  if v_started is not null then
    return v_started;
  end if;

  select t.sprint_started_at into v_started
  from public.teams t
  where t.id = p_team_id
    and t.owner_id = v_uid;

  if not found then
    raise exception 'Only the team owner can start a sprint.' using errcode = '42501';
  end if;

  return v_started;
end;
$$;

-- public.team_radar: as before, plus the sprint {started_at, before} and each
-- duty's live lock. Runs as the caller, so RLS applies.

create or replace function public.team_radar(p_team_id bigint)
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
  v_sprint_started_at timestamptz;
  v_members jsonb;
  v_tasks jsonb;
  v_heatmap jsonb;
begin
  if v_uid is null then
    raise exception 'Sign in to view a team radar.' using errcode = '28000';
  end if;

  -- Named columns only: join_code and sprint_started_at are not in the select
  -- grant on teams.
  select t.id, t.name, t.description, t.owner_id, t.created_at,
    private.team_sprint_started_at(t.id)
  into v_team_id, v_team_name, v_team_description, v_team_owner_id, v_team_created_at,
    v_sprint_started_at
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
      'lock', (
        select jsonb_build_object(
          'id', l.id,
          'holder_id', l.holder_id,
          'holder_name', coalesce((
            select nullif(btrim(hm.display_name), '')
            from public.team_members hm
            where hm.team_id = l.team_id and hm.user_id = l.holder_id
          ), 'Member'),
          'created_at', l.created_at
        )
        from public.duty_locks l
        where l.task_id = t.id
          and l.released_at is null
      ),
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
    'sprint', jsonb_build_object(
      'started_at', v_sprint_started_at,
      'before', case
        when v_sprint_started_at is null then null
        else private.team_summary(p_team_id, v_sprint_started_at)
      end
    ),
    'tasks', v_tasks,
    'heatmap', v_heatmap
  );
end;
$$;

revoke all on function private.team_sprint_started_at(bigint) from public, anon;
revoke all on function private.task_bus_factor(bigint, timestamptz) from public, anon;
revoke all on function private.team_summary(bigint, timestamptz) from public, anon;
revoke all on function private.release_lock_on_pass() from public, anon;
revoke all on function private.stamp_review_time() from public, anon;
grant execute on function private.team_sprint_started_at(bigint) to authenticated;
grant execute on function private.task_bus_factor(bigint, timestamptz) to authenticated;
grant execute on function private.team_summary(bigint, timestamptz) to authenticated;

revoke all on function public.claim_duty(bigint) from public, anon;
revoke all on function public.release_duty(bigint) from public, anon;
revoke all on function public.start_sprint(bigint) from public, anon;
grant execute on function public.claim_duty(bigint) to authenticated;
grant execute on function public.release_duty(bigint) to authenticated;
grant execute on function public.start_sprint(bigint) to authenticated;
