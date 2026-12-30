// Row-level security and score check for Bus Factor Radar through the Amplify
// Data API.
//
// Run it against the local stack or a preview deployment, never production:
//   AMPLIFY_BACKEND_URL=<url> AMPLIFY_BACKEND_PUBLISHABLE_KEY=<key> \
//     CHECK_RLS_PASSWORD="$(openssl rand -base64 18)" node scripts/check-rls.mjs
//
// It signs up four throwaway users (A owns the team, B and C join it, D stays
// outside), exercises the policies, the security-definer functions and the
// bus-factor score as A, B, C, D and signed out, deletes the test team it
// created, and prints the test user emails to delete with the CLI afterwards:
//   aws amplifygen3 local backend user delete --email <email> --yes
//   aws amplifygen3 backend user delete --env preview --region us-east-1 --email <email> --yes

import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";

const password = process.env.CHECK_RLS_PASSWORD;
if (!password) {
  console.error("Set CHECK_RLS_PASSWORD to a throwaway test password.");
  process.exit(2);
}

const stamp = Date.now();
const emails = {
  a: `check-rls-a-${stamp}@example.com`,
  b: `check-rls-b-${stamp}@example.com`,
  c: `check-rls-c-${stamp}@example.com`,
  d: `check-rls-d-${stamp}@example.com`,
  e: `check-rls-e-${stamp}@example.com`,
};
const failures = [];

function check(name, ok, detail = "") {
  if (ok) {
    console.log(`ok   ${name}`);
  } else {
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
    failures.push(name);
  }
}

function errorText(error) {
  if (!error) return "";
  return `${error.code ?? "no-code"} ${error.message ?? ""}`.trim();
}

// The Data API answers a refused write with 409 WRITE_CONFLICT and keeps 42501
// for a missing grant or a refused policy check.
const REFUSAL_CODES = new Set(["42501", "WRITE_CONFLICT"]);
function isRefusal(error) {
  return REFUSAL_CODES.has(error?.code ?? "");
}

async function signUpUser(tag, email) {
  const backend = createClientFromEnv();
  const signUp = await backend.auth.signUp.email({
    email,
    password,
    name: `Radar Check ${tag.toUpperCase()}`,
  });
  if (signUp.error) throw new Error(`sign-up ${tag}: ${errorText(signUp.error)}`);
  const signIn = await backend.auth.signIn.email({ email, password });
  if (signIn.error) throw new Error(`sign-in ${tag}: ${errorText(signIn.error)}`);
  const session = await backend.auth.getSession();
  const id = session.data.session?.user?.id;
  if (!id) throw new Error(`no signed-in user id for ${tag}`);
  return { backend, id };
}

function taskById(radar, taskId) {
  return (radar?.tasks ?? []).find((task) => Number(task.id) === Number(taskId)) ?? null;
}

let a;
let b;
let c;
let d;
let teamId = null;
let cleanupOk = false;

