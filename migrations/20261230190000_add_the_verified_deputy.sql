-- Verified deputy: one deputy attempt per shadow check, written only by
-- record_deputy_attempt(), reviewed by the duty's claimant or the team owner,
-- and counted once in the bus factor when that review is a pass.
--
-- The approved scope counts a passed deputy. A practice scope would store the
-- same rows and leave this added term at 0. The goal formula is unchanged.
-- No applied migration file is edited.

alter table public.attempts
  add column kind text not null default 'peer' check (kind in ('peer', 'deputy'));

alter table public.attempts
  alter column peer_id drop not null;

-- A peer row names its author. A deputy row has none, so it cannot be mistaken
-- for a person's attempt or satisfy the peer unique key by itself.
alter table public.attempts
  add constraint attempts_kind_peer check (
    (kind = 'peer' and peer_id is not null)
    or (kind = 'deputy' and peer_id is null)
  );

create unique index attempts_one_deputy_per_check on public.attempts (check_id)
  where kind = 'deputy';

-- Direct writes stay peer-only. kind and peer_id are not in the insert or
-- update grants, and these policies refuse a deputy row even if a grant is
-- widened later. A deputy row is reviewed through the same reviewer policy,
-- which treats a null peer_id as "not the reviewer's own attempt".

drop policy "attempts_insert_peers" on public.attempts;
drop policy "attempts_update_peer" on public.attempts;
drop policy "attempts_update_reviewer" on public.attempts;

create policy "attempts_insert_peers" on public.attempts
  for insert to authenticated
  with check (
    team_id in (select private.my_team_ids())
    and kind = 'peer'
    and peer_id = (select auth.uid())
    and result = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and not private.is_task_claimant(task_id)
  );

create policy "attempts_update_peer" on public.attempts
  for update to authenticated
  using (
    kind = 'peer'
    and peer_id = (select auth.uid())
    and result in ('pending', 'failed')
  )
  with check (
    kind = 'peer'
    and peer_id = (select auth.uid())
    and result = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and team_id in (select private.my_team_ids())
  );

create policy "attempts_update_reviewer" on public.attempts
  for update to authenticated
  using (
    result = 'pending'
    and (kind = 'deputy' or peer_id <> (select auth.uid()))
    and (private.is_task_claimant(task_id) or private.is_team_owner(team_id))
  )
  with check (
    (kind = 'deputy' or peer_id <> (select auth.uid()))
    and result in ('passed', 'failed')
    and reviewed_by = (select auth.uid())
    and reviewed_at is not null
    and (private.is_task_claimant(task_id) or private.is_team_owner(team_id))
  );

-- A deputy pass is the owner's certification of the model's answers. It must
-- not close a teammate's live lock, which exists so one person can finish
-- their own shadow check.
drop trigger attempts_release_lock_on_pass on public.attempts;

create trigger attempts_release_lock_on_pass
  after update on public.attempts
  for each row
  when (
    new.result = 'passed'
    and old.result is distinct from 'passed'
    and new.kind = 'peer'
  )
  execute function private.release_lock_on_pass();

-- Counted scope: one passed deputy on the duty adds 1, never more, and only
-- once it has been reviewed. A pending or failed deputy adds nothing. Peer
-- passes are unchanged, and the claimant's own peer attempt still does not
-- count.
create or replace function private.task_bus_factor(p_task_id bigint, p_at timestamptz default null)
returns integer
language sql
stable
set search_path = ''
as $$
  select 1
    + (
      select count(distinct a.peer_id)::integer
      from public.attempts a
      join public.tasks t on t.id = a.task_id
      where a.task_id = p_task_id
        and a.kind = 'peer'
        and a.result = 'passed'
        and a.peer_id <> t.owner_id
        and a.reviewed_at <= coalesce(p_at, now())
    )
    + (
      select case
        when exists (
          select 1
          from public.attempts a
          where a.task_id = p_task_id
            and a.kind = 'deputy'
            and a.result = 'passed'
            and a.reviewed_at <= coalesce(p_at, now())
        ) then 1
        else 0
      end
    )
$$;

