import { demoConfigured, demoSession } from "@/lib/server-session";

export async function POST(): Promise<Response> {
  if (!demoConfigured()) {
    return Response.json({ error: "The demo is not set up for this deployment." }, { status: 503 });
  }
  try {
    return Response.json(await demoSession(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Demo sign-in failed:", error instanceof Error ? error.message : error);
    return Response.json({ error: "The demo account isn't ready yet." }, { status: 502 });
  }
}
