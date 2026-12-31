import { createClient } from "@aws-amplifygen3/backend-client-js";
import type { DemoSession, SessionUser } from "./types";

type Backend = ReturnType<typeof createClient>;

// A demo visit belongs to one tab. Another tab may hold a person's own account,
// whose session cookie every tab shares, and neither may act as the other. The
// mark outlives a reload and holds no credential.
const DEMO_MARK = "demo";

// Tells this app's routes that the sender is a demo visit.
export const DEMO_HEADER = "x-demo-visit";

// The browser asks for a new token this long before the old one expires.
const RENEW_SECONDS_EARLY = 60;

let client: Backend | undefined;
let demoClient: Backend | undefined;
let demoVisit: { token: string; user: SessionUser; renewAt: number } | null = null;
let demoTab: boolean | undefined;

export function backendConfigured(): boolean {
  return Boolean(
    process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  );
}

function inDemo(): boolean {
  if (demoTab === undefined) {
    try {
      demoTab = sessionStorage.getItem(DEMO_MARK) !== null;
    } catch {
      demoTab = false;
    }
  }
  return demoTab;
}

function markTab(demo: boolean): void {
  demoTab = demo;
  try {
    if (demo) sessionStorage.setItem(DEMO_MARK, "1");
    else sessionStorage.removeItem(DEMO_MARK);
  } catch {
    // A browser that blocks storage keeps the visit until the page reloads.
  }
}

// The demo token comes from this app's server, which alone holds the demo
// account's password and session. Null when the server could not sign in.
async function openDemoVisit() {
  if (demoVisit && Date.now() < demoVisit.renewAt) return demoVisit;
  const response = await fetch("/api/demo-session", { method: "POST" });
  if (!response.ok) return null;
  const { token, expiresIn, user } = (await response.json()) as DemoSession;
  demoVisit = { token, user, renewAt: Date.now() + (expiresIn - RENEW_SECONDS_EARLY) * 1000 };
  return demoVisit;
}

export async function enterDemo(): Promise<boolean> {
  if (!(await openDemoVisit())) return false;
  markTab(true);
  return true;
}

export function leaveDemo(): void {
  markTab(false);
  demoVisit = null;
}

function connection(): [url: string, key: string] {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("The backend URL and publishable key are not set for this build.");
  }
  return [url, key];
}

// sessionStore 'cookie' keeps the session in a first-party cookie when the
// backend is on another host (a deployed app), which is the one the server
// routes read; the local stack is on the same host and uses cookie mode
// regardless.
function ownBackend(): Backend {
  client ??= createClient(...connection(), { auth: { sessionStore: "cookie" } });
  return client;
}

// One client per browser tab, and one more for a demo visit; call it from
// effects and event handlers, never while a page renders, because Next.js also
// renders this module on the server.
export function getBackend(): Backend {
  if (!inDemo()) return ownBackend();
  demoClient ??= createClient(...connection(), {
    webTokenProvider: async () => (await openDemoVisit())?.token ?? "",
  });
  return demoClient;
}

export async function currentUser(): Promise<{
  id: string;
  name?: string | null;
  email?: string | null;
} | null> {
  if (inDemo()) return (await openDemoVisit())?.user ?? null;
  const { data } = await getBackend().auth.getSession();
  return data.session?.user ?? null;
}

// Signs the browser out of a person's own account too, which another tab may
// hold: after "Sign out" a reload must not open it. The demo's account session is
// the server's and keeps serving every other visitor. The demo ends last: when
// the sign-out fails the page stays open, and it must still be the demo's.
export async function endSession() {
  const result = await ownBackend().auth.signOut();
  if (!result.error) leaveDemo();
  return result;
}

// Posts to one of this app's own routes as whoever this tab is. A person's own
// session travels in its cookie.
export function postAsCaller(path: string, body: unknown): Promise<Response> {
  return fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(inDemo() ? { [DEMO_HEADER]: "1" } : {}) },
    body: JSON.stringify(body),
  });
}