-- public.record_deputy_attempt: the only write path for a deputy row. The
-- caller must own a spent draft reservation, belong to the check's team, and
-- must not already have a pending or passed deputy on that check. A failed
-- row is re-opened as pending with the new answers.
create function public.record_deputy_attempt(
  p_draft_id bigint,
  p_check_id bigint,
  p_answer_1 text,
  p_answer_2 text,
  p_answer_3 text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_task_id bigint;
  v_team_id bigint;
  v_existing_id bigint;
  v_existing_result text;
  v_id bigint;
begin
  if v_uid is null then
    raise exception 'Sign in before recording a deputy attempt.' using errcode = '28000';
  end if;

  if not exists (
    select 1
    from public.ai_drafts d
    where d.id = p_draft_id
      and d.user_id = v_uid
      and d.state = 'spent'
  ) then
    raise exception 'That draft reservation is not a spent draft of yours.' using errcode = '42501';
  end if;

  select c.task_id, c.team_id
  into v_task_id, v_team_id
  from public.shadow_checks c
  where c.id = p_check_id
    and c.team_id in (select private.my_team_ids());

  if not found then
    raise exception 'You are not a member of that team, or that check does not exist.'
      using errcode = '42501';
  end if;

  if char_length(btrim(p_answer_1)) not between 1 and 2000
    or char_length(btrim(p_answer_2)) not between 1 and 2000
    or char_length(btrim(p_answer_3)) not between 1 and 2000 then
    raise exception 'Each deputy answer must be 1 to 2000 characters.' using errcode = '22023';
  end if;

  select a.id, a.result
  into v_existing_id, v_existing_result
  from public.attempts a
  where a.check_id = p_check_id
    and a.kind = 'deputy';

  if v_existing_result in ('pending', 'passed') then
    raise exception 'A deputy attempt is already pending or passed for that check.'
      using errcode = '23505';
  end if;

  if v_existing_id is not null then
    update public.attempts
    set answer_1 = btrim(p_answer_1),
        answer_2 = btrim(p_answer_2),
        answer_3 = btrim(p_answer_3),
        result = 'pending',
        reviewed_by = null,
        reviewed_at = null,
        updated_at = now()
    where id = v_existing_id
    returning id into v_id;
  else
    insert into public.attempts (
      check_id, task_id, team_id, peer_id, kind,
      answer_1, answer_2, answer_3, result
    ) values (
      p_check_id, v_task_id, v_team_id, null, 'deputy',
      btrim(p_answer_1), btrim(p_answer_2), btrim(p_answer_3), 'pending'
    )
    returning id into v_id;
  end if;

  return (
    select jsonb_build_object(
      'id', a.id,
      'kind', a.kind,
      'check_id', a.check_id,
      'task_id', a.task_id,
      'team_id', a.team_id,
      'peer_id', a.peer_id,
      'answer_1', a.answer_1,
      'answer_2', a.answer_2,
      'answer_3', a.answer_3,
      'result', a.result,
      'reviewed_by', a.reviewed_by,
      'reviewed_at', a.reviewed_at
    )
    from public.attempts a
    where a.id = v_id
  );
end;
$$;

revoke all on function public.record_deputy_attempt(bigint, bigint, text, text, text) from public, anon;
grant execute on function public.record_deputy_attempt(bigint, bigint, text, text, text) to authenticated;

-- public.team_radar now returns each attempt's kind and a deputy state on
-- every heatmap row: passed, pending, failed, or none when no deputy has run.
-- It still runs as the caller, so RLS applies.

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
            'kind', a.kind,
            'peer_id', a.peer_id,
            'peer_name', case
              when a.kind = 'deputy' then 'Deputy'
              else coalesce((
                select nullif(btrim(pm.display_name), '')
                from public.team_members pm
                where pm.team_id = a.team_id and pm.user_id = a.peer_id
              ), 'Member')
            end,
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
      'deputy', s.deputy,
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
        select case
          when bool_or(a.result = 'passed') then 'passed'
          when bool_or(a.result = 'pending') then 'pending'
          when bool_or(a.result = 'failed') then 'failed'
          else 'none'
        end
        from public.attempts a
        where a.task_id = t.id
          and a.kind = 'deputy'
      ), 'none') as deputy,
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

