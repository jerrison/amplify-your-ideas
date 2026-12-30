// Shared demo account check: what one visitor can do to it, through the running
// app and its backend.
//
// Intent: a visitor to the public demo cannot change the shared account's
// password or name, so nobody can make "Try the demo" fail for everyone else.
//
// Run it against the local stack, never production. It needs the demo users and
// the seed (see README, Demo path) and the app started with DEMO_EMAIL and
// DEMO_PASSWORD:
//   APP_URL=<dev server url> AMPLIFY_BACKEND_URL=<url> \
//     AMPLIFY_BACKEND_PUBLISHABLE_KEY=<key> \
//     DEMO_EMAIL=<email> DEMO_PASSWORD=<password> node scripts/check-demo.mjs

import { createClient } from "@aws-amplifygen3/backend-client-js";

const need = (name) => {
  const value = process.env[name];
  if (!value) {
    console.error(`Set ${name}; see the top of this file.`);
    process.exit(2);
  }
  return value;
};
const app = need("APP_URL").replace(/\/$/, "");
const backendUrl = need("AMPLIFY_BACKEND_URL").replace(/\/$/, "");
const key = need("AMPLIFY_BACKEND_PUBLISHABLE_KEY");
const email = need("DEMO_EMAIL");
const password = need("DEMO_PASSWORD");

const failures = [];
function check(name, ok, detail = "") {
  if (ok) {
    console.log(`ok   ${name}`);
  } else {
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
    failures.push(name);
  }
}

// The operator's own sign-in, with the password no visitor is given: whether it
// works, and the account's name as it is now.
async function operatorSignIn() {
  const { data, error } = await createClient(backendUrl, key).auth.signIn.email({ email, password });
  return { name: data?.user?.name ?? null, code: error?.code ?? null };
}

const before = await operatorSignIn();
if (before.code) {
  console.error(`The demo account does not accept DEMO_PASSWORD (${before.code}); nothing was checked.`);
  process.exit(2);
}

const opened = await fetch(`${app}/api/demo-session`, { method: "POST" });
const openedText = await opened.text();
check("the demo opens with nothing sent by the visitor", opened.status === 200, `HTTP ${opened.status}`);

// Everything the visitor was handed: each string in the answer and each cookie.
const held = new Set();
const collect = (value) => {
  if (typeof value === "string") held.add(value);
  else if (value && typeof value === "object") Object.values(value).forEach(collect);
};
let session = {};
try {
  session = JSON.parse(openedText);
} catch {
  // A refused answer may not be JSON; the check above already failed.
}
collect(session);
for (const line of opened.headers.getSetCookie()) {
  const pair = line.split(";")[0];
  held.add(decodeURIComponent(pair.slice(pair.indexOf("=") + 1)));
}
held.delete("");

const radar = await createClient(backendUrl, key, {
  webTokenProvider: () => session.token ?? "",
}).rpc("my_radar");
check(
  "the visitor reads the seeded demo team",
  Array.isArray(radar.data) && radar.data.some((card) => card.team.name === "Riverside Property Management"),
  radar.error?.message ?? "",
);

const page = await (await fetch(app)).text();
const scripts = [...page.matchAll(/src="([^"]+\.js[^"]*)"/g)].map((match) => new URL(match[1], app).href);
const served = await Promise.all(scripts.map(async (src) => (await fetch(src)).text()));
check("the page loads scripts to look through", scripts.length > 0);
check(
  "the password is in no page, script or answer the visitor receives",
  ![page, openedText, ...served].some((text) => text.includes(password)),
);

// The visitor sends each thing they hold in each place the backend reads a
// credential. The change names the right current password, so only the missing
// account session can be what stops it.
const account = [
  ["/auth/update-user", { name: "Changed by a visitor" }],
  ["/auth/change-password", { currentPassword: password, newPassword: "changed-by-a-visitor" }],
];
const accepted = [];
for (const value of held) {
  const carriers = [
    { authorization: `Bearer ${value}` },
    { "x-amplifygen3-session": value },
    { cookie: `amplifygen3.session_token=${encodeURIComponent(value)}` },
  ];
  for (const carrier of carriers) {
    for (const [path, body] of account) {
      const answer = await fetch(`${backendUrl}${path}`, {
        method: "POST",
        headers: {
          apikey: key,
          "content-type": "application/json",
          origin: new URL(backendUrl).origin,
          ...carrier,
        },
        body: JSON.stringify(body),
      });
      if (answer.ok) accepted.push(`${path} by ${Object.keys(carrier)[0]}`);
    }
  }
}
check("the backend refuses every account change the visitor sends", held.size > 0 && accepted.length === 0, accepted.join(", "));

const after = await operatorSignIn();
check("the demo account keeps its password", after.code === null, after.code ?? "");
check("the demo account keeps its name", after.name === before.name, `${before.name} became ${after.name}`);
const reopened = await fetch(`${app}/api/demo-session`, { method: "POST" });
check("the demo opens for the next visitor", reopened.status === 200, `HTTP ${reopened.status}`);

// Empty notes are refused after the session check and before any model call.
const draft = (cookie) =>
  fetch(`${app}/api/draft-questions`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    body: JSON.stringify({ sop: "" }),
  });
const asDemo = await draft("demo=1");
check("the drafting route knows a demo visitor", asDemo.status === 400, `HTTP ${asDemo.status}`);
const asNobody = await draft("");
check("the drafting route refuses a signed-out caller", asNobody.status === 401, `HTTP ${asNobody.status}`);

if (failures.length) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("\nAll demo account checks passed");
