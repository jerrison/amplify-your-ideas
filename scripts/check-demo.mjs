// Shared demo account check: what one visitor can do to it, through the running
// app and its backend.
//
// Intent: a visitor to the public demo cannot change the shared account's
// password or name, so nobody can make "Try the demo" fail for everyone else.
//
// Run it against the local stack or a preview, never production. It needs the
// demo users and the seed (see README, Demo path) and the app built or started
// with DEMO_EMAIL and DEMO_PASSWORD:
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

const authCall = (path, body, carrier = {}) =>
  fetch(`${backendUrl}${path}`, {
    method: "POST",
    headers: {
      apikey: key,
      "content-type": "application/json",
      origin: new URL(backendUrl).origin,
      ...carrier,
    },
    body: JSON.stringify(body),
  });

// The operator's own sign-in, with the password no visitor is given: whether it
// works, the account's name as it is now, and the account session.
async function operatorSignIn() {
  const answer = await authCall("/auth/sign-in/email", { email, password });
  const { user } = await answer.json().catch(() => ({}));
  const session = cookiesSet(answer).find((cookie) => cookie.name.endsWith("session_token"));
  return { status: answer.status, name: user?.name ?? null, session };
}

// The cookies an answer sets. The backend sends the same lines in the header
// when the browser is on another site and would drop them.
function cookiesSet(answer) {
  const inHeader = JSON.parse(answer.headers.get("x-amplifygen3-set-session") ?? "[]");
  return [...answer.headers.getSetCookie(), ...inHeader].map((line) => {
    const [name, ...value] = line.split(";")[0].split("=");
    return { name, value: decodeURIComponent(value.join("=")) };
  });
}

// Each place a request can carry a credential.
const carriers = (value) => {
  const pair = `${before.session?.name}=${encodeURIComponent(value)}`;
  return {
    bearer: { authorization: `Bearer ${value}` },
    session: { "x-amplifygen3-session": pair },
    cookie: { cookie: pair },
  };
};

const before = await operatorSignIn();
if (before.status !== 200) {
  console.error(`The demo account does not accept DEMO_PASSWORD (HTTP ${before.status}); nothing was checked.`);
  process.exit(2);
}

// The refusals below mean something only if these same requests go through with
// the account session, so it first sets the name the account already has.
const control = {};
for (const [name, carrier] of Object.entries(carriers(before.session?.value ?? ""))) {
  control[name] = (await authCall("/auth/update-user", { name: before.name }, carrier)).status;
}
check(
  "the account session does change the account, by header and by cookie",
  control.session === 200 && control.cookie === 200,
  JSON.stringify(control),
);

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
cookiesSet(opened).forEach((cookie) => held.add(cookie.value));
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
  for (const [name, carrier] of Object.entries(carriers(value))) {
    for (const [path, body] of account) {
      if ((await authCall(path, body, carrier)).ok) accepted.push(`${path} by ${name}`);
    }
  }
}
check("the backend refuses every account change the visitor sends", held.size > 0 && accepted.length === 0, accepted.join(", "));

const after = await operatorSignIn();
check("the demo account keeps its password", after.status === 200, `HTTP ${after.status}`);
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

// The browser side, lib/backend.ts itself, over the same app and backend. Node
// has no page, so the cookies here are a stand-in; each import with a new query
// is a fresh copy of the module, as a reload or another tab is.
const jar = new Map();
let cookiesBlocked = false;
globalThis.location = new URL("https://demo.test/");
globalThis.window = globalThis;
globalThis.document = {
  get cookie() {
    return [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
  },
  set cookie(line) {
    if (cookiesBlocked) return;
    const [pair, ...attributes] = line.split("; ");
    const [name, ...value] = pair.split("=");
    const gone = attributes.some((attribute) => /^max-age=0$/i.test(attribute) || Date.parse(attribute.replace(/^expires=/i, "")) <= Date.now());
    if (gone) jar.delete(name);
    else jar.set(name, value.join("="));
  },
};
const network = globalThis.fetch;
globalThis.fetch = (input, init) =>
  network(typeof input === "string" && input.startsWith("/") ? `${app}${input}` : input, init);
let pages = 0;
const openPage = () => import(`../lib/backend.ts?page=${(pages += 1)}`);

const first = await openPage();
await first.enterDemo();
check("a reload stays in the demo", (await (await openPage()).currentUser())?.name === before.name);
await first.endSession();
check("signing out leaves the demo", (await (await openPage()).currentUser()) === null);

// One tab signs in to an account while another still shows the sign-in page.
const own = await first.getBackend().auth.signIn.email({ email, password });
check("an account signs in after the demo", !own.error && (await (await openPage()).currentUser()) !== null, own.error?.message ?? "");
const other = await openPage();
await other.enterDemo();
await other.endSession();
check("signing out of the demo also signs out an account from another tab", (await (await openPage()).currentUser()) === null);

cookiesBlocked = true;
const blocked = await openPage();
await blocked.enterDemo();
check("the demo opens in a browser that blocks cookies", (await blocked.currentUser())?.name === before.name);

if (failures.length) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("\nAll demo account checks passed");
// The auth client's cross-tab channel would keep this process open.
process.exit(0);
