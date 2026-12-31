// Demo reset check: a re-run of seed.sql gives the next visitor the seeded demo
// team, whatever the last visitor did with the shared demo account.
//
// Intent: every visitor to the public demo signs in to one account, so
// re-running the seed is what keeps one visitor's changes, and their spent
// model calls, from reaching the next (README, "Demo path").
//
// Run it against the local stack only, after creating the twelve demo users;
// it signs in as the demo account, changes the team, duties, checks, attempts,
// locks and model-call budget as a visitor can, and runs
// `aws amplifygen3 local backend seed` before and after:
//   API=$(jq -r '.local.endpoint' amplify.local.json)
//   AMPLIFY_BACKEND_URL="$API" AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local \
//     DEMO_PASSWORD="$DEMO_PASSWORD" node scripts/check-seed.mjs
//
// It signs up one throwaway user and prints the email to delete afterwards.

import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";
import { buildSprintBoard } from "../lib/radar.ts";

const password = process.env.DEMO_PASSWORD;
if (!password) {
  console.error("Set DEMO_PASSWORD to the local demo account's password.");
  process.exit(2);
}
if (!["localhost", "127.0.0.1"].includes(new URL(process.env.AMPLIFY_BACKEND_URL ?? "http://unset").hostname)) {
  console.error("Set AMPLIFY_BACKEND_URL to the local stack. This check changes the demo team's data.");
  process.exit(2);
}

const failures = [];
function check(name, ok, detail = "") {
  if (ok) {
    console.log(`ok   ${name}`);
  } else {
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
    failures.push(name);
  }
}

// A refused lock, release or confirmation answers null or false, and a write
// that matched nothing answers an empty list: none of them is an error, and any
// of them would leave the reset nothing to undo.
function must(step, { data, error }) {
  if (error) throw new Error(`${step}: ${error.code ?? "no-code"} ${error.message ?? ""}`);
  if (data === null || data === false || (Array.isArray(data) && data.length === 0)) {
    throw new Error(`${step}: nothing changed`);
  }
  return data;
}

function seed() {
  execFileSync("aws", ["amplifygen3", "local", "backend", "seed"], { stdio: ["ignore", "ignore", "inherit"] });
}

// A restored duty may be a new row, and the two live locks are stamped with the
// time of the run, so ids and lock times are the only things left out.
function withoutIds(value, parent = "") {
  if (Array.isArray(value)) return value.map((item) => withoutIds(item, parent));
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !["id", "task_id"].includes(key) && !(parent === "lock" && key === "created_at"))
      .map(([key, item]) => [key, withoutIds(item, key)]),
  );
}

async function readDemo(demo) {
  const teams = must("my_radar", await demo.rpc("my_radar"));
  const card = teams.find((item) => item.team.join_code === "DEMO42");
  const radar = must("team_radar", await demo.rpc("team_radar", { p_team_id: card.team.id }));
  const rows = async (table) => {
    const { data, error } = await demo.from(table).select("id");
    if (error) throw new Error(`${table}: ${error.message}`);
    return data.length;
  };
  return {
    radar,
    teams: teams.length,
    locks: await rows("duty_locks"),
    attempts: await rows("attempts"),
    modelCalls: await rows("ai_drafts"),
  };
}

function checkSeeded(when, state) {
  const { radar } = state;
  const score = ({ at_risk, thin, covered, coverage_percent }) => [at_risk, thin, covered, coverage_percent].join(" ");
  const board = buildSprintBoard(radar);
  const facts = {
    "teams on the demo dashboard": [state.teams, 1],
    "members": [radar.members.length, 12],
    "duties": [radar.tasks.length, 24],
    "single points, thin, covered, coverage at sprint start": [score(radar.sprint.before), "14 6 4 29"],
    "single points, thin, covered, coverage now": [score(radar.summary), "4 4 16 75"],
    "open, locked, waiting, covered on the board": [
      [board.open, board.locked, board.waiting, board.covered].map((column) => column.length).join(" "),
      "5 2 1 16",
    ],
    "lock holders": [
      radar.tasks.flatMap((task) => (task.lock ? [task.lock.holder_name] : [])).sort().join(", "),
      "Jordan Lee, Maya Patel",
    ],
    "lock rows, released ones included": [state.locks, 2],
    "attempt rows, deputy ones included": [state.attempts, 37],
    "model calls counted against the demo account": [state.modelCalls, 0],
  };
  for (const [name, [actual, expected]] of Object.entries(facts)) {
    check(`${when}: ${name} is ${expected}`, actual === expected, `got ${actual}`);
  }
}

const strangerEmail = `check-seed-${Date.now()}@example.com`;

