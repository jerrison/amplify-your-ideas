// A pending or passed deputy must be refused before a draft is reserved.
// Run it against the local app, never production:
//   AMPLIFY_BACKEND_URL=http://localhost:3001 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local \
//     CHECK_RLS_PASSWORD="$(openssl rand -base64 18)" node scripts/check-deputy-stale.mjs
//
// The app must have a region and model id set, or the route answers 503 before
// this check. The check itself does not call the model.

import { createClient } from "@aws-amplifygen3/backend-client-js";

const url = process.env.AMPLIFY_BACKEND_URL ?? "http://localhost:3001";
const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? "hpk_v1.local";
const app = process.env.DEPUTY_APP_URL ?? "http://localhost:3000";
const password = process.env.CHECK_RLS_PASSWORD;
if (!password) {
  console.error("Set CHECK_RLS_PASSWORD to a throwaway test password.");
  process.exit(2);
}

const stamp = Date.now();
const email = `deputy-stale-${stamp}@example.com`;
const notes =
  "Export the owner statements from the property system. Check the trust account before sending them.";
const failures = [];

function check(name, ok, detail = "") {
  if (ok) console.log(`ok   ${name}`);
  else {
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
    failures.push(name);
  }
}

const jar = new Map();
function storeCookies(response) {
  const lines = typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
  for (const line of lines) {
    const pair = line.split(";")[0];
    const eq = pair.indexOf("=");
    if (eq > 0) jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
  }
}
function cookieHeader() {
  return [...jar.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
}

async function auth(path, body) {
  const response = await fetch(`${url}/auth${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      apikey: key,
      origin: "http://localhost:3000",
      cookie: cookieHeader(),
    },
    body: JSON.stringify(body),
  });
  storeCookies(response);
  const text = await response.text();
  let parsed = text;
  try {
    parsed = JSON.parse(text);
  } catch {
    // keep text
  }
  return { status: response.status, body: parsed };
}

const signedUp = await auth("/sign-up/email", { email, password, name: "Stale Check" });
if (signedUp.status >= 400) {
  console.error(`sign-up failed: ${JSON.stringify(signedUp)}`);
  process.exit(1);
}
const tokenResponse = await fetch(`${url}/auth/token`, {
  headers: { apikey: key, origin: "http://localhost:3000", cookie: cookieHeader() },
});
storeCookies(tokenResponse);
const tokenBody = await tokenResponse.json();
const token = tokenBody.token ?? tokenBody.access_token ?? tokenBody.session?.access_token;
if (!token) {
  console.error(`no token: ${tokenResponse.status}`);
  process.exit(1);
}

const backend = createClient(url, key, { webTokenProvider: () => token });
const created = await backend.rpc("create_team", { name: "Stale team", description: "Stale deputy check" });
if (created.error) {
  console.error(`create_team: ${created.error.message}`);
  process.exit(1);
}
const teamId = Number(created.data);
const task = await backend
  .from("tasks")
  .insert({ team_id: teamId, title: "Owner statements", notes })
  .select("id")
  .single();
if (task.error) {
  console.error(`task: ${task.error.message}`);
  process.exit(1);
}
const shadow = await backend
  .from("shadow_checks")
  .insert({
    task_id: task.data.id,
    team_id: teamId,
    question_1: "Where do you export the owner statements?",
    question_2: "Which account do you check before sending?",
    question_3: "What do you tell an owner who asks about a charge?",
  })
  .select("id")
  .single();
if (shadow.error) {
  console.error(`check: ${shadow.error.message}`);
  process.exit(1);
}
const draft = await backend.rpc("claim_ai_draft");
await backend.rpc("confirm_ai_draft", { p_id: draft.data });
const recorded = await backend.rpc("record_deputy_attempt", {
  p_draft_id: draft.data,
  p_check_id: shadow.data.id,
  p_answer_1: "The property system",
  p_answer_2: "The trust account",
  p_answer_3: "Not in the notes",
});
if (recorded.error || recorded.data?.result !== "pending") {
  console.error(`record: ${recorded.error?.message ?? JSON.stringify(recorded.data)}`);
  process.exit(1);
}

const before = await backend.from("ai_drafts").select("id, state");
const response = await fetch(`${app}/api/deputy-answer`, {
  method: "POST",
  headers: { "content-type": "application/json", cookie: cookieHeader() },
  body: JSON.stringify({ taskId: task.data.id }),
});
const body = await response.json().catch(() => ({}));
const after = await backend.from("ai_drafts").select("id, state");
check(
  "a pending deputy is refused before another draft is reserved",
  response.status === 409 &&
    body.error === "A deputy attempt is already waiting for review or has passed." &&
    (after.data ?? []).length === (before.data ?? []).length,
  JSON.stringify({ status: response.status, body, before: before.data?.length, after: after.data?.length }),
);
console.log(`delete ${email}`);
if (failures.length > 0) {
  console.error(`FAILED: ${failures.length} check(s)`);
  process.exit(1);
}
console.log("OK: stale deputy run refused before a draft");
