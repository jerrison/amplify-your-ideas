-- Demo data for Bus Factor Radar: one property-management team with three
-- critical duties, one passed shadow check, one attempt waiting for review and
-- one duty with no check yet.
--
-- Run it after creating the three demo users (see README):
--   aws amplifygen3 local backend seed
--   aws amplifygen3 backend seed --env preview
--
-- Seeds run with no signed-in user, so every owner column is set explicitly.
-- Re-running the seed adds nothing twice.

do $$
declare
  v_demo text := (select id from auth."user" where email = 'demo@busfactor.example');
  v_maya text := (select id from auth."user" where email = 'maya@busfactor.example');
  v_jordan text := (select id from auth."user" where email = 'jordan@busfactor.example');
  v_team bigint;
  v_task1 bigint;
  v_task2 bigint;
  v_task3 bigint;
  v_check1 bigint;
  v_check2 bigint;
begin
  if v_demo is null or v_maya is null or v_jordan is null then
    raise notice 'Demo seed skipped: create demo@, maya@ and jordan@busfactor.example first.';
    return;
  end if;

  select id into v_team from public.teams where join_code = 'DEMO42';
  if v_team is null then
    insert into public.teams (owner_id, name, description, join_code)
    values (
      v_demo,
      'Riverside Property Management',
      'Twelve-person property management office: leasing, trust account, work orders.',
      'DEMO42'
    )
    returning id into v_team;
  end if;

  insert into public.team_members (team_id, user_id, role, display_name) values
    (v_team, v_demo, 'owner', 'Dana Ruiz'),
    (v_team, v_maya, 'member', 'Maya Patel'),
    (v_team, v_jordan, 'member', 'Jordan Lee')
  on conflict (team_id, user_id) do nothing;

  select id into v_task1
  from public.tasks
  where team_id = v_team and title = 'Run month-end owner statements';
  if v_task1 is null then
    insert into public.tasks (team_id, owner_id, title, notes)
    values (
      v_team,
      v_demo,
      'Run month-end owner statements',
      'Export owner statements from the property system, check the trust account balance, and email every owner by the 5th of the month. Flag any owner whose reserve is below $500.'
    )
    returning id into v_task1;
  end if;

  select id into v_task2
  from public.tasks
  where team_id = v_team and title = 'Reconcile the trust account';
  if v_task2 is null then
    insert into public.tasks (team_id, owner_id, title, notes)
    values (
      v_team,
      v_maya,
      'Reconcile the trust account',
      'Match the trust account feed to the ledger on the 28th, chase any unmatched deposit with the bank, and get the broker to sign off before month end.'
    )
    returning id into v_task2;
  end if;

  select id into v_task3
  from public.tasks
  where team_id = v_team and title = 'File work orders for the west buildings';
  if v_task3 is null then
    insert into public.tasks (team_id, owner_id, title, notes)
    values (
      v_team,
      v_jordan,
      'File work orders for the west buildings',
      'Log work orders for buildings 1 to 4 in the property system. Mark no heat or no water as urgent and call the on-call vendor the same day.'
    )
    returning id into v_task3;
  end if;

  select id into v_check1 from public.shadow_checks where task_id = v_task1;
  if v_check1 is null then
    insert into public.shadow_checks
      (task_id, team_id, question_1, question_2, question_3, source, created_by)
    values (
      v_task1,
      v_team,
      'Where do you export the owner statements from, and when are they due?',
      'Which account do you check before sending, and what balance gets flagged?',
      'What do you tell an owner who asks about a charge on their statement?',
      'manual',
      v_demo
    )
    returning id into v_check1;
  end if;

  select id into v_check2 from public.shadow_checks where task_id = v_task2;
  if v_check2 is null then
    insert into public.shadow_checks
      (task_id, team_id, question_1, question_2, question_3, source, created_by)
    values (
      v_task2,
      v_team,
      'Which feed do you match against the ledger, and on what day?',
      'What do you do with a deposit that does not match?',
      'Who signs off before month end?',
      'manual',
      v_maya
    )
    returning id into v_check2;
  end if;

  insert into public.attempts
    (check_id, task_id, team_id, peer_id, answer_1, answer_2, answer_3, result,
     reviewed_by, reviewed_at, created_at, updated_at)
  values (
    v_check1,
    v_task1,
    v_team,
    v_maya,
    'Property system reports, by the 5th of the month.',
    'The trust account balance; flag owners below $500 in reserve.',
    'Point to the ledger line and copy Dana on the reply.',
    'passed',
    v_demo,
    now() - interval '1 day',
    now() - interval '2 days',
    now() - interval '1 day'
  )
  on conflict (check_id, peer_id) do nothing;

  insert into public.attempts
    (check_id, task_id, team_id, peer_id, answer_1, answer_2, answer_3, result,
     created_at, updated_at)
  values (
    v_check1,
    v_task1,
    v_team,
    v_jordan,
    'From the reports menu in the property system.',
    'I would check the operating account first.',
    'Tell them to call the office.',
    'pending',
    now() - interval '6 hours',
    now() - interval '6 hours'
  )
  on conflict (check_id, peer_id) do nothing;
end;
$$;
