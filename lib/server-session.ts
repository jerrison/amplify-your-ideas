import "server-only";
import { cookies } from "next/headers";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { createClient, type Session } from "@aws-amplifygen3/backend-client-js";
import { DEMO_HEADER } from "./backend";
import type { DemoSession } from "./types";

// A token lives 15 minutes. One with less than this left is replaced, so a
// visitor always gets a few minutes before the browser has to ask again.
const MIN_SECONDS_LEFT = 300;

let current: Session | null = null;
let signingIn: Promise<Session> | null = null;

export function demoConfigured(): boolean {
  return Boolean(process.env.DEMO_EMAIL && process.env.DEMO_PASSWORD);
}

function secondsLeft(session: Session): number {
  return (session.expires_at ?? 0) - Math.floor(Date.now() / 1000);
}

async function signInAsDemo(): Promise<Session> {
  const backend = createClient(
    process.env.AMPLIFY_BACKEND_URL ?? "",
    process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? "",
  );
  const { data, error } = await backend.auth.signIn.email({
    email: process.env.DEMO_EMAIL ?? "",
    password: process.env.DEMO_PASSWORD ?? "",
  });
  if (error) throw error;
  if (!data.session) throw new Error("The demo sign-in returned no session.");
  return data.session;
}

// Visitors share one sign-in per server instance: the backend counts sign-ins
// per client address, and every visitor's would come from this server's.
async function demoAccountSession(): Promise<Session> {
  if (current && secondsLeft(current) >= MIN_SECONDS_LEFT) return current;
  signingIn ??= signInAsDemo().finally(() => {
    signingIn = null;
  });
  current = await signingIn;
  return current;
}

// The short-lived token reads and writes the demo team's rows, but the backend
// takes a name or password change only from the account session. Never send a
// visitor that session or the password: either one lets them lock everyone out.
export async function demoSession(): Promise<DemoSession> {
  const session = await demoAccountSession();
  return {
    token: session.access_token,
    expiresIn: secondsLeft(session),
    user: {
      id: session.user.id,
      name: session.user.name ?? "",
      email: session.user.email ?? "",
    },
  };
}

// The Data API token of whoever sent this request, or null when signed out. A
// demo tab says so itself (postAsCaller in lib/backend.ts), because the session
// cookie it sends may be a person's own from another tab.
export async function callerToken(request: Request, url: string, key: string): Promise<string | null> {
  if (request.headers.has(DEMO_HEADER)) {
    if (!demoConfigured()) return null;
    try {
      return (await demoSession()).token;
    } catch (error) {
      console.error("Demo sign-in failed:", error instanceof Error ? error.message : error);
      return null;
    }
  }
  const auth = createServerAuth({
    baseUrl: `${url}/auth`,
    publishableKey: key,
    cookies: await cookies(),
  });
  const { data } = await auth.getSession();
  return data.session?.access_token ?? null;
}
