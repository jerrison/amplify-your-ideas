import { createClient } from "@aws-amplifygen3/backend-client-js";
import type { DemoSession, SessionUser } from "./types";

type Backend = ReturnType<typeof createClient>;

// Marks this browser as a demo visit, so a reload or another tab stays in the
// demo. It holds no credential; it lasts as long as an account session does.
export const DEMO_COOKIE = "demo";
const DEMO_SECONDS = 7 * 24 * 60 * 60;

// The browser asks for a new token this long before the old one expires.
const RENEW_SECONDS_EARLY = 60;

let client: Backend | undefined;
let demoClient: Backend | undefined;
let demoVisit: { token: string; user: SessionUser; renewAt: number } | null = null;

// Keeps this tab in the demo when the browser refuses the cookie.
let enteredHere = false;

export function backendConfigured(): boolean {
  return Boolean(
    process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  );
}

function inDemo(): boolean {
  return enteredHere || document.cookie.split("; ").includes(`${DEMO_COOKIE}=1`);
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
  enteredHere = true;
  document.cookie = `${DEMO_COOKIE}=1; path=/; max-age=${DEMO_SECONDS}; samesite=lax`;
  return true;
}

export function leaveDemo(): void {
  document.cookie = `${DEMO_COOKIE}=; path=/; max-age=0; samesite=lax`;
  enteredHere = false;
  demoVisit = null;
}

// One client per browser tab, and one more for a demo visit; call it from
// effects and event handlers, never while a page renders, because Next.js also
// renders this module on the server.
// sessionStore 'cookie' keeps the session in a first-party cookie when the
// backend is on another host (a deployed app), which is the one the server
// routes read; the local stack is on the same host and uses cookie mode
// regardless.
export function getBackend(): Backend {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("The backend URL and publishable key are not set for this build.");
  }
  if (inDemo()) {
    demoClient ??= createClient(url, key, {
      webTokenProvider: async () => (await openDemoVisit())?.token ?? "",
    });
    return demoClient;
  }
  client ??= createClient(url, key, { auth: { sessionStore: "cookie" } });
  return client;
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

// Signs this browser out of both: a tab that opened the demo may have hidden an
// account signed in from another tab. The demo's own account session is the
// server's and keeps serving every other visitor.
export async function endSession() {
  leaveDemo();
  return getBackend().auth.signOut();
}
