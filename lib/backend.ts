import { createClient } from "@aws-amplifygen3/backend-client-js";

type Backend = ReturnType<typeof createClient>;

let client: Backend | undefined;

export function backendConfigured(): boolean {
  return Boolean(
    process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  );
}

// One client per browser tab; call it from effects and event handlers, never
// while a page renders, because Next.js also renders this module on the server.
// sessionStore 'cookie' keeps the session in a first-party cookie when the
// backend is on another host (a deployed app), which is the one the server
// route that drafts questions reads; the local stack is on the same host and
// uses cookie mode regardless.
export function getBackend(): Backend {
  if (!client) {
    const url = process.env.AMPLIFY_BACKEND_URL;
    const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
    if (!url || !key) {
      throw new Error("The backend URL and publishable key are not set for this build.");
    }
    client = createClient(url, key, { auth: { sessionStore: "cookie" } });
  }
  return client;
}