try {
  seed();

  const demo = createClientFromEnv();
  must("demo sign-in", await demo.auth.signIn.email({ email: "demo@busfactor.example", password }));
  const seeded = await readDemo(demo);
  checkSeeded("seeded", seeded);

  const teamId = seeded.radar.team.id;
  const duty = (title) => seeded.radar.tasks.find((task) => task.title === title);
  const statements = duty("Run month-end owner statements");
  const annualReport = duty("File the annual trust account report");
  const boardLiaison = duty("Manage the HOA and condo board liaison");
  const propertyTax = duty("Submit property tax and insurance renewals");
  const keyLog = duty("Maintain the spare key and lockbox log");
  const vendors = duty("Onboard new vendors and collect W-9s");

  // The demo account's own teams and the team's members.
  must("rename the team", await demo.from("teams").update({ name: "Visitor was here", description: "" }).eq("id", teamId).select("id"));
  must("start a second team", await demo.rpc("create_team", { name: "Visitor team" }));
  const stranger = createClientFromEnv();
  const strangerPassword = randomBytes(18).toString("base64");
  must("stranger sign-up", await stranger.auth.signUp.email({ email: strangerEmail, password: strangerPassword, name: "Visiting Stranger" }));
  must("stranger sign-in", await stranger.auth.signIn.email({ email: strangerEmail, password: strangerPassword }));
  must("stranger joins the demo team", await stranger.rpc("join_team", { code: "DEMO42" }));
  must("stranger starts a team", await stranger.rpc("create_team", { name: "Stranger team" }));
  const strangerTeams = must("stranger's teams", await stranger.rpc("my_radar"));
  const strangerCode = strangerTeams.find((card) => card.role === "owner").team.join_code;
  must("demo account joins the stranger's team", await demo.rpc("join_team", { code: strangerCode }));

  // Duties and shadow checks.
  must("rename a duty", await demo.from("tasks").update({ title: "Renamed duty" }).eq("id", statements.id).select("id"));
  must("rewrite a duty's notes", await demo.from("tasks").update({ notes: "Nothing here" }).eq("id", annualReport.id).select("id"));
  must("rewrite a shadow check", await demo.from("shadow_checks").update({ question_1: "Rewritten?", source: "bedrock" }).eq("task_id", annualReport.id).select("id"));
  must("delete a duty", await demo.from("tasks").delete().eq("id", duty("Reconcile the trust account").id).select("id"));
  must("add a duty", await demo.from("tasks").insert({ team_id: teamId, title: "Visitor duty", notes: "" }).select("id"));
  // A seeded duty that has no check, retaken by the visitor under its own title.
  must("delete Jordan's duty", await demo.from("tasks").delete().eq("id", vendors.id).select("id"));
  const [retaken] = must("claim its title", await demo.from("tasks").insert({ team_id: teamId, title: vendors.title, notes: "Mine now" }).select("id"));
  must("give it a check", await demo.from("shadow_checks").insert({
    task_id: retaken.id, team_id: teamId, question_1: "Visitor?", question_2: "Visitor?", question_3: "Visitor?",
  }).select("id"));

  // Locks: one seeded lock released and retaken, one extra lock.
  must("release Maya's lock", await demo.rpc("release_duty", { p_task_id: boardLiaison.id }));
  must("lock that duty", await demo.rpc("claim_duty", { p_task_id: boardLiaison.id }));
  must("lock an open duty", await demo.rpc("claim_duty", { p_task_id: propertyTax.id }));

  // Attempts: one of the visitor's own, the waiting one reviewed, a deputy passed.
  const review = { result: "passed", reviewed_by: seeded.radar.viewer.user_id, reviewed_at: new Date().toISOString() };
  must("answer a shadow check", await demo.from("attempts").insert({
    check_id: boardLiaison.check.id, task_id: boardLiaison.id, team_id: teamId,
    answer_1: "Visitor answer", answer_2: "Visitor answer", answer_3: "Visitor answer",
  }).select("id"));
  must("pass the waiting attempt", await demo.from("attempts").update(review).eq("task_id", keyLog.id).eq("result", "pending").select("id"));
  const draftId = must("reserve a model call", await demo.rpc("claim_ai_draft"));
  must("confirm the model call", await demo.rpc("confirm_ai_draft", { p_id: draftId }));
  const deputy = must("record a deputy", await demo.rpc("record_deputy_attempt", {
    p_draft_id: draftId, p_check_id: propertyTax.check.id,
    p_answer_1: "December 10", p_answer_2: "Ten days before", p_answer_3: "The operating account",
  }));
  must("pass the deputy", await demo.from("attempts").update(review).eq("id", deputy.id).select("id"));

  // The visitor's model calls run out: the next caller is refused. The demo
  // account gets 100 because its visitors share them (README, "Optional
  // Bedrock"); scripts/check-rls.mjs owns the ten every other account gets.
  let calls = 1;
  for (;;) {
    const { data, error } = await demo.rpc("claim_ai_draft");
    if (error) throw new Error(`reserve a model call: ${error.message}`);
    if (data === null) break;
    calls += 1;
    if (calls > 200) throw new Error("the model-call budget never ran out");
  }
  check("the demo account gets 100 model calls in 24 hours", calls === 100, `got ${calls}`);

  seed();

  const restored = await readDemo(demo);
  checkSeeded("after a visitor and a re-run", restored);
  check(
    "after a visitor and a re-run: every name, note, question, answer, review and date reads as seeded",
    isDeepStrictEqual(withoutIds(restored.radar), withoutIds(seeded.radar)),
    "team_radar differs from the seeded one",
  );

  must("delete the demo team", await demo.from("teams").delete().eq("id", teamId).select("id"));
  seed();
  checkSeeded("after the team is deleted and a re-run", await readDemo(demo));
} catch (error) {
  console.error(`FAIL ${error instanceof Error ? error.message : String(error)}`);
  failures.push("unexpected error");
}

console.log(
  failures.length === 0
    ? "OK: a re-run of the seed restores the demo team."
    : `FAILED: ${failures.length} check(s): ${failures.join("; ")}`,
);
console.log(`Delete the test user:\n  aws amplifygen3 local backend user delete --email ${strangerEmail} --yes`);
process.exitCode = failures.length === 0 ? 0 : 1;
