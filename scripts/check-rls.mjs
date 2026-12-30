// Row-level security check for Baton through the Amplify Data API.
//
// Run it against the local stack or a preview deployment, never production:
//   AMPLIFY_BACKEND_URL=<url> AMPLIFY_BACKEND_PUBLISHABLE_KEY=<key> \
//     CHECK_RLS_PASSWORD="$(openssl rand -base64 18)" node scripts/check-rls.mjs
//
// It signs up two throwaway users, exercises the policies and the
// security-definer functions as user A, user B (first a non-member, then a
// member) and signed out, deletes the test handoff it created, and prints the
// two test user emails to delete with the CLI afterwards:
//   aws amplifygen3 local backend user delete --email <email> --yes
//   aws amplifygen3 backend user delete --env preview --region us-east-1 --email <email> --yes

import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";

const password = process.env.CHECK_RLS_PASSWORD;
if (!password) {
  console.error("Set CHECK_RLS_PASSWORD to a throwaway test password.");
  process.exit(2);
}

const stamp = Date.now();
const emails = {
  a: `check-rls-a-${stamp}@example.com`,
  b: `check-rls-b-${stamp}@example.com`,
};
const failures = [];

function check(name, ok, detail = "") {
  if (ok) {
    console.log(`ok   ${name}`);
  } else {
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
    failures.push(name);
  }
}

function errorText(error) {
  if (!error) return "";
  return `${error.code ?? "no-code"} ${error.message ?? ""}`.trim();
}

// The Data API answers a refused write with 409 WRITE_CONFLICT and keeps 42501
// for a missing grant; a trigger's own 42501 raise can arrive as either code.
const REFUSAL_CODES = new Set(["42501", "WRITE_CONFLICT"]);
function isRefusal(error) {
  return REFUSAL_CODES.has(error?.code ?? "");
}

async function signUpUser(tag, email) {
  const backend = createClientFromEnv();
  const signUp = await backend.auth.signUp.email({
    email,
    password,
    name: `RLS Check ${tag.toUpperCase()}`,
  });
  if (signUp.error) throw new Error(`sign-up ${tag}: ${errorText(signUp.error)}`);
  const signIn = await backend.auth.signIn.email({ email, password });
  if (signIn.error) throw new Error(`sign-in ${tag}: ${errorText(signIn.error)}`);
  const session = await backend.auth.getSession();
  const id = session.data.session?.user?.id;
  if (!id) throw new Error(`no signed-in user id for ${tag}`);
  return { backend, id };
}

let a;
let b;
let handoffId = null;
let cleanupOk = false;

