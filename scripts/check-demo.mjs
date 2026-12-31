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

// The browser side, lib/backend.ts itself, over the same app and backend. Node
// has no page, so its cookies and tab storage here are stand-ins. Each import
// with a new query is a fresh copy of the module, as a reload or a new tab is.
const cookieJar = new Map();
let blocked = false;
let tabStorage;
globalThis.location = new URL("https://demo.test/");
globalThis.window = globalThis;
globalThis.document = {
  get cookie() {
    return [...cookieJar].map(([name, value]) => `${name}=${value}`).join("; ");
  },
  set cookie(line) {
    if (blocked) return;
    const [pair, ...attributes] = line.split("; ");
    const [name, ...value] = pair.split("=");
    const gone = attributes.some(
      (attribute) =>
        /^max-age=0$/i.test(attribute) || Date.parse(attribute.replace(/^expires=/i, "")) <= Date.now(),
    );
    if (gone) cookieJar.delete(name);
    else cookieJar.set(name, value.join("="));
  },
};
Object.defineProperty(globalThis, "sessionStorage", {
  get() {
    if (blocked) throw new Error("The browser blocks storage.");
    return tabStorage;
  },
});
const network = globalThis.fetch;
let backendDown = false;
globalThis.fetch = async (input, init) => {
  if (typeof input === "string" && input.startsWith("/")) {
    return network(`${app}${input}`, { ...init, headers: { ...init?.headers, cookie: document.cookie } });
  }
  if (backendDown) throw new TypeError("fetch failed");
  return network(input, init);
};

let loads = 0;
function openTab() {
  const kept = new Map();
  const storage = {
    getItem: (name) => kept.get(name) ?? null,
    setItem: (name, value) => kept.set(name, value),
    removeItem: (name) => kept.delete(name),
  };
  let page;
  return {
    async load() {
      page = await import(`../lib/backend.ts?load=${(loads += 1)}`);
    },
    async act(action) {
      tabStorage = storage;
      return action(page);
    },
  };
}
const nameIn = (tab) => tab.act(async (page) => (await page.currentUser())?.name ?? null);
const teamsIn = (tab) =>
  tab.act(async (page) => (await page.getBackend().rpc("my_radar")).data?.map((card) => card.team.name).join());
// Empty notes are refused after the caller check and before any model call.
const draftIn = (tab) =>
  tab.act(async (page) => (await page.postAsCaller("/api/draft-questions", { sop: "" })).status);

const demoTab = openTab();
await demoTab.load();
await demoTab.act((page) => page.enterDemo());
await demoTab.load();
check("a reload stays in the demo", (await nameIn(demoTab)) === before.name);
check("the drafting route knows a demo visitor", (await draftIn(demoTab)) === 400);
backendDown = true;
await demoTab.act((page) => page.endSession()).catch(() => {});
backendDown = false;
check(
  "a sign-out that fails leaves the open demo working",
  (await teamsIn(demoTab))?.includes("Riverside Property Management") && (await draftIn(demoTab)) === 400,
);
await demoTab.act((page) => page.endSession());
await demoTab.load();
check("signing out leaves the demo", (await nameIn(demoTab)) === null);
check("the drafting route refuses a signed-out caller", (await draftIn(demoTab)) === 401);

const ownEmail = `demo-check-${Date.now()}@example.test`;
const ownTab = openTab();
await ownTab.load();
const signedUp = await ownTab.act((page) =>
  page.getBackend().auth.signUp.email({ email: ownEmail, password: crypto.randomUUID(), name: "Own Account" }),
);
check("a person signs up for their own account", !signedUp.error, signedUp.error?.message ?? "");
await demoTab.act((page) => page.enterDemo());
check("the demo tab acts as the demo account", (await teamsIn(demoTab))?.includes("Riverside Property Management"));
check("the person's own tab still acts as them", (await nameIn(ownTab)) === "Own Account" && (await teamsIn(ownTab)) === "");
await ownTab.load();
check("a reload keeps the person in their own account", (await nameIn(ownTab)) === "Own Account");
await demoTab.act((page) => page.endSession());
await ownTab.load();
check("signing out of the demo signs the browser out of that account too", (await nameIn(ownTab)) === null);

blocked = true;
const blockedTab = openTab();
await blockedTab.load();
await blockedTab.act((page) => page.enterDemo());
check("the demo opens in a browser that blocks cookies and storage", (await nameIn(blockedTab)) === before.name);
check("the drafting route knows that visitor too", (await draftIn(blockedTab)) === 400);

console.log(`\nDelete the throwaway user: aws amplifygen3 local backend user delete --email ${ownEmail} --yes`);
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log("\nAll demo account checks passed");
// The auth client's cross-tab channel would keep this process open.
process.exit(0);
