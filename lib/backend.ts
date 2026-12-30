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
export function getBackend(): Backend {
  if (!client) {
    const url = process.env.AMPLIFY_BACKEND_URL;
    const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
    if (!url || !key) {
      throw new Error("The backend URL and publishable key are not set for this build.");
    }
    client = createClient(url, key);
  }
  return client;
}