try {
  a = await signUpUser("a", emails.a);
  b = await signUpUser("b", emails.b);
  const anon = createClientFromEnv();
  console.log(`test user: ${emails.a}`);
  console.log(`test user: ${emails.b}`);

  // A creates the handoff through the security-definer function.
  const created = await a.backend.rpc("create_handoff", {
    title: "RLS check handoff",
    description: "Created by scripts/check-rls.mjs",
  });
  handoffId = created.error ? null : Number(created.data);
  check("create_handoff returns a handoff id", !created.error && Number.isFinite(handoffId), errorText(created.error));
  if (!handoffId) throw new Error("cannot continue without a handoff");

  const ownerRead = await a.backend
    .from("handoffs")
    .select("id, owner_id, join_code")
    .eq("id", handoffId)
    .single();
  check(
    "owner reads the handoff with a six-character join code",
    !ownerRead.error &&
      ownerRead.data?.owner_id === a.id &&
      /^[A-Z2-9]{6}$/.test(ownerRead.data?.join_code ?? ""),
    errorText(ownerRead.error) || JSON.stringify(ownerRead.data),
  );
  const code = ownerRead.data?.join_code ?? "";

  const ownerMember = await a.backend
    .from("handoff_members")
    .select("role")
    .eq("handoff_id", handoffId)
    .eq("user_id", a.id)
    .single();
  check("owner is an owner member", !ownerMember.error && ownerMember.data?.role === "owner");

  // Signed-out caller: no anon grant, no anon execute.
  const anonRead = await anon.from("handoffs").select("id");
  check("signed-out read is refused with 42501", anonRead.error?.code === "42501", errorText(anonRead.error));
  const anonCreate = await anon.rpc("create_handoff", { title: "Anon handoff" });
  check("signed-out create_handoff is refused with 42501", anonCreate.error?.code === "42501", errorText(anonCreate.error));
  const anonJoin = await anon.rpc("join_handoff", { code });
  check("signed-out join_handoff is refused with 42501", anonJoin.error?.code === "42501", errorText(anonJoin.error));

  // B is not a member yet: sees nothing and cannot write anything.
  const bRead = await b.backend.from("handoffs").select("id").eq("id", handoffId);
  check("non-member reads no handoff", !bRead.error && (bRead.data ?? []).length === 0, errorText(bRead.error));
  const bMembers = await b.backend.from("handoff_members").select("user_id").eq("handoff_id", handoffId);
  check("non-member reads no members", !bMembers.error && (bMembers.data ?? []).length === 0, errorText(bMembers.error));
  const bItems = await b.backend.from("handoff_items").select("id").eq("handoff_id", handoffId);
  check("non-member reads no items", !bItems.error && (bItems.data ?? []).length === 0, errorText(bItems.error));
  const bQuestions = await b.backend.from("handoff_questions").select("id").eq("handoff_id", handoffId);
  check("non-member reads no questions", !bQuestions.error && (bQuestions.data ?? []).length === 0, errorText(bQuestions.error));

  const bUpdate = await b.backend
    .from("handoffs")
    .update({ title: "Hijacked title" })
    .eq("id", handoffId)
    .select("id");
  check("non-member cannot update the handoff", !bUpdate.error && (bUpdate.data ?? []).length === 0, errorText(bUpdate.error));

  const bInsertItem = await b.backend
    .from("handoff_items")
    .insert({ handoff_id: handoffId, title: "Not allowed" })
    .select("id");
  check("non-member cannot add an item", bInsertItem.error?.code === "WRITE_CONFLICT", errorText(bInsertItem.error));

  const bInsertHandoff = await b.backend
    .from("handoffs")
    .insert({ title: "Direct insert", join_code: "ZZZZZZ" })
    .select("id");
  check("signed-in user cannot insert a handoff directly", bInsertHandoff.error?.code === "42501", errorText(bInsertHandoff.error));

  const bInsertMember = await b.backend
    .from("handoff_members")
    .insert({ handoff_id: handoffId, user_id: b.id, role: "owner" })
    .select("user_id");
  check("signed-in user cannot add themselves as a member", bInsertMember.error?.code === "42501", errorText(bInsertMember.error));

  const bUpdateMember = await b.backend
    .from("handoff_members")
    .update({ role: "owner" })
    .eq("handoff_id", handoffId)
    .eq("user_id", a.id)
    .select("user_id");
  check("signed-in user cannot change a member role", bUpdateMember.error?.code === "42501", errorText(bUpdateMember.error));

  // B joins with a wrong code, then with the real code.
  const wrongJoin = await b.backend.rpc("join_handoff", { code: "ZZZZZZ" });
  check("wrong join code is refused", Boolean(wrongJoin.error), "no error returned");

  const join = await b.backend.rpc("join_handoff", { code });
  check("join_handoff returns the handoff id", !join.error && Number(join.data) === handoffId, errorText(join.error));

  const bReadAfterJoin = await b.backend.from("handoffs").select("id").eq("id", handoffId);
  check("member reads the handoff after joining", !bReadAfterJoin.error && (bReadAfterJoin.data ?? []).length === 1, errorText(bReadAfterJoin.error));
  const bMembersAfterJoin = await b.backend.from("handoff_members").select("user_id").eq("handoff_id", handoffId);
  check("member reads both members", !bMembersAfterJoin.error && (bMembersAfterJoin.data ?? []).length === 2, errorText(bMembersAfterJoin.error));

  // B adds an item, changes its status, and asks a question.
  const itemInsert = await b.backend
    .from("handoff_items")
    .insert({
      handoff_id: handoffId,
      title: "Run the weekly report",
      notes: "Monday morning",
      status: "open",
    })
    .select("id, created_by, status")
    .single();
  const itemId = itemInsert.data?.id;
  check(
    "member adds an item with status open",
    !itemInsert.error && itemInsert.data?.created_by === b.id && itemInsert.data?.status === "open",
    errorText(itemInsert.error) || JSON.stringify(itemInsert.data),
  );
  if (!itemId) throw new Error("cannot continue without an item");

  const statusUpdate = await b.backend
    .from("handoff_items")
    .update({ status: "handed_over" })
    .eq("id", itemId)
    .select("status");
  check(
    "member changes the item status",
    !statusUpdate.error && statusUpdate.data?.[0]?.status === "handed_over",
    errorText(statusUpdate.error),
  );

  // Item title, notes and delete stay with the owner; a member only changes status.
  const memberEditTitle = await b.backend
    .from("handoff_items")
    .update({ title: "Renamed by member" })
    .eq("id", itemId)
    .select("title");
  check("member cannot edit an item title", isRefusal(memberEditTitle.error), errorText(memberEditTitle.error));

  const memberEditNotes = await b.backend
    .from("handoff_items")
    .update({ notes: "Rewritten by member" })
    .eq("id", itemId)
    .select("notes");
  check("member cannot edit an item notes", isRefusal(memberEditNotes.error), errorText(memberEditNotes.error));

  const memberDeleteItem = await b.backend.from("handoff_items").delete().eq("id", itemId).select("id");
  check("member cannot delete an item", !memberDeleteItem.error && (memberDeleteItem.data ?? []).length === 0, errorText(memberDeleteItem.error));

  const afterRefusedEdits = await b.backend
    .from("handoff_items")
    .select("title, notes, status")
    .eq("id", itemId)
    .single();
  check(
    "item keeps its title and notes after the refused edits",
    !afterRefusedEdits.error &&
      afterRefusedEdits.data?.title === "Run the weekly report" &&
      afterRefusedEdits.data?.notes === "Monday morning",
    errorText(afterRefusedEdits.error) || JSON.stringify(afterRefusedEdits.data),
  );

  const ownerEdit = await a.backend
    .from("handoff_items")
    .update({ title: "Run the weekly report v2", notes: "Monday morning, shared drive" })
    .eq("id", itemId)
    .select("title, notes");
  check(
    "owner edits the item title and notes",
    !ownerEdit.error &&
      ownerEdit.data?.[0]?.title === "Run the weekly report v2" &&
      ownerEdit.data?.[0]?.notes === "Monday morning, shared drive",
    errorText(ownerEdit.error),
  );

  const questionInsert = await b.backend
    .from("handoff_questions")
    .insert({ handoff_id: handoffId, item_id: itemId, body: "Where is the template?" })
    .select("id, asked_by, answer")
    .single();
  const questionId = questionInsert.data?.id;
  check(
    "member asks a question on the item",
    !questionInsert.error && questionInsert.data?.asked_by === b.id && questionInsert.data?.answer === null,
    errorText(questionInsert.error) || JSON.stringify(questionInsert.data),
  );
  if (!questionId) throw new Error("cannot continue without a question");

  // Only the owner answers questions and assigns the incoming owner.
  const selfAnswer = await b.backend
    .from("handoff_questions")
    .update({ answer: "Answered myself", answered_by: b.id, answered_at: new Date().toISOString() })
    .eq("id", questionId)
    .select("id");
  check("non-owner cannot answer a question", !selfAnswer.error && (selfAnswer.data ?? []).length === 0, errorText(selfAnswer.error));

  const bAssign = await b.backend
    .from("handoffs")
    .update({ incoming_owner_id: b.id })
    .eq("id", handoffId)
    .select("id");
  check("non-owner cannot assign the incoming owner", !bAssign.error && (bAssign.data ?? []).length === 0, errorText(bAssign.error));

  const assign = await a.backend
    .from("handoffs")
    .update({ incoming_owner_id: b.id })
    .eq("id", handoffId)
    .select("incoming_owner_id");
  check(
    "owner assigns a joined member as incoming owner",
    !assign.error && assign.data?.[0]?.incoming_owner_id === b.id,
    errorText(assign.error),
  );

  const ownerChange = await a.backend
    .from("handoffs")
    .update({ owner_id: b.id })
    .eq("id", handoffId)
    .select("id");
  check("owner cannot change the handoff owner_id", Boolean(ownerChange.error), "update was allowed");

  const answer = await a.backend
    .from("handoff_questions")
    .update({ answer: "Shared drive under Reports", answered_by: a.id, answered_at: new Date().toISOString() })
    .eq("id", questionId)
    .select("answer, answered_by");
  check(
    "owner answers the question",
    !answer.error && answer.data?.[0]?.answer === "Shared drive under Reports" && answer.data?.[0]?.answered_by === a.id,
    errorText(answer.error),
  );

  const bodyEdit = await b.backend
    .from("handoff_questions")
    .update({ body: "Edited question" })
    .eq("id", questionId)
    .select("id");
  check("question body cannot be edited", bodyEdit.error?.code === "42501", errorText(bodyEdit.error));

  const clearAnswer = await a.backend
    .from("handoff_questions")
    .update({ answer: null, answered_at: null })
    .eq("id", questionId)
    .select("id");
  check("an answer cannot be cleared", Boolean(clearAnswer.error), "update was allowed");

  const bDeleteAnswered = await b.backend.from("handoff_questions").delete().eq("id", questionId).select("id");
  check("non-owner cannot delete an answered question", !bDeleteAnswered.error && (bDeleteAnswered.data ?? []).length === 0, errorText(bDeleteAnswered.error));

  const extraItem = await a.backend
    .from("handoff_items")
    .insert({ handoff_id: handoffId, title: "Temporary item", status: "open" })
    .select("id")
    .single();
  const extraItemId = extraItem.data?.id;
  check("owner adds an item", !extraItem.error && typeof extraItemId === "number", errorText(extraItem.error));
  if (extraItemId) {
    const ownerDeleteItem = await a.backend.from("handoff_items").delete().eq("id", extraItemId).select("id");
    check("owner deletes an item", !ownerDeleteItem.error && (ownerDeleteItem.data ?? []).length === 1, errorText(ownerDeleteItem.error));
  }

  // Clean up the test rows through the owner's session (cascades members, items, questions).
  const deleted = await a.backend.from("handoffs").delete().eq("id", handoffId).select("id");
  cleanupOk = !deleted.error && (deleted.data ?? []).length === 1;
  check("owner deletes the test handoff", cleanupOk, errorText(deleted.error));
  if (cleanupOk) handoffId = null;

  const leftover = await a.backend.from("handoffs").select("id");
  check("owner has no handoffs left", !leftover.error && (leftover.data ?? []).length === 0, errorText(leftover.error));
} catch (error) {
  console.error(`FAIL ${error instanceof Error ? error.message : String(error)}`);
  failures.push("unexpected error");
} finally {
  if (handoffId && a) {
    const deleted = await a.backend.from("handoffs").delete().eq("id", handoffId).select("id");
    if (deleted.error || (deleted.data ?? []).length === 0) {
      console.error(`FAIL cleanup of handoff ${handoffId} through the owner session`);
    }
  }
  if (emails.a) console.log(`test user: ${emails.a}`);
  if (emails.b) console.log(`test user: ${emails.b}`);
  console.log(
    failures.length === 0
      ? "OK: all row-level security checks passed."
      : `FAILED: ${failures.length} check(s): ${failures.join(", ")}`,
  );
  console.log(
    "Delete both test users:\n" +
      `  aws amplifygen3 local backend user delete --email ${emails.a} --yes\n` +
      `  aws amplifygen3 local backend user delete --email ${emails.b} --yes\n` +
      "(with a deployed preview backend, use `aws amplifygen3 backend user delete --env preview --region us-east-1 --email <email> --yes`.)",
  );
  process.exitCode = failures.length === 0 ? 0 : 1;
}
