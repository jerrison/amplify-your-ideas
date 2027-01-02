-- Demo data for Bus Factor Radar: one property-management team of twelve,
-- twenty-four critical duties, and a coverage sprint that started two days ago.
--
-- Run it after creating the twelve demo users (see README):
--   aws amplifygen3 local backend seed
--   aws amplifygen3 backend seed --env production --region us-east-2
--
-- Seeds run with no signed-in user, so every owner column is set explicitly.
-- The seed skips with a notice when a demo user is missing.
--
-- Every visitor to the public demo signs in to the same account, so re-running
-- this file is also the demo's reset: it restores each row the seed owns and
-- deletes everything else a visitor left on the demo team or the demo accounts,
-- their other teams included. The sprint, task and attempt timestamps are
-- counted from the team's sprint start, so a re-run reads the same "before" and
-- "now". The two live locks are stamped with now().

do $$
declare
  v_users jsonb := '{}'::jsonb;
  v_user_ids text[] := '{}';
  v_tasks bigint[] := '{}';
  v_attempt_ids bigint[] := '{}';
  v_sprint timestamptz;
  v_team bigint;
  v_user_id text;
  v_task_id bigint;
  v_check_id bigint;
  v_attempt_id bigint;
  v_owner_id text;
  v_before integer := 0;
  v_during integer := 0;
  v_created_at timestamptz;
  v_reviewed_at timestamptz;
  r record;