try {
  a = await signUpUser("a", emails.a);
  b = await signUpUser("b", emails.b);
  c = await signUpUser("c", emails.c);
  d = await signUpUser("d", emails.d);
  const anon = createClientFromEnv();
  console.log(`test user: ${emails.a}`);
  console.log(`test user: ${emails.b}`);
  console.log(`test user: ${emails.c}`);
  console.log(`test user: ${emails.d}`);

  // A creates the team through the security-definer function.
  const created = await a.backend.rpc("create_team", {
    name: "RLS check team",
    description: "Created by scripts/check-rls.mjs",
  });
  teamId = created.error ? null : Number(created.data);
  check("create_team returns a team id", !created.error && Number.isFinite(teamId), errorText(created.error));
  if (!teamId) throw new Error("cannot continue without a team");

  const ownerRead = await a.backend
    .from("teams")
    .select("id, owner_id, name")
    .eq("id", teamId)
    .single();
  check(
    "owner reads the team row without the join code column",
    !ownerRead.error && ownerRead.data?.owner_id === a.id && ownerRead.data?.name === "RLS check team",
    errorText(ownerRead.error) || JSON.stringify(ownerRead.data),
  );
  // join_code is not in the select grant on teams: nobody reads it directly,
  // the owner gets it from my_radar() and team_radar().
  const ownerSecret = await a.backend.from("teams").select("join_code").eq("id", teamId);
  check(
    "direct select of teams.join_code is refused with 42501, even for the owner",
    ownerSecret.error?.code === "42501",
    errorText(ownerSecret.error) || JSON.stringify(ownerSecret.data),
  );
  const ownerCards = await a.backend.rpc("my_radar");
  const code = Array.isArray(ownerCards.data)
    ? (ownerCards.data.find((card) => Number(card?.team?.id) === teamId)?.team?.join_code ?? "")
    : "";
  check(
    "owner reads the six-character join code through my_radar",
    !ownerCards.error && /^[A-Z2-9]{6}$/.test(code),
    errorText(ownerCards.error) || JSON.stringify(ownerCards.data),
  );

  const ownerMember = await a.backend
    .from("team_members")
    .select("role")
    .eq("team_id", teamId)
    .eq("user_id", a.id)
    .single();
  check("owner is an owner member", !ownerMember.error && ownerMember.data?.role === "owner");

  // Signed-out caller: no anon grant, no anon execute.
  const anonRead = await anon.from("teams").select("id");
  check("signed-out read is refused with 42501", anonRead.error?.code === "42501", errorText(anonRead.error));
  for (const [name, call] of [
    ["create_team", () => anon.rpc("create_team", { name: "Anon team" })],
    ["join_team", () => anon.rpc("join_team", { code })],
    ["my_radar", () => anon.rpc("my_radar")],
    ["team_radar", () => anon.rpc("team_radar", { p_team_id: teamId })],
    ["claim_ai_draft", () => anon.rpc("claim_ai_draft")],
    ["confirm_ai_draft", () => anon.rpc("confirm_ai_draft", { p_id: 1 })],
    ["claim_duty", () => anon.rpc("claim_duty", { p_task_id: 1 })],
    ["release_duty", () => anon.rpc("release_duty", { p_task_id: 1 })],
    ["start_sprint", () => anon.rpc("start_sprint", { p_team_id: teamId })],
    ["record_deputy_attempt", () => anon.rpc("record_deputy_attempt", { p_draft_id: 1, p_check_id: 1, p_answer_1: "a", p_answer_2: "b", p_answer_3: "c" })],
  ]) {
    const result = await call();
    check(`signed-out ${name} is refused with 42501`, result.error?.code === "42501", errorText(result.error));
  }

  // D is signed in but not a member: sees nothing and cannot write anything.
  const dRead = await d.backend.from("teams").select("id").eq("id", teamId);
  check("non-member reads no team", !dRead.error && (dRead.data ?? []).length === 0, errorText(dRead.error));
  const dMembers = await d.backend.from("team_members").select("user_id").eq("team_id", teamId);
  check("non-member reads no members", !dMembers.error && (dMembers.data ?? []).length === 0, errorText(dMembers.error));
  const dRadar = await d.backend.rpc("team_radar", { p_team_id: teamId });
  check("non-member team_radar is refused", Boolean(dRadar.error), "call was allowed");
  const dMyRadar = await d.backend.rpc("my_radar");
  check(
    "non-member my_radar is empty",
    !dMyRadar.error && Array.isArray(dMyRadar.data) && dMyRadar.data.length === 0,
    errorText(dMyRadar.error) || JSON.stringify(dMyRadar.data),
  );
  const dTask = await d.backend
    .from("tasks")
    .insert({ team_id: teamId, title: "Non-member duty" })
    .select("id");
  check("non-member cannot insert a task", isRefusal(dTask.error), errorText(dTask.error));
  const dTeam = await d.backend
    .from("teams")
    .insert({ name: "Direct team", join_code: "ABCDEF" })
    .select("id");
  check("no direct insert grant on teams", dTeam.error?.code === "42501", errorText(dTeam.error));
  const dMember = await d.backend
    .from("team_members")
    .insert({ team_id: teamId, user_id: d.id, role: "member" })
    .select("user_id");
  check("no direct insert grant on team_members", dMember.error?.code === "42501", errorText(dMember.error));

  // B joins by code.
  const wrongCode = await b.backend.rpc("join_team", { code: "ZZZZZZ" });
  check("join_team refuses an unknown code with P0002", wrongCode.error?.code === "P0002", errorText(wrongCode.error));
  const joined = await b.backend.rpc("join_team", { code: code.toLowerCase() });
  check("join_team adds B with the code in any case", !joined.error && Number(joined.data) === teamId, errorText(joined.error));
  const joinedAgain = await b.backend.rpc("join_team", { code });
  check("join_team is idempotent", !joinedAgain.error && Number(joinedAgain.data) === teamId, errorText(joinedAgain.error));
  const memberSecret = await b.backend.from("teams").select("join_code").eq("id", teamId);
  check(
    "member's direct select of teams.join_code is refused with 42501",
    memberSecret.error?.code === "42501",
    errorText(memberSecret.error) || JSON.stringify(memberSecret.data),
  );

  // Two claims: task 1 by A, task 2 by B.
  const task1 = await a.backend
    .from("tasks")
    .insert({ team_id: teamId, title: "Run month-end statements", notes: "Export, check the trust account, email owners." })
    .select("id, owner_id")
    .single();
  const task1Id = task1.data?.id;
  check("member inserts a claim with themselves as owner", !task1.error && task1.data?.owner_id === a.id, errorText(task1.error) || JSON.stringify(task1.data));
  const task2 = await b.backend
    .from("tasks")
    .insert({ team_id: teamId, title: "Reconcile the trust account" })
    .select("id, owner_id")
    .single();
  const task2Id = task2.data?.id;
  check("second member inserts their own claim", !task2.error && task2.data?.owner_id === b.id, errorText(task2.error) || JSON.stringify(task2.data));
  if (!task1Id || !task2Id) throw new Error("cannot continue without tasks");

  const claimForOther = await a.backend
    .from("tasks")
    .insert({ team_id: teamId, title: "Claimed for B", owner_id: b.id })
    .select("id");
  check("no member can claim a task for someone else", Boolean(claimForOther.error), "insert was allowed");

  // The radar starts red: two duties, both single points of failure.
  const radarStart = await a.backend.rpc("team_radar", { p_team_id: teamId });
  const start = radarStart.data;
  check(
    "owner radar: join code visible, goal 2, bus factor 1, two single points of failure",
    !radarStart.error &&
      start?.team?.join_code === code &&
      start?.summary?.tasks === 2 &&
      start?.summary?.members === 2 &&
      start?.summary?.goal === 2 &&
      start?.summary?.bus_factor === 1 &&
      start?.summary?.at_risk === 2 &&
      start?.summary?.covered === 0 &&
      start?.summary?.coverage_percent === 0,
    errorText(radarStart.error) || JSON.stringify(start?.summary),
  );
  const radarAsB = await b.backend.rpc("team_radar", { p_team_id: teamId });
  check(
    "member radar hides the join code",
    !radarAsB.error && radarAsB.data?.team?.join_code === null && radarAsB.data?.summary?.tasks === 2,
    errorText(radarAsB.error) || JSON.stringify(radarAsB.data?.team),
  );
  const myRadarB = await b.backend.rpc("my_radar");
  check(
    "my_radar lists the team for B without the join code",
    !myRadarB.error &&
      Array.isArray(myRadarB.data) &&
      myRadarB.data.length === 1 &&
      myRadarB.data[0]?.team?.join_code === null &&
      myRadarB.data[0]?.summary?.at_risk === 2,
    errorText(myRadarB.error) || JSON.stringify(myRadarB.data),
  );

  // Only the claimant writes the shadow check.
  const bCheck = await b.backend
    .from("shadow_checks")
    .insert({ task_id: task1Id, team_id: teamId, question_1: "Where is the export?", question_2: "What do you check?", question_3: "Who gets the email?" })
    .select("id");
  check("non-claimant cannot write a shadow check", isRefusal(bCheck.error), errorText(bCheck.error));
  const check1 = await a.backend
    .from("shadow_checks")
    .insert({
      task_id: task1Id,
      team_id: teamId,
      question_1: "Where do you export the owner statements?",
      question_2: "Which account do you check before sending?",
      question_3: "What do you tell an owner who asks about a charge?",
    })
    .select("id, created_by, source")
    .single();
  const check1Id = check1.data?.id;
  check(
    "claimant writes the shadow check",
    !check1.error && check1.data?.created_by === a.id && check1.data?.source === "manual",
    errorText(check1.error) || JSON.stringify(check1.data),
  );
  if (!check1Id) throw new Error("cannot continue without a shadow check");
  const secondCheck = await a.backend
    .from("shadow_checks")
    .insert({ task_id: task1Id, team_id: teamId, question_1: "Another question?", question_2: "Another question?", question_3: "Another question?" })
    .select("id");
  check("one shadow check per task", isRefusal(secondCheck.error), errorText(secondCheck.error));
  const bEditCheck = await b.backend
    .from("shadow_checks")
    .update({ question_1: "Edited by B" })
    .eq("id", check1Id)
    .select("id");
  check("non-claimant cannot edit the shadow check", !bEditCheck.error && (bEditCheck.data ?? []).length === 0, errorText(bEditCheck.error));
  const bReadCheck = await b.backend.from("shadow_checks").select("id").eq("id", check1Id);
  check("member reads the shadow check", !bReadCheck.error && (bReadCheck.data ?? []).length === 1, errorText(bReadCheck.error));

  // Attempts: a peer submits, never the claimant, never pre-approved.
  const selfAttempt = await a.backend
    .from("attempts")
    .insert({ check_id: check1Id, task_id: task1Id, team_id: teamId, answer_1: "a", answer_2: "b", answer_3: "c" })
    .select("id");
  check("claimant cannot attempt their own task", isRefusal(selfAttempt.error), errorText(selfAttempt.error));
  const passedInsert = await b.backend
    .from("attempts")
    .insert({ check_id: check1Id, task_id: task1Id, team_id: teamId, answer_1: "a", answer_2: "b", answer_3: "c", result: "passed" })
    .select("id");
  check("no insert grant on attempts.result", passedInsert.error?.code === "42501", errorText(passedInsert.error));
  const attempt1 = await b.backend
    .from("attempts")
    .insert({
      check_id: check1Id,
      task_id: task1Id,
      team_id: teamId,
      answer_1: "Property system reports",
      answer_2: "The trust account",
      answer_3: "Point to the ledger line",
    })
    .select("id, peer_id, result, reviewed_by")
    .single();
  const attempt1Id = attempt1.data?.id;
  check(
    "peer submits an attempt that starts pending",
    !attempt1.error && attempt1.data?.peer_id === b.id && attempt1.data?.result === "pending" && attempt1.data?.reviewed_by === null,
    errorText(attempt1.error) || JSON.stringify(attempt1.data),
  );
  if (!attempt1Id) throw new Error("cannot continue without an attempt");
  const duplicate = await b.backend
    .from("attempts")
    .insert({ check_id: check1Id, task_id: task1Id, team_id: teamId, answer_1: "a", answer_2: "b", answer_3: "c" })
    .select("id");
  check("one attempt per peer per check", isRefusal(duplicate.error), errorText(duplicate.error));
  const dAttempt = await d.backend
    .from("attempts")
    .insert({ check_id: check1Id, task_id: task1Id, team_id: teamId, answer_1: "a", answer_2: "b", answer_3: "c" })
    .select("id");
  check("non-member cannot attempt", isRefusal(dAttempt.error), errorText(dAttempt.error));

  const selfPass = await b.backend
    .from("attempts")
    .update({ result: "passed", reviewed_by: b.id, reviewed_at: new Date().toISOString() })
    .eq("id", attempt1Id)
    .select("id");
  check("peer cannot mark their own attempt passed", isRefusal(selfPass.error) || (selfPass.data ?? []).length === 0, errorText(selfPass.error));

  const reviewed = await a.backend
    .from("attempts")
    .update({ result: "passed", reviewed_by: a.id, reviewed_at: new Date().toISOString() })
    .eq("id", attempt1Id)
    .select("result, reviewed_by");
  check(
    "claimant marks the attempt passed",
    !reviewed.error && reviewed.data?.[0]?.result === "passed" && reviewed.data?.[0]?.reviewed_by === a.id,
    errorText(reviewed.error),
  );

  const reReview = await a.backend
    .from("attempts")
    .update({ result: "failed", reviewed_by: a.id, reviewed_at: new Date().toISOString() })
    .eq("id", attempt1Id)
    .select("id");
  check("a reviewed attempt cannot be re-reviewed", !reReview.error && (reReview.data ?? []).length === 0, errorText(reReview.error));
  const editPassed = await b.backend
    .from("attempts")
    .update({ answer_1: "Changed after passing" })
    .eq("id", attempt1Id)
    .select("id");
  check("peer cannot edit a passed attempt", !editPassed.error && (editPassed.data ?? []).length === 0, errorText(editPassed.error));

  // The pass moves the score: task 1 is covered (goal 2), task 2 is still red.
  const radarAfterPass = await a.backend.rpc("team_radar", { p_team_id: teamId });
  const afterPass = radarAfterPass.data;
  const t1 = taskById(afterPass, task1Id);
  check(
    "a passed shadow check raises task 1 to bus factor 2",
    !radarAfterPass.error && t1?.bus_factor === 2 && t1?.attempts?.[0]?.result === "passed",
    errorText(radarAfterPass.error) || JSON.stringify(t1?.bus_factor),
  );
  check(
    "summary after one pass: bus factor 1, one single point, one covered, 50% coverage",
    afterPass?.summary?.bus_factor === 1 &&
      afterPass?.summary?.at_risk === 1 &&
      afterPass?.summary?.thin === 0 &&
      afterPass?.summary?.covered === 1 &&
      afterPass?.summary?.coverage_percent === 50,
    JSON.stringify(afterPass?.summary),
  );
  const heat1 = (afterPass?.heatmap ?? []).find((row) => Number(row.task_id) === Number(task1Id));
  const stateOf = (row, userId) => (row?.cells ?? []).find((cell) => cell.user_id === userId)?.state;
  check(
    "heatmap marks the claimant as owner and the peer as verified",
    stateOf(heat1, a.id) === "owner" && stateOf(heat1, b.id) === "verified",
    JSON.stringify(heat1?.cells),
  );

  // Failed attempt, then a resubmission: a failed attempt can go back to pending.
  const check2 = await b.backend
    .from("shadow_checks")
    .insert({ task_id: task2Id, team_id: teamId, question_1: "Which feed?", question_2: "What is the cutoff?", question_3: "Who signs off?" })
    .select("id")
    .single();
  const check2Id = check2.data?.id;
  check("claimant writes a second check", !check2.error && typeof check2Id === "number", errorText(check2.error));
  const attempt2 = await a.backend
    .from("attempts")
    .insert({ check_id: check2Id, task_id: task2Id, team_id: teamId, answer_1: "The operating feed", answer_2: "The 20th", answer_3: "Nobody" })
    .select("id")
    .single();
  const attempt2Id = attempt2.data?.id;
  check("team owner can attempt another member's task", !attempt2.error && typeof attempt2Id === "number", errorText(attempt2.error));
  const failed = await b.backend
    .from("attempts")
    .update({ result: "failed", reviewed_by: b.id, reviewed_at: new Date().toISOString() })
    .eq("id", attempt2Id)
    .select("result");
  check("claimant marks the attempt not passed", !failed.error && failed.data?.[0]?.result === "failed", errorText(failed.error));
  const failedHeat = await b.backend.rpc("team_radar", { p_team_id: teamId });
  const heat2 = (failedHeat.data?.heatmap ?? []).find((row) => Number(row.task_id) === Number(task2Id));
  check("heatmap shows a failed attempt as not passed", stateOf(heat2, a.id) === "failed", JSON.stringify(heat2?.cells));
  const resubmit = await a.backend
    .from("attempts")
    .update({
      answer_1: "The trust account feed",
      answer_2: "The 28th",
      answer_3: "The broker",
      result: "pending",
      reviewed_by: null,
      reviewed_at: null,
    })
    .eq("id", attempt2Id)
    .select("result, reviewed_by");
  check(
    "peer resubmits a failed attempt as pending",
    !resubmit.error && resubmit.data?.[0]?.result === "pending" && resubmit.data?.[0]?.reviewed_by === null,
    errorText(resubmit.error),
  );

  // A team owner who is also the peer cannot review their own attempt.
  const task3 = await b.backend
    .from("tasks")
    .insert({ team_id: teamId, title: "File work orders" })
    .select("id")
    .single();
  const task3Id = task3.data?.id;
  const check3 = await b.backend
    .from("shadow_checks")
    .insert({ task_id: task3Id, team_id: teamId, question_1: "Which buildings?", question_2: "Which system?", question_3: "What is urgent?" })
    .select("id")
    .single();
  const check3Id = check3.data?.id;
  const attempt3 = await a.backend
    .from("attempts")
    .insert({ check_id: check3Id, task_id: task3Id, team_id: teamId, answer_1: "West", answer_2: "Property system", answer_3: "No heat" })
    .select("id")
    .single();
  const attempt3Id = attempt3.data?.id;
  const selfReviewAsOwner = await a.backend
    .from("attempts")
    .update({ result: "passed", reviewed_by: a.id, reviewed_at: new Date().toISOString() })
    .eq("id", attempt3Id)
    .select("id");
  check(
    "team owner cannot review their own attempt",
    isRefusal(selfReviewAsOwner.error) || (selfReviewAsOwner.data ?? []).length === 0,
    errorText(selfReviewAsOwner.error),
  );
  const claimantReview = await b.backend
    .from("attempts")
    .update({ result: "passed", reviewed_by: b.id, reviewed_at: new Date().toISOString() })
    .eq("id", attempt3Id)
    .select("result");
  check("claimant reviews an attempt by the team owner", !claimantReview.error && claimantReview.data?.[0]?.result === "passed", errorText(claimantReview.error));
  const passedTask2 = await b.backend
    .from("attempts")
    .update({ result: "passed", reviewed_by: b.id, reviewed_at: new Date().toISOString() })
    .eq("id", attempt2Id)
    .select("result");
  check("claimant passes the resubmitted attempt", !passedTask2.error && passedTask2.data?.[0]?.result === "passed", errorText(passedTask2.error));

  const radarFull = await b.backend.rpc("team_radar", { p_team_id: teamId });
  const full = radarFull.data;
  check(
    "all three duties covered: team bus factor 2, 100% coverage",
    full?.summary?.tasks === 3 &&
      full?.summary?.bus_factor === 2 &&
      full?.summary?.at_risk === 0 &&
      full?.summary?.covered === 3 &&
      full?.summary?.coverage_percent === 100,
    errorText(radarFull.error) || JSON.stringify(full?.summary),
  );

  // C joins, so the goal of three people per duty applies from here on.
  const cJoined = await c.backend.rpc("join_team", { code });
  check("a third member joins with the code", !cJoined.error && Number(cJoined.data) === teamId, errorText(cJoined.error));

  // Duty locks: one live lock per duty, and only claim_duty, release_duty and
  // a pass write the table.
  const task4 = await a.backend
    .from("tasks")
    .insert({ team_id: teamId, title: "Coordinate emergency maintenance", notes: "Dispatch the on-call vendor and log the ticket." })
    .select("id, owner_id")
    .single();
  const task4Id = task4.data?.id;
  check("owner adds a fourth duty", !task4.error && task4.data?.owner_id === a.id, errorText(task4.error));
  const check4 = await a.backend
    .from("shadow_checks")
    .insert({ task_id: task4Id, team_id: teamId, question_1: "Which vendor do you send?", question_2: "What do you log?", question_3: "By when?" })
    .select("id")
    .single();
  const check4Id = check4.data?.id;
  if (!task4Id || !check4Id) throw new Error("cannot continue without the fourth duty and its check");

  const radarNoLock = await a.backend.rpc("team_radar", { p_team_id: teamId });
  const t4Free = taskById(radarNoLock.data, task4Id);
  check(
    "team_radar reports no lock and no sprint before either exists",
    !radarNoLock.error && t4Free?.lock === null && radarNoLock.data?.sprint?.started_at === null && radarNoLock.data?.sprint?.before === null,
    errorText(radarNoLock.error) || JSON.stringify({ lock: t4Free?.lock, sprint: radarNoLock.data?.sprint }),
  );

  const dClaim = await d.backend.rpc("claim_duty", { p_task_id: task4Id });
  check("non-member cannot claim a duty", dClaim.error?.code === "42501", errorText(dClaim.error) || JSON.stringify(dClaim.data));
  const ownerClaim = await a.backend.rpc("claim_duty", { p_task_id: task4Id });
  check("the duty's claimant cannot claim their own duty", ownerClaim.error?.code === "42501", errorText(ownerClaim.error) || JSON.stringify(ownerClaim.data));
  const claimMissing = await b.backend.rpc("claim_duty", { p_task_id: 987654321 });
  check("claiming a duty that does not exist is refused with P0002", claimMissing.error?.code === "P0002", errorText(claimMissing.error));

  const directLock = await b.backend
    .from("duty_locks")
    .insert({ task_id: task4Id, team_id: teamId, holder_id: b.id })
    .select("id");
  check("no direct insert grant on duty_locks", directLock.error?.code === "42501", errorText(directLock.error));

  const bClaim = await b.backend.rpc("claim_duty", { p_task_id: task4Id });
  const bLockId = bClaim.data;
  check("a member claims a duty and gets the lock id", !bClaim.error && typeof bLockId === "number", errorText(bClaim.error) || JSON.stringify(bClaim.data));
  const cClaim = await c.backend.rpc("claim_duty", { p_task_id: task4Id });
  check("a second live lock on the same duty is refused", !cClaim.error && cClaim.data === null, errorText(cClaim.error) || JSON.stringify(cClaim.data));
  const liveLocks = await b.backend
    .from("duty_locks")
    .select("id, holder_id, released_at")
    .eq("task_id", task4Id);
  check(
    "the duty has one live lock row, held by the first member",
    !liveLocks.error && (liveLocks.data ?? []).length === 1 && liveLocks.data[0].holder_id === b.id && liveLocks.data[0].released_at === null,
    errorText(liveLocks.error) || JSON.stringify(liveLocks.data),
  );
  const dLocks = await d.backend.from("duty_locks").select("id").eq("team_id", teamId);
  check("non-member reads no locks", !dLocks.error && (dLocks.data ?? []).length === 0, errorText(dLocks.error));
  const radarLocked = await a.backend.rpc("team_radar", { p_team_id: teamId });
  const t4Locked = taskById(radarLocked.data, task4Id);
  check(
    "team_radar names the live lock holder",
    !radarLocked.error && t4Locked?.lock?.holder_id === b.id && t4Locked?.lock?.holder_name === "Radar Check B",
    errorText(radarLocked.error) || JSON.stringify(t4Locked?.lock),
  );
  const directLockUpdate = await a.backend
    .from("duty_locks")
    .update({ released_at: new Date().toISOString(), released_by: a.id, outcome: "released" })
    .eq("id", bLockId)
    .select("id");
  check("no direct update grant on duty_locks", directLockUpdate.error?.code === "42501", errorText(directLockUpdate.error));
  const directLockDelete = await a.backend.from("duty_locks").delete().eq("id", bLockId).select("id");
  check("no direct delete grant on duty_locks", directLockDelete.error?.code === "42501", errorText(directLockDelete.error));

  const cRelease = await c.backend.rpc("release_duty", { p_task_id: task4Id });
  check(
    "a member who is not the holder, the claimant or the team owner cannot release the lock",
    cRelease.error?.code === "42501",
    errorText(cRelease.error) || JSON.stringify(cRelease.data),
  );
  const bRelease = await b.backend.rpc("release_duty", { p_task_id: task4Id });
  const bReleased = await b.backend.from("duty_locks").select("outcome, released_by, released_at").eq("id", bLockId).single();
  check(
    "the holder releases their own lock, recorded as released",
    !bRelease.error && bRelease.data === true && bReleased.data?.outcome === "released" && bReleased.data?.released_by === b.id && bReleased.data?.released_at !== null,
    errorText(bRelease.error) || JSON.stringify(bReleased.data),
  );
  const releaseAgain = await b.backend.rpc("release_duty", { p_task_id: task4Id });
  check("releasing a duty with no live lock returns false", !releaseAgain.error && releaseAgain.data === false, errorText(releaseAgain.error));

  const cClaim2 = await c.backend.rpc("claim_duty", { p_task_id: task4Id });
  const cLockId = cClaim2.data;
  check("another member claims the duty once the lock is free", !cClaim2.error && typeof cLockId === "number", errorText(cClaim2.error) || JSON.stringify(cClaim2.data));
  const claimantRelease = await a.backend.rpc("release_duty", { p_task_id: task4Id });
  const cReleased = await a.backend.from("duty_locks").select("outcome, released_by, released_at").eq("id", cLockId).single();
  check(
    "the duty's claimant releases another member's lock, recorded as owner_released",
    !claimantRelease.error && claimantRelease.data === true && cReleased.data?.outcome === "owner_released" && cReleased.data?.released_by === a.id && cReleased.data?.released_at !== null,
    errorText(claimantRelease.error) || JSON.stringify(cReleased.data),
  );
  // task2 is claimed by B, so A releases here as the team owner alone.
  const cClaimTask2 = await c.backend.rpc("claim_duty", { p_task_id: task2Id });
  const cTask2LockId = cClaimTask2.data;
  check("a member claims another member's duty", !cClaimTask2.error && typeof cTask2LockId === "number", errorText(cClaimTask2.error) || JSON.stringify(cClaimTask2.data));
  const ownerRelease = await a.backend.rpc("release_duty", { p_task_id: task2Id });
  const ownerReleased = await a.backend.from("duty_locks").select("outcome, released_by, released_at").eq("id", cTask2LockId).single();
  check(
    "the team owner who is not the duty's claimant releases a member's lock, recorded as owner_released",
    !ownerRelease.error && ownerRelease.data === true && ownerReleased.data?.outcome === "owner_released" && ownerReleased.data?.released_by === a.id && ownerReleased.data?.released_at !== null,
    errorText(ownerRelease.error) || JSON.stringify(ownerReleased.data),
  );
  const bClaim2 = await b.backend.rpc("claim_duty", { p_task_id: task4Id });
  const bLock2Id = bClaim2.data;
  check("the first member claims the duty again", !bClaim2.error && typeof bLock2Id === "number", errorText(bClaim2.error) || JSON.stringify(bClaim2.data));

  // Sprint: only the owner starts one, and the baseline counts only the passes
  // reviewed by the start.
  const cSprint = await c.backend.rpc("start_sprint", { p_team_id: teamId });
  check("a member who is not the team owner cannot start a sprint", cSprint.error?.code === "42501", errorText(cSprint.error) || JSON.stringify(cSprint.data));
  const dSprint = await d.backend.rpc("start_sprint", { p_team_id: teamId });
  check("a non-member cannot start a sprint", dSprint.error?.code === "42501", errorText(dSprint.error) || JSON.stringify(dSprint.data));
  const directSprint = await a.backend
    .from("teams")
    .update({ sprint_started_at: new Date().toISOString() })
    .eq("id", teamId)
    .select("id");
  check("no direct update grant on teams.sprint_started_at", Boolean(directSprint.error), "update was allowed");
  const aSprint = await a.backend.rpc("start_sprint", { p_team_id: teamId });
  const startedAt = aSprint.data;
  check("the team owner starts the sprint", !aSprint.error && typeof startedAt === "string" && !Number.isNaN(Date.parse(startedAt)), errorText(aSprint.error) || JSON.stringify(startedAt));
  const aSprintAgain = await a.backend.rpc("start_sprint", { p_team_id: teamId });
  check("a second start keeps the first start", !aSprintAgain.error && aSprintAgain.data === startedAt, errorText(aSprintAgain.error) || JSON.stringify(aSprintAgain.data));
  const radarSprint = await a.backend.rpc("team_radar", { p_team_id: teamId });
  const started = radarSprint.data;
  check(
    "team_radar returns the sprint start and the summary as it read then: one single point, three thin, none covered",
    !radarSprint.error &&
      started?.sprint?.started_at === startedAt &&
      started?.sprint?.before?.tasks === 4 &&
      started?.sprint?.before?.members === 3 &&
      started?.sprint?.before?.goal === 3 &&
      started?.sprint?.before?.bus_factor === 1 &&
      started?.sprint?.before?.at_risk === 1 &&
      started?.sprint?.before?.thin === 3 &&
      started?.sprint?.before?.covered === 0 &&
      started?.sprint?.before?.coverage_percent === 38 &&
      started?.summary?.at_risk === 1,
    errorText(radarSprint.error) || JSON.stringify(started?.sprint),
  );

  // The lock holder answers and the claimant passes: the duty leaves the single
  // points, the "before" stays where it was, and the pass closes the lock.
  const attempt4 = await b.backend
    .from("attempts")
    .insert({
      check_id: check4Id,
      task_id: task4Id,
      team_id: teamId,
      answer_1: "The on-call vendor",
      answer_2: "The ticket",
      answer_3: "Before the next morning",
    })
    .select("id")
    .single();
  const passed4 = await a.backend
    .from("attempts")
    .update({ result: "passed", reviewed_by: a.id, reviewed_at: "2000-01-01T00:00:00.000Z" })
    .eq("id", attempt4.data?.id)
    .select("result, reviewed_at");
  const reviewed4At = passed4.data?.[0]?.reviewed_at ? Date.parse(passed4.data[0].reviewed_at) : NaN;
  check(
    "a backdated review time from the caller is replaced by the database time",
    !passed4.error && passed4.data?.[0]?.result === "passed" && Number.isFinite(reviewed4At) && Math.abs(Date.now() - reviewed4At) < 120000,
    errorText(passed4.error) || JSON.stringify(passed4.data),
  );
  const passedLock = await a.backend.from("duty_locks").select("outcome, released_by, released_at").eq("id", bLock2Id).single();
  check(
    "a pass releases the live lock as passed, with the reviewer as the releaser",
    !passed4.error && passed4.data?.[0]?.result === "passed" && passedLock.data?.outcome === "passed" && passedLock.data?.released_by === a.id && passedLock.data?.released_at !== null,
    errorText(passed4.error) || JSON.stringify(passedLock.data),
  );
  const radarAfterSprintPass = await a.backend.rpc("team_radar", { p_team_id: teamId });
  const afterSprintPass = radarAfterSprintPass.data;
  check(
    "a pass reviewed now moves the summary and leaves the sprint's before as it was",
    !radarAfterSprintPass.error &&
      afterSprintPass?.summary?.at_risk === 0 &&
      afterSprintPass?.summary?.thin === 4 &&
      afterSprintPass?.summary?.covered === 0 &&
      afterSprintPass?.summary?.coverage_percent === 50 &&
      afterSprintPass?.sprint?.before?.at_risk === 1 &&
      afterSprintPass?.sprint?.before?.coverage_percent === 38 &&
      taskById(afterSprintPass, task4Id)?.lock === null,
    errorText(radarAfterSprintPass.error) || JSON.stringify({ summary: afterSprintPass?.summary, before: afterSprintPass?.sprint?.before }),
  );
  const bClaimAfterPass = await b.backend.rpc("claim_duty", { p_task_id: task4Id });
  check("a member who already passed cannot claim the duty", bClaimAfterPass.error?.code === "42501", errorText(bClaimAfterPass.error) || JSON.stringify(bClaimAfterPass.data));

  // A future-dated review time must not hide a pass from today's score.
  const futureAttempt = await c.backend
    .from("attempts")
    .insert({
      check_id: check4Id,
      task_id: task4Id,
      team_id: teamId,
      answer_1: "The on-call vendor",
      answer_2: "The ticket",
      answer_3: "Before the next morning",
    })
    .select("id")
    .single();
  const futureReview = await a.backend
    .from("attempts")
    .update({ result: "passed", reviewed_by: a.id, reviewed_at: "2999-01-01T00:00:00.000Z" })
    .eq("id", futureAttempt.data?.id)
    .select("result, reviewed_at");
  const futureReviewedAt = futureReview.data?.[0]?.reviewed_at ? Date.parse(futureReview.data[0].reviewed_at) : NaN;
  check(
    "a future-dated review time from the caller is replaced by the database time",
    !futureReview.error && futureReview.data?.[0]?.result === "passed" && Number.isFinite(futureReviewedAt) && Math.abs(Date.now() - futureReviewedAt) < 120000,
    errorText(futureReview.error) || JSON.stringify(futureReview.data),
  );
  const radarAfterFuture = await a.backend.rpc("team_radar", { p_team_id: teamId });
  check(
    "a pass reviewed now counts today rather than being withheld by a future-dated review time",
    !radarAfterFuture.error && taskById(radarAfterFuture.data, task4Id)?.bus_factor === 3 && radarAfterFuture.data?.summary?.covered === 1,
    errorText(radarAfterFuture.error) || JSON.stringify({ busFactor: taskById(radarAfterFuture.data, task4Id)?.bus_factor, summary: radarAfterFuture.data?.summary }),
  );

  // Counted deputy: no direct write, a non-member is refused, and a passed
  // deputy adds exactly 1. A pending or failed deputy adds 0. The goal stays
  // least(3, greatest(members, 2)), which is 3 for this three-member team.
  const deputyNotes = "Export the owner statements from the property system, check the trust account before sending, and email owners by the 5th. Tell an owner who asks about a charge to look at the ledger line.";
  const task5 = await a.backend
    .from("tasks")
    .insert({ team_id: teamId, title: "Deputy score duty", notes: deputyNotes })
    .select("id, owner_id")
    .single();
  const task5Id = task5.data?.id;
  check("owner adds a duty for the deputy score", !task5.error && task5.data?.owner_id === a.id, errorText(task5.error));
  const check5 = await a.backend
    .from("shadow_checks")
    .insert({
      task_id: task5Id,
      team_id: teamId,
      question_1: "Where do you export the owner statements?",
      question_2: "Which account do you check before sending?",
      question_3: "What do you tell an owner who asks about a charge?",
    })
    .select("id")
    .single();
  const check5Id = check5.data?.id;
  check("claimant writes the deputy duty's shadow check", !check5.error && typeof check5Id === "number", errorText(check5.error));
  if (!task5Id || !check5Id) throw new Error("cannot continue without the deputy duty");

  const directDeputy = await b.backend
    .from("attempts")
    .insert({
      check_id: check5Id,
      task_id: task5Id,
      team_id: teamId,
      kind: "deputy",
      peer_id: null,
      answer_1: "a",
      answer_2: "b",
      answer_3: "c",
    })
    .select("id");
  check("no direct insert of a deputy row", directDeputy.error?.code === "42501", errorText(directDeputy.error));
  const kindUpdate = await b.backend
    .from("attempts")
    .update({ kind: "deputy", peer_id: null })
    .eq("id", attempt1Id)
    .select("id");
  check(
    "no direct update that turns a peer row into a deputy row",
    kindUpdate.error?.code === "42501" || (!kindUpdate.error && (kindUpdate.data ?? []).length === 0),
    errorText(kindUpdate.error) || JSON.stringify(kindUpdate.data),
  );

  const dClaimDraft = await d.backend.rpc("claim_ai_draft");
  const dDraftId = dClaimDraft.data;
  check("non-member can reserve their own draft", !dClaimDraft.error && typeof dDraftId === "number", errorText(dClaimDraft.error));
  const dConfirm = await d.backend.rpc("confirm_ai_draft", { p_id: dDraftId });
  check("non-member can spend their own draft", !dConfirm.error && dConfirm.data === true, errorText(dConfirm.error) || JSON.stringify(dConfirm.data));
  const dDeputy = await d.backend.rpc("record_deputy_attempt", {
    p_draft_id: dDraftId,
    p_check_id: check5Id,
    p_answer_1: "Outside",
    p_answer_2: "Outside",
    p_answer_3: "Outside",
  });
  check("non-member cannot run the deputy", dDeputy.error?.code === "42501", errorText(dDeputy.error) || JSON.stringify(dDeputy.data));
  const deputyRowsAfterOutsider = await a.backend.from("attempts").select("id").eq("check_id", check5Id);
  check(
    "a refused non-member leaves no deputy row",
    !deputyRowsAfterOutsider.error && (deputyRowsAfterOutsider.data ?? []).length === 0,
    errorText(deputyRowsAfterOutsider.error) || JSON.stringify(deputyRowsAfterOutsider.data),
  );

  const beforeDeputy = await a.backend.rpc("team_radar", { p_team_id: teamId });
  const beforeScore = taskById(beforeDeputy.data, task5Id)?.bus_factor;
  const goalBefore = beforeDeputy.data?.summary?.goal;
  check("deputy duty starts at bus factor 1", beforeScore === 1, JSON.stringify(beforeScore));
  check("goal stays least(3, greatest(members, 2))", goalBefore === 3, JSON.stringify(beforeDeputy.data?.summary));
  const heatBefore = (beforeDeputy.data?.heatmap ?? []).find((row) => Number(row.task_id) === Number(task5Id));
  check("heatmap deputy column is Not run before a deputy answers", heatBefore?.deputy === "none", JSON.stringify(heatBefore?.deputy));

  const cDraft = await c.backend.rpc("claim_ai_draft");
  const cDraftId = cDraft.data;
  const cSpent = await c.backend.rpc("confirm_ai_draft", { p_id: cDraftId });
  check("member spends a draft before recording a deputy", !cSpent.error && cSpent.data === true, errorText(cSpent.error));
  const unspent = await c.backend.rpc("claim_ai_draft");
  const recordedUnspent = await c.backend.rpc("record_deputy_attempt", {
    p_draft_id: unspent.data,
    p_check_id: check5Id,
    p_answer_1: "Not spent",
    p_answer_2: "Not spent",
    p_answer_3: "Not spent",
  });
  check("an unspent reservation cannot record a deputy", recordedUnspent.error?.code === "42501", errorText(recordedUnspent.error) || JSON.stringify(recordedUnspent.data));
  const recorded = await c.backend.rpc("record_deputy_attempt", {
    p_draft_id: cDraftId,
    p_check_id: check5Id,
    p_answer_1: "The property system",
    p_answer_2: "The trust account",
    p_answer_3: "Point to the ledger line",
  });
  check(
    "a member records a pending deputy from a spent draft",
    !recorded.error && recorded.data?.kind === "deputy" && recorded.data?.result === "pending" && recorded.data?.peer_id === null,
    errorText(recorded.error) || JSON.stringify(recorded.data),
  );
  const deputyId = recorded.data?.id;
  const pendingRadar = await a.backend.rpc("team_radar", { p_team_id: teamId });
  const pendingHeat = (pendingRadar.data?.heatmap ?? []).find((row) => Number(row.task_id) === Number(task5Id));
  check(
    "a pending deputy adds 0 and the heatmap says waiting",
    taskById(pendingRadar.data, task5Id)?.bus_factor === 1 && pendingHeat?.deputy === "pending",
    JSON.stringify({ score: taskById(pendingRadar.data, task5Id)?.bus_factor, deputy: pendingHeat?.deputy }),
  );
  const memberReview = await c.backend
    .from("attempts")
    .update({ result: "passed", reviewed_by: c.id, reviewed_at: new Date().toISOString() })
    .eq("id", deputyId)
    .select("id");
  check(
    "a member who is not the claimant or team owner cannot review the deputy",
    !memberReview.error && (memberReview.data ?? []).length === 0,
    errorText(memberReview.error) || JSON.stringify(memberReview.data),
  );
  const failedDeputy = await a.backend
    .from("attempts")
    .update({ result: "failed", reviewed_by: a.id, reviewed_at: new Date().toISOString() })
    .eq("id", deputyId)
    .select("result");
  check("claimant marks the deputy not passed", !failedDeputy.error && failedDeputy.data?.[0]?.result === "failed", errorText(failedDeputy.error));
  const failedRadar = await a.backend.rpc("team_radar", { p_team_id: teamId });
  const failedDeputyHeat = (failedRadar.data?.heatmap ?? []).find((row) => Number(row.task_id) === Number(task5Id));
  check(
    "a failed deputy adds 0 and the heatmap says not passed",
    taskById(failedRadar.data, task5Id)?.bus_factor === 1 && failedDeputyHeat?.deputy === "failed",
    JSON.stringify({ score: taskById(failedRadar.data, task5Id)?.bus_factor, deputy: failedDeputyHeat?.deputy }),
  );
  const e = await signUpUser("e", emails.e);
  const eJoined = await e.backend.rpc("join_team", { code });
  if (eJoined.error) throw new Error(`race member: ${errorText(eJoined.error)}`);
  const raceDraftC = await c.backend.rpc("claim_ai_draft");
  await c.backend.rpc("confirm_ai_draft", { p_id: raceDraftC.data });
  const raceDraftE = await e.backend.rpc("claim_ai_draft");
  await e.backend.rpc("confirm_ai_draft", { p_id: raceDraftE.data });
  const [raceC, raceE] = await Promise.all([
    c.backend.rpc("record_deputy_attempt", {
      p_draft_id: raceDraftC.data,
      p_check_id: check5Id,
      p_answer_1: "First export",
      p_answer_2: "First account",
      p_answer_3: "First silence",
    }),
    e.backend.rpc("record_deputy_attempt", {
      p_draft_id: raceDraftE.data,
      p_check_id: check5Id,
      p_answer_1: "Second export",
      p_answer_2: "Second account",
      p_answer_3: "Second silence",
    }),
  ]);
  const raceWinner = raceC.error ? raceE : raceC;
  const raceLoser = raceC.error ? raceC : raceE;
  const raceStored = await a.backend
    .from("attempts")
    .select("answer_1, answer_2, answer_3, result")
    .eq("id", deputyId);
  const raceAnswers = raceStored.data?.[0];
  const raceSet = raceAnswers?.answer_1?.startsWith("First")
    ? "First"
    : raceAnswers?.answer_1?.startsWith("Second")
      ? "Second"
      : "";
  check(
    "one overlapping deputy rerun is stored and the other is refused",
    !raceWinner.error &&
      raceWinner.data?.result === "pending" &&
      raceLoser.error?.code === "WRITE_CONFLICT" &&
      raceSet !== "" &&
      raceAnswers?.answer_2?.startsWith(raceSet) &&
      raceAnswers?.answer_3?.startsWith(raceSet),
    JSON.stringify({
      winner: errorText(raceWinner.error) || raceWinner.data?.answer_1,
      loser: errorText(raceLoser.error) || raceLoser.data?.answer_1,
      stored: raceAnswers,
    }),
  );
  const failedAgain = await a.backend
    .from("attempts")
    .update({ result: "failed", reviewed_by: a.id, reviewed_at: new Date().toISOString() })
    .eq("id", deputyId)
    .select("result");
  check(
    "the raced deputy is marked not passed again so a later rerun can reopen it",
    !failedAgain.error && failedAgain.data?.[0]?.result === "failed",
    errorText(failedAgain.error),
  );
  const cDraftAgain = await c.backend.rpc("claim_ai_draft");
  await c.backend.rpc("confirm_ai_draft", { p_id: cDraftAgain.data });
  const reopened = await c.backend.rpc("record_deputy_attempt", {
    p_draft_id: cDraftAgain.data,
    p_check_id: check5Id,
    p_answer_1: "Property system reports",
    p_answer_2: "The trust account",
    p_answer_3: "The ledger line",
  });
  check(
    "a failed deputy is re-opened as pending with the new answers",
    !reopened.error && reopened.data?.id === deputyId && reopened.data?.result === "pending" && reopened.data?.answer_1 === "Property system reports",
    errorText(reopened.error) || JSON.stringify(reopened.data),
  );
  const passedDeputy = await a.backend
    .from("attempts")
    .update({ result: "passed", reviewed_by: a.id, reviewed_at: new Date().toISOString() })
    .eq("id", deputyId)
    .select("result, reviewed_by");
  check(
    "claimant passes the deputy",
    !passedDeputy.error && passedDeputy.data?.[0]?.result === "passed" && passedDeputy.data?.[0]?.reviewed_by === a.id,
    errorText(passedDeputy.error),
  );
  const passedRadar = await a.backend.rpc("team_radar", { p_team_id: teamId });
  const passedHeat = (passedRadar.data?.heatmap ?? []).find((row) => Number(row.task_id) === Number(task5Id));
  const deputyAttempt = taskById(passedRadar.data, task5Id)?.attempts?.find((row) => row.kind === "deputy");
  check(
    "a passed deputy adds exactly 1 when counted",
    taskById(passedRadar.data, task5Id)?.bus_factor === 2 && passedHeat?.deputy === "passed" && deputyAttempt?.peer_name === "Deputy",
    JSON.stringify({ score: taskById(passedRadar.data, task5Id)?.bus_factor, deputy: passedHeat?.deputy, name: deputyAttempt?.peer_name }),
  );
  check("passing a deputy does not change the goal", passedRadar.data?.summary?.goal === 3, JSON.stringify(passedRadar.data?.summary?.goal));
  const secondPass = await c.backend.rpc("record_deputy_attempt", {
    p_draft_id: cDraftId,
    p_check_id: check5Id,
    p_answer_1: "Again",
    p_answer_2: "Again",
    p_answer_3: "Again",
  });
  check(
    "a passed deputy cannot be recorded again",
    secondPass.error?.code === "WRITE_CONFLICT",
    errorText(secondPass.error) || JSON.stringify(secondPass.data),
  );
  const editDeputy = await c.backend
    .from("attempts")
    .update({ answer_1: "Edited by the member" })
    .eq("id", deputyId)
    .select("id");
  check(
    "a member cannot edit a deputy row directly",
    !editDeputy.error && (editDeputy.data ?? []).length === 0,
    errorText(editDeputy.error) || JSON.stringify(editDeputy.data),
  );

  // Task and team edits stay with their owners.
  const bEditTask = await b.backend
    .from("tasks")
    .update({ title: "Renamed by B" })
    .eq("id", task1Id)
    .select("id");
  check("non-claimant cannot edit a task", !bEditTask.error && (bEditTask.data ?? []).length === 0, errorText(bEditTask.error));
  const aEditTask = await a.backend
    .from("tasks")
    .update({ notes: "Export, check the trust account, email owners by the 5th." })
    .eq("id", task1Id)
    .select("id");
  check("claimant edits their task notes", !aEditTask.error && (aEditTask.data ?? []).length === 1, errorText(aEditTask.error));
  const bDeleteTask = await b.backend.from("tasks").delete().eq("id", task1Id).select("id");
  check("non-claimant cannot delete a task", !bDeleteTask.error && (bDeleteTask.data ?? []).length === 0, errorText(bDeleteTask.error));
  const bEditTeam = await b.backend
    .from("teams")
    .update({ name: "Renamed by B" })
    .eq("id", teamId)
    .select("id");
  check("non-owner cannot edit the team", !bEditTeam.error && (bEditTeam.data ?? []).length === 0, errorText(bEditTeam.error));
  const aEditTeam = await a.backend
    .from("teams")
    .update({ name: "RLS check team (renamed)" })
    .eq("id", teamId)
    .select("name");
  check("owner edits the team", !aEditTeam.error && aEditTeam.data?.[0]?.name === "RLS check team (renamed)", errorText(aEditTeam.error));
  const ownerChange = await a.backend
    .from("teams")
    .update({ owner_id: b.id })
    .eq("id", teamId)
    .select("id");
  check("owner cannot change the team owner_id", Boolean(ownerChange.error), "update was allowed");
  const ownerDeletesTask = await a.backend.from("tasks").delete().eq("id", task3Id).select("id");
  check("team owner deletes a member's task", !ownerDeletesTask.error && (ownerDeletesTask.data ?? []).length === 1, errorText(ownerDeletesTask.error));

  // AI draft budget: ten per user per 24 hours; the table is read-only to its
  // owner, a reservation the route does not confirm stops counting after two
  // minutes, and confirming a reservation makes it count for the day.
  const reserved = [];
  for (let i = 0; i < 10; i += 1) {
    const claim = await b.backend.rpc("claim_ai_draft");
    reserved.push(claim.error ? errorText(claim.error) : claim.data);
  }
  check(
    "claim_ai_draft reserves ten drafts and returns their ids",
    reserved.every((value) => typeof value === "number" && Number.isFinite(value)) &&
      new Set(reserved).size === 10,
    JSON.stringify(reserved),
  );
  const bDrafts = await b.backend.from("ai_drafts").select("id, state");
  check(
    "caller reads their own ten draft rows only",
    !bDrafts.error && (bDrafts.data ?? []).length === 10 && (bDrafts.data ?? []).every((row) => row.state === "reserved"),
    errorText(bDrafts.error) || JSON.stringify(bDrafts.data),
  );
  const aDrafts = await a.backend.from("ai_drafts").select("id");
  check("other users see no draft rows", !aDrafts.error && (aDrafts.data ?? []).length === 0, errorText(aDrafts.error));
  const eleventh = await b.backend.rpc("claim_ai_draft");
  check(
    "claim_ai_draft returns null for the eleventh draft in 24 hours",
    !eleventh.error && eleventh.data === null,
    errorText(eleventh.error) || JSON.stringify(eleventh.data),
  );
  const directDraft = await b.backend.from("ai_drafts").insert({ user_id: b.id }).select("id");
  check("no direct insert grant on ai_drafts", directDraft.error?.code === "42501", errorText(directDraft.error));
  const deleteDraft = await b.backend.from("ai_drafts").delete().eq("id", reserved[0]).select("id");
  check(
    "no caller can delete a draft row to reset the budget",
    Boolean(deleteDraft.error) || (deleteDraft.data ?? []).length === 0,
    errorText(deleteDraft.error) || JSON.stringify(deleteDraft.data),
  );
  const confirmed = await b.backend.rpc("confirm_ai_draft", { p_id: reserved[0] });
  check("confirm_ai_draft marks the caller's own reservation spent", !confirmed.error && confirmed.data === true, errorText(confirmed.error) || JSON.stringify(confirmed.data));
  const aConfirm = await a.backend.rpc("confirm_ai_draft", { p_id: reserved[1] });
  check("another user cannot confirm someone else's reservation", !aConfirm.error && aConfirm.data === false, errorText(aConfirm.error) || JSON.stringify(aConfirm.data));
  const confirmedAgain = await b.backend.rpc("confirm_ai_draft", { p_id: reserved[0] });
  check("a spent reservation is not confirmed twice", !confirmedAgain.error && confirmedAgain.data === false, errorText(confirmedAgain.error) || JSON.stringify(confirmedAgain.data));
  const bSpent = await b.backend.from("ai_drafts").select("state").eq("id", reserved[0]).single();
  check("the confirmed row reads spent", !bSpent.error && bSpent.data?.state === "spent", errorText(bSpent.error) || JSON.stringify(bSpent.data));
  const stillBlocked = await b.backend.rpc("claim_ai_draft");
  check("confirming a reservation does not free a slot", !stillBlocked.error && stillBlocked.data === null, errorText(stillBlocked.error) || JSON.stringify(stillBlocked.data));

  // Clean up through the owner's session (cascades members, tasks, checks, attempts).
  const deleted = await a.backend.from("teams").delete().eq("id", teamId).select("id");
  cleanupOk = !deleted.error && (deleted.data ?? []).length === 1;
  check("owner deletes the test team", cleanupOk, errorText(deleted.error));
  if (cleanupOk) teamId = null;

  const leftover = await a.backend.from("teams").select("id");
  check("owner has no teams left", !leftover.error && (leftover.data ?? []).length === 0, errorText(leftover.error));
  const leftoverTasks = await a.backend.from("tasks").select("id");
  check("no tasks left after the team cascade", !leftoverTasks.error && (leftoverTasks.data ?? []).length === 0, errorText(leftoverTasks.error));
} catch (error) {
  console.error(`FAIL ${error instanceof Error ? error.message : String(error)}`);
  failures.push("unexpected error");
} finally {
  if (teamId && a) {
    const deleted = await a.backend.from("teams").delete().eq("id", teamId).select("id");
    if (deleted.error || (deleted.data ?? []).length === 0) {
      console.error(`FAIL cleanup of team ${teamId} through the owner session`);
    }
  }
  if (emails.a) console.log(`test user: ${emails.a}`);
  if (emails.b) console.log(`test user: ${emails.b}`);
  if (emails.c) console.log(`test user: ${emails.c}`);
  if (emails.d) console.log(`test user: ${emails.d}`);
  if (emails.e) console.log(`test user: ${emails.e}`);
  console.log(
    failures.length === 0
      ? "OK: all row-level security checks passed."
      : `FAILED: ${failures.length} check(s): ${failures.join(", ")}`,
  );
  console.log(
    "Delete the test users:\n" +
      `  aws amplifygen3 local backend user delete --email ${emails.a} --yes\n` +
      `  aws amplifygen3 local backend user delete --email ${emails.b} --yes\n` +
      `  aws amplifygen3 local backend user delete --email ${emails.c} --yes\n` +
      `  aws amplifygen3 local backend user delete --email ${emails.d} --yes\n` +
      `  aws amplifygen3 local backend user delete --email ${emails.e} --yes\n` +
      "(with a deployed preview backend, use `aws amplifygen3 backend user delete --env preview --region us-east-1 --email <email> --yes`.)",
  );
  process.exitCode = failures.length === 0 ? 0 : 1;
}
