import { cookies } from "next/headers";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { generateText } from "ai";
import { createAmazonBedrock } from "@ai-sdk/amazon-bedrock";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import { parseDeputyAnswers } from "@/lib/radar";

const MIN_NOTES = 40;
const MAX_NOTES = 4000;

// A small model treated a place the notes already named as missing. The
// instruction forbids that refusal. The answer still has to come from the notes.
const INSTRUCTIONS =
  "You answer three shadow-check questions as a team's deputy. Use only the duty notes. " +
  "For each question, find the words in the notes that answer it. If those words are there, answer with them. " +
  "Do not answer \"Not in the notes\" when the notes already name the place, account, step, or fact the question asks about. " +
  "If the notes say a deposit is made at the bank, the question \"Where is the deposit made?\" is answered at the bank, not \"Not in the notes\". " +
  "Answer exactly \"Not in the notes\" only when the notes never mention that fact. Do not use outside knowledge and do not guess. " +
  "Each answer is one or two short sentences. " +
  "Reply with exactly three numbered lines and nothing else: no title, no preamble.";

type DeputyResponse = {
  attempt?: {
    id: number;
    kind: "deputy";
    answer_1: string;
    answer_2: string;
    answer_3: string;
    result: string;
  };
  source?: "bedrock";
  configured?: boolean;
  error?: string;
};

function fail(status: number, error: string, configured?: boolean): Response {
  const body: DeputyResponse = configured === undefined ? { error } : { error, configured };
  return Response.json(body, { status });
}

function taskIdOf(body: unknown): number | null {
  const raw = (body as { taskId?: unknown } | null)?.taskId;
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw <= 0) return null;
  return raw;
}

export async function POST(request: Request): Promise<Response> {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) {
    return fail(503, "The backend is not configured for this build.", false);
  }

  const auth = createServerAuth({
    baseUrl: `${url}/auth`,
    publishableKey: key,
    cookies: await cookies(),
  });
  const { data: sessionData } = await auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) {
    return fail(401, "Sign in before running the deputy.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "Send the duty id as JSON.");
  }
  const taskId = taskIdOf(body);
  if (taskId === null) {
    return fail(400, "Send the duty id.");
  }

  // The caller's token is what proves membership: a non-member's select
  // returns no row, and the notes are never taken from the request body.
  const backend = createClient(url, key, { webTokenProvider: () => token });
  const { data: tasks, error: taskError } = await backend
    .from("tasks")
    .select("id, notes")
    .eq("id", taskId);
  if (taskError) {
    return fail(502, "Couldn't read that duty. Try again.");
  }
  const task = tasks?.[0];
  if (!task) {
    return fail(403, "You are not a member of that team, or that duty does not exist.");
  }

  const notes = typeof task.notes === "string" ? task.notes.trim() : "";
  if (notes.length < MIN_NOTES) {
    return fail(400, `Write at least ${MIN_NOTES} characters of duty notes before running the deputy.`);
  }
  if (notes.length > MAX_NOTES) {
    return fail(400, `Keep the duty notes to ${MAX_NOTES} characters or fewer.`);
  }

  const { data: checks, error: checkError } = await backend
    .from("shadow_checks")
    .select("id, question_1, question_2, question_3")
    .eq("task_id", taskId);
  if (checkError) {
    return fail(502, "Couldn't read the shadow check. Try again.");
  }
  const check = checks?.[0];
  if (!check) {
    return fail(400, "This duty has no shadow check yet.");
  }

  const region = process.env.BEDROCK_REGION;
  const modelId = process.env.BEDROCK_MODEL_ID ?? process.env.AI_MODEL_ID;
  if (!region || !modelId) {
    return fail(
      503,
      "Bedrock is not connected for this deployment. The deputy cannot answer until a model is pinned.",
      false,
    );
  }

  // A stale card must not spend a draft or call the model when a deputy is
  // already waiting or has passed. A failed row can still be rerun.
  const { data: deputies, error: deputyError } = await backend
    .from("attempts")
    .select("id, result")
    .eq("check_id", check.id)
    .eq("kind", "deputy");
  if (deputyError) {
    return fail(502, "Couldn't read the deputy attempt. Try again.");
  }
  const existingDeputy = deputies?.[0];
  if (existingDeputy?.result === "pending" || existingDeputy?.result === "passed") {
    return fail(409, "A deputy attempt is already waiting for review or has passed.");
  }

  const { data: draftId, error: claimError } = await backend.rpc("claim_ai_draft");
  if (claimError) {
    return fail(502, "Couldn't check your AI draft budget. Try again.");
  }
  if (draftId === null || draftId === undefined) {
    return fail(429, "You have reached the AI draft limit of 10 in 24 hours. Try again later.");
  }

  let text: string;
  try {
    const bedrock = createAmazonBedrock({
      region,
      credentialProvider: fromNodeProviderChain(),
    });
    const result = await generateText({
      model: bedrock(modelId),
      instructions: INSTRUCTIONS,
      prompt:
        `Duty notes:\n"""\n${notes}\n"""\n\n` +
        "For each question, use the matching fact from the notes. If the notes name it, do not say Not in the notes.\n\n" +
        `Questions:\n1. ${check.question_1}\n2. ${check.question_2}\n3. ${check.question_3}`,
      temperature: 0,
      maxOutputTokens: 600,
    });
    text = result.text;
  } catch (error) {
    console.error("Bedrock deputy answer failed:", error instanceof Error ? error.message : error);
    return fail(502, "The deputy model did not answer. Try again.");
  }

  const confirmed = await backend.rpc("confirm_ai_draft", { p_id: draftId });
  if (confirmed.error || confirmed.data !== true) {
    return fail(502, "Couldn't confirm the draft reservation. Try again.");
  }

  const answers = parseDeputyAnswers(text);
  if (!answers) {
    return fail(502, "The deputy model did not return three answers. Try again.");
  }

  const { data: attempt, error: recordError } = await backend.rpc("record_deputy_attempt", {
    p_draft_id: draftId,
    p_check_id: check.id,
    p_answer_1: answers[0],
    p_answer_2: answers[1],
    p_answer_3: answers[2],
  });
  if (recordError) {
    const code = recordError.code ?? "";
    // The Data API reports the unique-deputy refusal as WRITE_CONFLICT, not 23505.
    if (code === "WRITE_CONFLICT" || code === "23505") {
      return fail(409, "A deputy attempt is already waiting for review or has passed.");
    }
    if (code === "42501") {
      return fail(403, "You cannot record a deputy attempt on that duty.");
    }
    return fail(502, "Couldn't save the deputy's answers. Try again.");
  }

  const ok: DeputyResponse = {
    attempt: attempt as DeputyResponse["attempt"],
    source: "bedrock",
  };
  return Response.json(ok);
}
