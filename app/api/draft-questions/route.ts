import { cookies } from "next/headers";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { generateText } from "ai";
import { createAmazonBedrock } from "@ai-sdk/amazon-bedrock";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import { parseDraftedQuestions } from "@/lib/radar";

const MIN_SOP = 40;
const MAX_SOP = 4000;

const INSTRUCTIONS =
  "You write shadow-check questions for a team's bus factor review. A teammate who does not own a task answers the three questions to prove they could take it over. " +
  "Read the task notes and write exactly three short, specific questions that check whether someone really understands how the task is done (where the inputs come from, what is checked, who to contact or what to do when it goes wrong). " +
  "Each question must be answerable in one or two sentences from the notes. " +
  "Reply with exactly three numbered lines and nothing else: no title, no preamble, no answers.";

type DraftResponse = {
  questions?: string[];
  source?: "bedrock";
  configured?: boolean;
  error?: string;
};

function fail(status: number, error: string, configured?: boolean): Response {
  const body: DraftResponse = configured === undefined ? { error } : { error, configured };
  return Response.json(body, { status });
}

export async function POST(request: Request): Promise<Response> {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) {
    return fail(503, "The backend is not configured for this build.", false);
  }

  // The route is public on a deployed environment, so it checks the caller's
  // session before spending anything on the model.
  const auth = createServerAuth({
    baseUrl: `${url}/auth`,
    publishableKey: key,
    cookies: await cookies(),
  });
  const { data: sessionData } = await auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) {
    return fail(401, "Sign in before drafting questions.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "Send the task notes as JSON.");
  }
  const rawSop = (body as { sop?: unknown } | null)?.sop;
  const sop = typeof rawSop === "string" ? rawSop.trim() : "";
  if (sop.length < MIN_SOP) {
    return fail(400, `Write at least ${MIN_SOP} characters of task notes before drafting.`);
  }
  if (sop.length > MAX_SOP) {
    return fail(400, `Keep the task notes to ${MAX_SOP} characters or fewer.`);
  }

  const region = process.env.BEDROCK_REGION;
  const modelId = process.env.BEDROCK_MODEL_ID ?? process.env.AI_MODEL_ID;
  if (!region || !modelId) {
    return fail(
      503,
      "Bedrock question drafting is not connected for this deployment. Write the three questions yourself.",
      false,
    );
  }

  // Reserve against the caller's 24-hour budget before the model call; the
  // reservation id is confirmed below once the model answers.
  const backend = createClient(url, key, { webTokenProvider: () => token });
  const { data: draftId, error: claimError } = await backend.rpc("claim_ai_draft");
  if (claimError) {
    return fail(502, "Couldn't check your AI draft budget. Try again.");
  }
  if (draftId === null || draftId === undefined) {
    return fail(
      429,
      "You have reached the AI draft limit of 10 in 24 hours. Write the questions yourself or try again later.",
    );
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
      prompt: `Task notes:\n"""\n${sop}\n"""`,
      temperature: 0.2,
      maxOutputTokens: 500,
    });
    text = result.text;
  } catch (error) {
    console.error("Bedrock question draft failed:", error instanceof Error ? error.message : error);
    // The model never answered, so the reservation is left unconfirmed and
    // stops counting against the budget after two minutes; the caller keeps
    // all ten drafts.
    return fail(
      502,
      "The drafting model did not answer. Try again or write the three questions yourself.",
    );
  }

  // The model answered, so this call counts against the 24-hour budget even if
  // the reply does not parse into three questions.
  try {
    await backend.rpc("confirm_ai_draft", { p_id: draftId });
  } catch {
    // A failed confirm leaves the row unconfirmed, which frees the slot after
    // two minutes; the drafted questions still answer.
  }

  const questions = parseDraftedQuestions(text);
  if (!questions) {
    return fail(
      502,
      "The drafting model did not return three questions. Try again or write them yourself.",
    );
  }
  const ok: DraftResponse = { questions, source: "bedrock" };
  return Response.json(ok);
}