begin
  for r in
    select * from (values
      ('dana', 'demo@busfactor.example', 'Dana Ruiz', 'owner'),
      ('maya', 'maya@busfactor.example', 'Maya Patel', 'member'),
      ('jordan', 'jordan@busfactor.example', 'Jordan Lee', 'member'),
      ('alex', 'alex@busfactor.example', 'Alex Rivera', 'member'),
      ('priya', 'priya@busfactor.example', 'Priya Nair', 'member'),
      ('sam', 'sam@busfactor.example', 'Sam Okafor', 'member'),
      ('elena', 'elena@busfactor.example', 'Elena Brooks', 'member'),
      ('marcus', 'marcus@busfactor.example', 'Marcus Chen', 'member'),
      ('hannah', 'hannah@busfactor.example', 'Hannah Kim', 'member'),
      ('omar', 'omar@busfactor.example', 'Omar Haddad', 'member'),
      ('tessa', 'tessa@busfactor.example', 'Tessa Nguyen', 'member'),
      ('liam', 'liam@busfactor.example', 'Liam Byrne', 'member')
    ) as m(member_key, email, display_name, role)
  loop
    select u.id into v_user_id from auth."user" u where u.email = r.email;
    if v_user_id is null then
      raise notice 'Demo seed skipped: create the twelve demo users first (missing %).', r.email;
      return;
    end if;
    v_users := v_users || jsonb_build_object(r.member_key, v_user_id);
    v_user_ids := array_append(v_user_ids, v_user_id);
  end loop;

  select id into v_team from public.teams where join_code = 'DEMO42';
  if v_team is null then
    insert into public.teams (owner_id, name, description, join_code)
    values (
      v_users->>'dana',
      'Riverside Property Management',
      'Twelve-person property management office: leasing, trust account, work orders.',
      'DEMO42'
    )
    returning id into v_team;
  else
    update public.teams
    set owner_id = v_users->>'dana',
        name = 'Riverside Property Management',
        description = 'Twelve-person property management office: leasing, trust account, work orders.'
    where id = v_team;
  end if;

  -- The dashboard lists every team the demo account is on, so a team one
  -- visitor started or joined would greet the next one.
  delete from public.teams where owner_id = any (v_user_ids) and id <> v_team;
  delete from public.team_members where user_id = any (v_user_ids) and team_id <> v_team;

  -- The sprint keeps the start it already has; only the first run sets it.
  update public.teams
  set sprint_started_at = now() - interval '2 days'
  where id = v_team and sprint_started_at is null
  returning sprint_started_at into v_sprint;
  if v_sprint is null then
    select sprint_started_at into v_sprint from public.teams where id = v_team;
  end if;

  for r in
    select * from (values
      (1, 'dana', 'Dana Ruiz', 'owner'),
      (2, 'maya', 'Maya Patel', 'member'),
      (3, 'jordan', 'Jordan Lee', 'member'),
      (4, 'alex', 'Alex Rivera', 'member'),
      (5, 'priya', 'Priya Nair', 'member'),
      (6, 'sam', 'Sam Okafor', 'member'),
      (7, 'elena', 'Elena Brooks', 'member'),
      (8, 'marcus', 'Marcus Chen', 'member'),
      (9, 'hannah', 'Hannah Kim', 'member'),
      (10, 'omar', 'Omar Haddad', 'member'),
      (11, 'tessa', 'Tessa Nguyen', 'member'),
      (12, 'liam', 'Liam Byrne', 'member')
    ) as m(ord, member_key, display_name, role)
  loop
    insert into public.team_members (team_id, user_id, role, display_name, joined_at)
    values (
      v_team,
      v_users->>r.member_key,
      r.role,
      r.display_name,
      v_sprint - interval '30 days' + (r.ord * interval '1 hour')
    )
    on conflict (team_id, user_id) do update
      set role = excluded.role,
          display_name = excluded.display_name,
          joined_at = excluded.joined_at;
  end loop;

  -- The demo account can read the join code, so a visitor can bring in another
  -- account, and each extra member shows on the heatmap.
  delete from public.team_members
  where team_id = v_team
    and user_id <> all (v_user_ids);

  -- Twenty-four duties, two for each member. A duty with no questions has no
  -- shadow check yet.
  for r in
    select * from (values
      (1, 'dana', 'Run month-end owner statements',
       'Export owner statements from the property system, check the trust account balance, and email every owner by the 5th of the month. Flag any owner whose reserve is below $500.',
       'Where do you export the owner statements from, and when are they due?',
       'Which account do you check before sending, and what balance gets flagged?',
       'What do you tell an owner who asks about a charge on their statement?'),
      (2, 'maya', 'Reconcile the trust account',
       'Match the trust account feed to the ledger on the 28th, chase any unmatched deposit with the bank, and get the broker to sign off before month end.',
       'Which feed do you match against the ledger, and on what day?',
       'What do you do with a deposit that does not match?',
       'Who signs off before month end?'),
      (3, 'priya', 'Collect rent and post payments',
       'Post rent receipts from the lockbox file first and the resident portal second each morning, code card payments as CP, and hold any payment with no unit number until the resident confirms it.',
       'Which files do you post each morning, and in what order?',
       'Which ledger code goes on a card payment?',
       'What do you do with a payment that has no unit number?'),
      (4, 'alex', 'Screen and approve rental applications',
       'Run credit, income and eviction checks on every application in that order, require income of three times the rent, and send the approval or denial letter the same day. The manager signs every denial.',
       'Which checks do you run on an application, and in what order?',
       'What income multiple do you require?',
       'Who signs a denial letter?'),
      (5, 'jordan', 'File work orders for the west buildings',
       'Log work orders for buildings 1 to 4 in the property system. Mark no heat or no water as urgent and call the on-call vendor the same day.',
       'Where do you log a work order, and which buildings do you cover?',
       'What makes a work order urgent?',
       'Who do you call, and how fast?'),
      (6, 'marcus', 'Issue security deposit refunds',
       'Mail the deposit refund within 21 days of move-out, minus itemized deductions that each carry a photo. The tenant gets the itemized list with the refund.',
       'How many days do you have to send a refund?',
       'What must every deduction carry?',
       'What does the tenant get with the refund?'),
      (7, 'sam', 'Process vendor invoices and payments',
       'Match each vendor invoice to its purchase order and work order, get the manager to approve anything over $500, and run the payment batch every Thursday.',
       'What do you match an invoice against before paying it?',
       'Who approves an invoice over $500?',
       'When does the payment batch run?'),
      (8, 'hannah', 'Schedule move-in and move-out inspections',
       'Book the inspection within three days of notice, walk the unit with the move-out checklist, and upload the signed report and photos to the unit file the same day.',
       'How soon after notice do you book the inspection?',
       'What do you walk the unit with?',
       'Where does the signed report go, and when?'),
      (9, 'tessa', 'Run the eviction filing process',
       'Serve the three-day cure-or-quit notice first, file with the court if the tenant does not pay, and email the hearing date to the attorney the same day it arrives.',
       'What notice goes first, and how many days does it give?',
       'What do you do if the tenant does not pay in time?',
       'Who gets the hearing date, and when?'),
      (10, 'dana', 'File the annual trust account report',
       'Reconcile the trust account to the penny on December 31, export the year of ledger entries, and file the state report with the broker signature by March 15.',
       'Which date do you reconcile the trust account to?',
       'Who signs the report before it is filed?',
       'When is the filing due?'),
      (11, 'omar', 'Coordinate emergency maintenance calls',
       'Take the after-hours call and dispatch the on-call vendor using the severity guide. A resident with no heat gets a portable heater and a plumber within two hours. Log the ticket before the next morning stand-up.',
       'How do you decide which vendor to send?',
       'What do you do for a resident with no heat?',
       'When do you log the ticket?'),
      (12, 'liam', 'Handle fair housing complaints',
       'Log every complaint the day it arrives, acknowledge it in writing, and send the facts to the compliance officer. Tell the accused employee only that a matter is under review.',
       'What do you do the day a complaint arrives?',
       'Who gets the facts?',
       'What do you tell the accused employee?'),
      (13, 'maya', 'Prepare the annual operating budget',
       'Roll up each building rent roll and expenses, hold a reserve of two months of expenses and a 5% contingency, and send the draft to the owners board two weeks before the vote.',
       'Where do the income and expense numbers come from?',
       'How much goes into the reserve and the contingency?',
       'When does the board see the draft?'),
      (14, 'elena', 'Renew vendor and insurance contracts',
       'Collect a current certificate of insurance and a W-9 from every vendor, compare the renewal terms to the terms from last year, and get the owner signature before the policy expiry date.',
       'What do you collect from every vendor before renewal?',
       'What do you compare the renewal terms to?',
       'What must happen before the policy expiry date?'),
      (15, 'priya', 'Audit rent rolls against leases',
       'Compare the rent, deposit and end date of every lease to the rent roll each quarter, and give the leasing manager a list of the differences to fix.',
       'How often do you compare the leases to the rent roll?',
       'Which three fields do you check on every lease?',
       'Who fixes a difference?'),
      (16, 'alex', 'Coordinate unit turns between tenants',
       'Order the scope from the move-out inspection, schedule the vendors in the order clean, paint, floor, and walk the finished unit before the new lease starts.',
       'Where does the turn scope come from?',
       'In what order do the vendors go?',
       'When do you walk the finished unit?'),
      (17, 'sam', 'Send delinquency notices and set up payment plans',
       'Send the late notice on the 6th, call the resident on the 10th, and offer a three-month payment plan that the manager approves in writing.',
       'When does the late notice go out, and when do you call?',
       'What plan can you offer, and who approves it?',
       'Where is the approval recorded?'),
      (18, 'hannah', 'Handle utility billing and transfers',
       'Transfer gas, electric and water into the resident name on the lease start date, take a final meter reading, and bill the resident for any days that overlap.',
       'What do you do on the lease start date?',
       'What do you read before the transfer?',
       'Who pays for days that overlap?'),
      (19, 'omar', 'Maintain the spare key and lockbox log',
       'Sign out every spare key and lockbox code by name and unit, check the log each Friday, and change a lockbox code the day someone leaves the team or a unit turns.',
       'What do you write down when a key leaves the cabinet?',
       'How often do you check the log?',
       'When must a lockbox code change?'),
      (20, 'tessa', 'Run the resident portal and send notices',
       'Post every building notice to the portal and email the same notice the same day. Update the portal contact list whenever a lease starts or ends, and check it against the leases before sending.',
       'Where does a building notice go, and when?',
       'How does the contact list stay current?',
       'What do you check before sending the email copy?'),
      (21, 'marcus', 'Submit property tax and insurance renewals',
       'Pay the county tax bill from the operating account by the December 10 due date, and send the insurance renewal to the lender at least ten days before the policy lapses.',
       'When is the county tax bill due?',
       'How early does the lender get the insurance renewal?',
       'Which account pays the tax bill?'),
      (22, 'liam', 'Manage the HOA and condo board liaison',
       'Send the board the monthly management report by the 5th, attend the board meeting, and put the maintenance requests of the building to the board in writing.',
       'What does the board receive, and by when?',
       'How do building maintenance requests reach the board?',
       'Who attends the board meeting?'),
      (23, 'elena', 'Prepare and sign lease renewals',
       'Offer the renewal 60 days before the lease ends, apply the increase the owner approved, and get both signatures before the old lease ends.',
       'How early do you offer a renewal?',
       'Where does the rent increase come from?',
       'When must both signatures be on the renewal?'),
      (24, 'jordan', 'Onboard new vendors and collect W-9s',
       'Collect the W-9, the certificate of insurance and the signed vendor agreement before the first work order, and add the vendor to the payment system the same day.',
       null, null, null)
    ) as d(ord, owner_key, title, notes, question_1, question_2, question_3)
  loop
    v_created_at := v_sprint - interval '20 days' + (r.ord * interval '1 hour');
    select id into v_task_id
    from public.tasks
    where team_id = v_team and title = r.title
    order by id
    limit 1;
    if v_task_id is null then
      insert into public.tasks (team_id, owner_id, title, notes, created_at)
      values (
        v_team,
        v_users->>r.owner_key,
        r.title,
        r.notes,
        v_created_at
      )
      returning id into v_task_id;
    else
      update public.tasks
      set owner_id = v_users->>r.owner_key,
          notes = r.notes,
          created_at = v_created_at
      where id = v_task_id;
    end if;
    v_tasks := array_append(v_tasks, v_task_id);

    if r.question_1 is not null then
      insert into public.shadow_checks
        (task_id, team_id, question_1, question_2, question_3, source, created_by, created_at, updated_at)
      values (
        v_task_id,
        v_team,
        r.question_1,
        r.question_2,
        r.question_3,
        'manual',
        v_users->>r.owner_key,
        v_created_at,
        v_created_at
      )
      on conflict (task_id) do update
        set question_1 = excluded.question_1,
            question_2 = excluded.question_2,
            question_3 = excluded.question_3,
            source = excluded.source,
            created_by = excluded.created_by,
            created_at = excluded.created_at,
            updated_at = excluded.updated_at;
    else
      delete from public.shadow_checks where task_id = v_task_id;
    end if;
  end loop;

  -- A duty a visitor added or renamed goes with its check, attempts and locks.
  delete from public.tasks
  where team_id = v_team
    and id <> all (v_tasks);

  -- Passes. A pass "before" the sprint was reviewed before the sprint started
  -- and is what the baseline counts; a pass "during" the sprint is the progress
  -- the scoreboard shows. The duty's claimant reviews every attempt.
  for r in
    select * from (values
      (1, 'maya', 'before',
       'Property system reports, by the 5th of the month.',
       'The trust account balance; flag owners below $500 in reserve.',
       'Point to the ledger line and copy Dana on the reply.'),
      (1, 'jordan', 'before',
       'From the reports menu in the property system; they go out by the 5th.',
       'I check the trust account balance and flag any reserve under $500.',
       'I pull the ledger line for the charge and copy Dana on the reply.'),
      (2, 'dana', 'before',
       'The trust account bank feed, matched to the ledger on the 28th.',
       'I chase the unmatched deposit with the bank until it clears.',
       'The broker signs off before month end.'),
      (2, 'jordan', 'before',
       'The trust account feed, on the 28th of each month.',
       'I call the bank about the deposit and keep it on the list until it matches.',
       'The broker signs off.'),
      (3, 'elena', 'before',
       'The lockbox file first, then the resident portal receipts.',
       'CP.',
       'I hold it and call the resident to confirm the unit.'),
      (3, 'sam', 'before',
       'Lockbox file first, portal second.',
       'The CP code.',
       'I call the resident for the unit before posting it.'),
      (4, 'hannah', 'before',
       'Credit, then income, then the eviction check.',
       'Three times the rent.',
       'The manager signs every denial letter.'),
      (4, 'tessa', 'before',
       'Credit first, income second, eviction history third.',
       'Income of three times the monthly rent.',
       'The manager signs it.'),
      (5, 'alex', 'before',
       'In the property system, for buildings 1 to 4.',
       'No heat or no water.',
       'The on-call vendor, the same day.'),
      (5, 'dana', 'during',
       'I log it in the property system; the west buildings are 1 to 4.',
       'No heat or no water makes it urgent.',
       'I call the on-call vendor that day.'),
      (6, 'omar', 'before',
       '21 days from move-out.',
       'A photo.',
       'The itemized list of deductions.'),
      (6, 'hannah', 'during',
       'Within 21 days of move-out.',
       'A photo for each deduction.',
       'The itemized list of what was deducted.'),
      (7, 'liam', 'before',
       'Its purchase order and the work order.',
       'The manager approves anything over $500.',
       'Every Thursday.'),
      (7, 'alex', 'during',
       'The purchase order and the matching work order.',
       'The manager, for anything over $500.',
       'The payment batch runs on Thursday.'),
      (8, 'tessa', 'before',
       'Within three days of the notice.',
       'The move-out checklist.',
       'The unit file, the same day.'),
      (8, 'jordan', 'during',
       'Within three days of notice.',
       'The move-out checklist.',
       'The unit file, on the day of the walk.'),
      (9, 'dana', 'before',
       'The three-day cure-or-quit notice.',
       'I file with the court.',
       'The attorney, the day the hearing date arrives.'),
      (9, 'marcus', 'during',
       'A three-day cure-or-quit notice.',
       'I file with the court.',
       'I email the attorney the same day.'),
      (10, 'sam', 'before',
       'December 31, to the penny.',
       'The broker.',
       'March 15.'),
      (10, 'priya', 'during',
       'December 31.',
       'The broker signs it.',
       'By March 15.'),
      (11, 'priya', 'during',
       'The severity guide tells me which on-call vendor to send.',
       'A portable heater and a plumber within two hours.',
       'Before the next morning stand-up.'),
      (11, 'sam', 'during',
       'I go by the severity guide for the on-call vendor.',
       'A portable heater now and a plumber within two hours.',
       'Before stand-up the next morning.'),
      (12, 'dana', 'during',
       'I log it and acknowledge it in writing the same day.',
       'The compliance officer gets the facts.',
       'Only that a matter is under review.'),
      (12, 'elena', 'during',
       'Log it that day and acknowledge it in writing.',
       'The compliance officer.',
       'That a matter is under review, nothing more.'),
      (13, 'omar', 'during',
       'The rent roll and the expenses of each building.',
       'Two months of expenses in reserve and a 5% contingency.',
       'Two weeks before the vote.'),
      (13, 'tessa', 'during',
       'From the rent roll and expenses of each building.',
       'A reserve of two months of expenses plus 5% contingency.',
       'Two weeks before the board votes.'),
      (14, 'jordan', 'during',
       'A current certificate of insurance and a W-9.',
       'The terms from last year.',
       'The owner signs before the policy expires.'),
      (14, 'marcus', 'during',
       'The certificate of insurance and the W-9.',
       'The terms from last year.',
       'The owner signature, before the expiry date.'),
      (15, 'hannah', 'during',
       'Every quarter.',
       'Rent, deposit and end date.',
       'The leasing manager.'),
      (15, 'liam', 'during',
       'Quarterly.',
       'The rent, the deposit and the end date.',
       'The leasing manager gets the list to fix.'),
      (16, 'maya', 'during',
       'From the move-out inspection.',
       'Clean, then paint, then floor.',
       'Before the new lease starts.'),
      (16, 'omar', 'during',
       'The move-out inspection sets the scope.',
       'Clean, paint, floor.',
       'Before the new lease begins.'),
      (17, 'dana', 'during',
       'The late notice on the 6th and the call on the 10th.',
       'A three-month plan that the manager approves.',
       'In writing.'),
      (18, 'omar', 'during',
       'Transfer gas, electric and water into the resident name.',
       'A final meter reading.',
       'The resident pays for the overlap.'),
      (19, 'elena', 'during',
       'The name and the unit.',
       'Every Friday.',
       'The day someone leaves the team or a unit turns.'),
      (19, 'marcus', 'waiting',
       'I write down who took it and for which unit.',
       'Each Friday.',
       'When a unit turns or someone leaves the team.'),
      (20, 'priya', 'during',
       'To the portal, with the email copy the same day.',
       'It is updated when a lease starts or ends.',
       'That the contact list matches the current leases.')
    ) as p(duty, peer_key, timing, answer_1, answer_2, answer_3)
  loop
    v_task_id := v_tasks[r.duty];
    select id into v_check_id from public.shadow_checks where task_id = v_task_id;
    select owner_id into v_owner_id from public.tasks where id = v_task_id;

    if r.timing = 'before' then
      v_reviewed_at := v_sprint - interval '21 hours' - (v_before * interval '5 hours');
      v_created_at := v_reviewed_at - interval '2 hours';
      v_before := v_before + 1;
    elsif r.timing = 'during' then
      v_reviewed_at := v_sprint + interval '4 hours' + (v_during * interval '2 hours');
      v_created_at := v_reviewed_at - interval '2 hours';
      v_during := v_during + 1;
    else
      v_reviewed_at := null;
      v_created_at := v_sprint + interval '45 hours';
    end if;

    insert into public.attempts
      (check_id, task_id, team_id, peer_id, answer_1, answer_2, answer_3, result,
       reviewed_by, reviewed_at, created_at, updated_at)
    values (
      v_check_id,
      v_task_id,
      v_team,
      v_users->>r.peer_key,
      r.answer_1,
      r.answer_2,
      r.answer_3,
      case when r.timing = 'waiting' then 'pending' else 'passed' end,
      case when r.timing = 'waiting' then null else v_owner_id end,
      v_reviewed_at,
      v_created_at,
      v_created_at
    )
    on conflict (check_id, peer_id) do update
      set answer_1 = excluded.answer_1,
          answer_2 = excluded.answer_2,
          answer_3 = excluded.answer_3,
          result = excluded.result,
          reviewed_by = excluded.reviewed_by,
          reviewed_at = excluded.reviewed_at,
          created_at = excluded.created_at,
          updated_at = excluded.updated_at
    returning id into v_attempt_id;
    v_attempt_ids := array_append(v_attempt_ids, v_attempt_id);
  end loop;

  -- The seed has no deputy attempt, so this clears every one of them too.
  delete from public.attempts
  where team_id = v_team
    and id <> all (v_attempt_ids);

  -- Restoring the attempts above can fire the trigger that closes a lock on a
  -- pass, so the locks are rebuilt after them.
  delete from public.duty_locks where team_id = v_team;

  -- Two duties are locked right now: the holders are about to answer.
  for r in
    select * from (values
      (22, 'maya', 3),
      (23, 'jordan', 1)
    ) as l(duty, holder_key, hours_ago)
  loop
    insert into public.duty_locks (task_id, team_id, holder_id, created_at)
    values (
      v_tasks[r.duty],
      v_team,
      v_users->>r.holder_key,
      now() - make_interval(hours => r.hours_ago)
    );
  end loop;

  -- Every visitor spends the demo account's one daily model-call budget.
  delete from public.ai_drafts
  where user_id = any (v_user_ids);
end;
$$;
