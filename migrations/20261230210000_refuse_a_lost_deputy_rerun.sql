-- A second rerun of a failed deputy must not overwrite the first. The update
-- waits on the row lock, then matches only a row that is still failed, so the
-- later call finds nothing and refuses instead of replacing the answers.
create or replace function public.record_deputy_attempt(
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
      and result = 'failed'
    returning id into v_id;
    if v_id is null then
      raise exception 'A deputy attempt is already pending or passed for that check.'
        using errcode = '23505';
    end if;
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
