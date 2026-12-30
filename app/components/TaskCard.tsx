"use client";

import { useState, type FormEvent } from "react";
import { attemptLabel, formatDate, riskLabel, riskLevel } from "@/lib/radar";
import type { Attempt, AttemptResult, RadarTask, SessionUser } from "@/lib/types";

type QuestionSet = [string, string, string];

type Props = {
  task: RadarTask;
  viewer: SessionUser;
  isTeamOwner: boolean;
  goal: number;
  onSaveCheck: (
    taskId: number,
    questions: QuestionSet,
    source: "manual" | "bedrock",
  ) => Promise<string | null>;
  onUpdateCheck: (
    checkId: number,
    questions: QuestionSet,
    source: "manual" | "bedrock",
  ) => Promise<string | null>;
  onSubmitAttempt: (task: RadarTask, answers: QuestionSet) => Promise<string | null>;
  onReview: (attemptId: number, result: "passed" | "failed") => Promise<string | null>;
  onRefresh: () => Promise<void>;
};

const MIN_NOTES_FOR_DRAFT = 40;

const RISK_BADGE: Record<"high" | "medium" | "low", string> = {
  high: "bg-danger-soft text-danger",
  medium: "bg-warn-soft text-warn",
  low: "bg-accent-soft text-accent",
};

const RESULT_BADGE: Record<AttemptResult, string> = {
  passed: "bg-accent-soft text-accent",
  failed: "bg-danger-soft text-danger",
  pending: "bg-warn-soft text-warn",
};

function trimQuestions(values: QuestionSet): QuestionSet {
  return [values[0].trim(), values[1].trim(), values[2].trim()];
}

function validQuestions(values: QuestionSet): string | null {
  for (const question of values) {
    if (question.length < 3) return "Each question needs at least 3 characters.";
    if (question.length > 500) return "Keep each question to 500 characters or fewer.";
  }
  return null;
}

type CheckFormProps = {
  initial: QuestionSet;
  initialSource: "manual" | "bedrock";
  notes: string;
  submitLabel: string;
  onSubmit: (questions: QuestionSet, source: "manual" | "bedrock") => Promise<string | null>;
  onCancel?: () => void;
};

function CheckForm({
  initial,
  initialSource,
  notes,
  submitLabel,
  onSubmit,
  onCancel,
}: CheckFormProps) {
  const [questions, setQuestions] = useState<QuestionSet>(initial);
  const [source, setSource] = useState<"manual" | "bedrock">(initialSource);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftBusy, setDraftBusy] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);

  const setQuestion = (index: 0 | 1 | 2, value: string) => {
    setQuestions((current) => {
      const next: QuestionSet = [current[0], current[1], current[2]];
      next[index] = value;
      return next;
    });
    // Editing a drafted question makes it the owner's own wording, so the
    // saved check is no longer marked as drafted by Bedrock.
    if (source === "bedrock") setSource("manual");
  };

  const draft = async () => {
    if (draftBusy) return;
    setDraftError(null);
    setDraftNotice(null);
    setDraftBusy(true);
    try {
      const response = await fetch("/api/draft-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sop: notes }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        questions?: unknown;
        error?: unknown;
      };
      if (!response.ok) {
        setDraftError(
          typeof payload.error === "string"
            ? payload.error
            : "Couldn't draft questions. Write them yourself.",
        );
        return;
      }
      if (!Array.isArray(payload.questions) || payload.questions.length !== 3) {
        setDraftError("The drafting model did not return three questions. Write them yourself.");
        return;
      }
      const drafted = payload.questions.map((question) => String(question).slice(0, 500));
      setQuestions([drafted[0], drafted[1], drafted[2]]);
      setSource("bedrock");
      setDraftNotice("Bedrock drafted three questions from the task notes. Edit them if you like, then save.");
    } catch {
      setDraftError("Can't reach the server. Check your connection and try again.");
    } finally {
      setDraftBusy(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const trimmed = trimQuestions(questions);
    const invalid = validQuestions(trimmed);
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(true);
    try {
      const failure = await onSubmit(trimmed, source);
      if (failure) {
        setError(failure);
        return;
      }
      setDraftNotice(null);
    } finally {
      setBusy(false);
    }
  };

  const canDraft = notes.trim().length >= MIN_NOTES_FOR_DRAFT;

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      {canDraft && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={draft}
            disabled={draftBusy || busy}
            className="rounded-lg bg-surface px-3 py-1.5 text-sm font-medium text-foreground ring-1 ring-border transition-colors hover:bg-surface-muted disabled:opacity-60"
          >
            {draftBusy ? "Drafting…" : "Draft three questions from the notes"}
          </button>
          <span className="text-xs text-muted">Optional: Bedrock drafts, you review and save.</span>
        </div>
      )}
      {draftNotice && (
        <p role="status" className="rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent">
          {draftNotice}
        </p>
      )}
      {draftError && (
        <p role="alert" className="rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">
          {draftError}
        </p>
      )}
      {([0, 1, 2] as const).map((index) => (
        <label key={index} className="block">
          <span className="mb-1 block text-sm font-medium">Question {index + 1}</span>
          <input
            type="text"
            value={questions[index]}
            onChange={(event) => setQuestion(index, event.target.value)}
            maxLength={500}
            placeholder={
              index === 0
                ? "Where does the input for this task come from?"
                : index === 1
                  ? "What do you check before you finish it?"
                  : "Who do you contact when it goes wrong?"
            }
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </label>
      ))}
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={busy || draftBusy}
          className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-strong disabled:opacity-60"
        >
          {busy ? "Saving…" : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted underline underline-offset-4"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

type AttemptFormProps = {
  checkQuestions: QuestionSet;
  initial: QuestionSet;
  resubmit: boolean;
  firstAnswerId: string;
  onSubmit: (answers: QuestionSet) => Promise<string | null>;
};

function AttemptForm({
  checkQuestions,
  initial,
  resubmit,
  firstAnswerId,
  onSubmit,
}: AttemptFormProps) {
  const [answers, setAnswers] = useState<QuestionSet>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setAnswer = (index: 0 | 1 | 2, value: string) => {
    setAnswers((current) => {
      const next: QuestionSet = [current[0], current[1], current[2]];
      next[index] = value;
      return next;
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const trimmed = trimQuestions(answers);
    for (const answer of trimmed) {
      if (answer.length < 1) {
        setError("Answer all three questions.");
        return;
      }
      if (answer.length > 2000) {
        setError("Keep each answer to 2000 characters or fewer.");
        return;
      }
    }
    setBusy(true);
    try {
      const failure = await onSubmit(trimmed);
      if (failure) setError(failure);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      {resubmit && (
        <p className="rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">
          Your last attempt was not passed. Revise your answers and resubmit them for review.
        </p>
      )}
      {([0, 1, 2] as const).map((index) => (
        <label key={index} className="block">
          <span className="mb-1 block text-sm font-medium">{checkQuestions[index]}</span>
          <textarea
            id={index === 0 ? firstAnswerId : undefined}
            value={answers[index]}
            onChange={(event) => setAnswer(index, event.target.value)}
            rows={2}
            maxLength={2000}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </label>
      ))}
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-strong disabled:opacity-60"
      >
        {busy ? "Sending…" : resubmit ? "Resubmit answers for review" : "Submit answers for review"}
      </button>
    </form>
  );
}

type AttemptRowProps = {
  attempt: Attempt;
  checkQuestions: QuestionSet;
  canReview: boolean;
  onReview: (attemptId: number, result: "passed" | "failed") => Promise<string | null>;
};

function AttemptRow({ attempt, checkQuestions, canReview, onReview }: AttemptRowProps) {
  const [busy, setBusy] = useState<"passed" | "failed" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const review = async (result: "passed" | "failed") => {
    if (busy) return;
    setError(null);
    setBusy(result);
    try {
      const failure = await onReview(attempt.id, result);
      if (failure) setError(failure);
    } finally {
      setBusy(null);
    }
  };

  const answers: QuestionSet = [attempt.answer_1, attempt.answer_2, attempt.answer_3];

  return (
    <li id={`attempt-${attempt.id}`} className="rounded-lg border border-border px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium">
            {attempt.peer_name}
            {attempt.result === "passed" && " passed"}
            {attempt.result === "failed" && " did not pass"}
            {attempt.result === "pending" && " is waiting for review"}
          </p>
          <p className="text-xs text-muted">Submitted {formatDate(attempt.created_at)}</p>
          {attempt.reviewed_by_name && attempt.reviewed_at && (
            <p className="text-xs text-muted">
              Reviewed by {attempt.reviewed_by_name} on {formatDate(attempt.reviewed_at)}
            </p>
          )}
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${RESULT_BADGE[attempt.result]}`}
        >
          {attemptLabel(attempt.result)}
        </span>
      </div>

      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-xs font-medium text-accent underline underline-offset-4">
          View answers
        </summary>
        <ol className="mt-2 space-y-2">
          {checkQuestions.map((question, index) => (
            <li key={index}>
              <p className="text-xs font-medium text-muted">{question}</p>
              <p className="mt-0.5 whitespace-pre-wrap leading-6">{answers[index]}</p>
            </li>
          ))}
        </ol>
      </details>

      {attempt.result === "pending" && canReview && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            id={`review-${attempt.id}`}
            onClick={() => review("passed")}
            disabled={busy !== null}
            className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-accent-contrast transition-colors hover:bg-accent-strong disabled:opacity-60"
          >
            {busy === "passed" ? "Marking passed…" : "Mark passed"}
          </button>
          <button
            type="button"
            onClick={() => review("failed")}
            disabled={busy !== null}
            className="rounded-lg bg-surface px-3 py-1.5 text-xs font-medium text-danger ring-1 ring-border transition-colors hover:bg-danger-soft disabled:opacity-60"
          >
            {busy === "failed" ? "Marking not passed…" : "Mark not passed"}
          </button>
          <span className="text-xs text-muted">
            {attempt.kind === "deputy"
              ? "Passing adds the deputy to this task's bus factor."
              : `Passing adds ${attempt.peer_name} to this task's bus factor.`}
          </span>
        </div>
      )}
      {attempt.result === "pending" && !canReview && (
        <p className="mt-2 text-xs text-muted">
          The task owner or the team owner reviews this attempt.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
          {error}
        </p>
      )}
    </li>
  );
}

function DeputyPanel({
  task,
  canReview,
  primary,
  onReview,
  onRefresh,
}: {
  task: RadarTask;
  canReview: boolean;
  primary: boolean;
  onReview: (attemptId: number, result: "passed" | "failed") => Promise<string | null>;
  onRefresh: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const check = task.check;
  const deputy = task.attempts.find((attempt) => attempt.kind === "deputy") ?? null;
  const checkQuestions: QuestionSet = check
    ? [check.question_1, check.question_2, check.question_3]
    : ["", "", ""];

  const run = async () => {
    if (busy || !check) return;
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/deputy-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: task.id }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: unknown };
      if (!response.ok) {
        // A 409 means another submit already stored the deputy. Refresh so
        // the stale card hides Run deputy instead of spending another draft.
        if (response.status === 409) {
          try {
            await onRefresh();
          } catch {
            // The error below still tells the member why the run stopped.
          }
        }
        setError(
          typeof payload.error === "string" ? payload.error : "Couldn't run the deputy. Try again.",
        );
        return;
      }
      await onRefresh();
    } catch {
      setError("Couldn't run the deputy. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const notes = task.notes.trim();
  const notesReady = notes.length >= 40 && notes.length <= 4000;
  const canRun =
    Boolean(check) && notesReady && deputy?.result !== "pending" && deputy?.result !== "passed";

  // The approved scope counts a passed deputy, so this panel is not marked Practice.
  const runClass = primary
    ? "mt-2 rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-strong disabled:opacity-60"
    : "mt-2 rounded-lg bg-surface px-3 py-1.5 text-sm font-medium text-foreground ring-1 ring-border transition-colors hover:bg-surface-muted disabled:opacity-60";

  return (
    <section aria-label="Deputy" className="border-t border-border pt-4">
      <h4 className="text-sm font-semibold">Deputy</h4>
      {!check && (
        <p className="mt-2 text-sm leading-6 text-muted">
          Save the shadow check before running the deputy.
        </p>
      )}
      {check && !notesReady && (
        <p className="mt-2 text-sm leading-6 text-muted">
          {notes.length < 40
            ? "Write at least 40 characters of duty notes before running the deputy."
            : "Keep the duty notes to 4000 characters or fewer before running the deputy."}
        </p>
      )}
      {check && notesReady && !deputy && (
        <p className="mt-2 text-sm leading-6 text-muted">
          Any member can ask the deputy to answer these three questions from the duty notes. The
          claimant or the team owner passes or fails the answers.
        </p>
      )}
      {deputy && (
        <ul className="mt-2 space-y-2">
          <AttemptRow
            attempt={deputy}
            checkQuestions={checkQuestions}
            canReview={canReview && deputy.result === "pending"}
            onReview={onReview}
          />
        </ul>
      )}
      {canRun && (
        <button
          type="button"
          onClick={() => void run()}
          disabled={busy}
          className={runClass}
        >
          {busy ? "Running deputy…" : deputy?.result === "failed" ? "Run deputy again" : "Run deputy"}
        </button>
      )}
      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  );
}

export default function TaskCard({
  task,
  viewer,
  isTeamOwner,
  goal,
  onSaveCheck,
  onUpdateCheck,
  onSubmitAttempt,
  onReview,
  onRefresh,
}: Props) {
  const [editingCheck, setEditingCheck] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [attemptNotice, setAttemptNotice] = useState<string | null>(null);

  const isClaimant = viewer.id === task.owner_id;
  const level = riskLevel(task.bus_factor, goal);
  const check = task.check;
  const checkQuestions: QuestionSet = check
    ? [check.question_1, check.question_2, check.question_3]
    : ["", "", ""];
  const ownAttempt = task.attempts.find((attempt) => attempt.peer_id === viewer.id) ?? null;
  const ownFailedAttempt =
    task.attempts.find((attempt) => attempt.peer_id === viewer.id && attempt.result === "failed") ??
    null;
  return (
    <article id={`duty-${task.id}`} tabIndex={-1} className="rounded-xl border border-border bg-surface outline-none">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold tracking-tight">{task.title}</h3>
          <p className="mt-0.5 text-xs text-muted">
            Claimed by {task.owner_name}
            {isClaimant ? " (you)" : ""}: only they can do it today
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 flex-wrap items-center gap-x-2 rounded-full px-2.5 py-1 text-xs font-medium ${RISK_BADGE[level]}`}
        >
          <span>
            Bus factor {task.bus_factor} of {goal}
          </span>
          <span>{riskLabel(task.bus_factor, goal)}</span>
        </span>
      </header>

      <div className="space-y-4 px-4 py-4">
        {task.notes.trim() && (
          <div>
            <p className="text-xs font-semibold text-muted">How it is done today</p>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-6">{task.notes}</p>
          </div>
        )}

        <section aria-label="Shadow check">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-sm font-semibold">Shadow check</h4>
            {check && (
              <span className="text-xs text-muted">
                {check.source === "bedrock"
                  ? "Drafted by Bedrock from the task notes"
                  : `Written by ${task.owner_name}`}
              </span>
            )}
          </div>

          {!check && isClaimant && (
            <div className="mt-2 space-y-3">
              <p className="text-sm leading-6 text-muted">
                Write three questions a teammate answers to prove they could take this task over.
                Until someone passes, the task stays at bus factor 1.
              </p>
              <CheckForm
                initial={["", "", ""]}
                initialSource="manual"
                notes={task.notes}
                submitLabel="Save shadow check"
                onSubmit={async (questions, source) => {
                  const failure = await onSaveCheck(task.id, questions, source);
                  if (failure) return failure;
                  setSavedNotice("Shadow check saved. A teammate can now attempt it.");
                  return null;
                }}
              />
            </div>
          )}

          {!check && !isClaimant && (
            <p className="mt-2 text-sm leading-6 text-muted">
              {task.owner_name} has not written the three questions for this task yet, so no one
              can attempt it. Ask them to write the shadow check.
            </p>
          )}

          {check && !editingCheck && (
            <div className="mt-2 space-y-3">
              <ol className="space-y-1.5">
                {checkQuestions.map((question, index) => (
                  <li key={index} className="flex gap-2 text-sm leading-6">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-muted text-xs font-semibold text-muted">
                      {index + 1}
                    </span>
                    <span>{question}</span>
                  </li>
                ))}
              </ol>
              {isClaimant && (
                <button
                  type="button"
                  onClick={() => {
                    setSavedNotice(null);
                    setEditingCheck(true);
                  }}
                  className="rounded-lg bg-surface px-3 py-1.5 text-xs font-medium text-foreground ring-1 ring-border transition-colors hover:bg-surface-muted"
                >
                  Edit questions
                </button>
              )}
            </div>
          )}

          {check && editingCheck && (
            <div className="mt-2">
              <CheckForm
                initial={checkQuestions}
                initialSource={check.source}
                notes={task.notes}
                submitLabel="Save changes"
                onCancel={() => setEditingCheck(false)}
                onSubmit={async (questions, source) => {
                  const failure = await onUpdateCheck(check.id, questions, source);
                  if (failure) return failure;
                  setEditingCheck(false);
                  setSavedNotice("Shadow check updated.");
                  return null;
                }}
              />
            </div>
          )}

          {savedNotice && (
            <p role="status" className="mt-2 rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent">
              {savedNotice}
            </p>
          )}
        </section>

        <DeputyPanel
          task={task}
          canReview={isClaimant || isTeamOwner}
          primary={isClaimant && !editingCheck}
          onReview={onReview}
          onRefresh={onRefresh}
        />

        {check && !isClaimant && (
          <section aria-label="Attempt this shadow check" className="border-t border-border pt-4">
            {ownAttempt?.result === "passed" && (
              <p className="rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent">
                You passed this shadow check on {formatDate(ownAttempt.reviewed_at)}. You count
                toward this task&apos;s bus factor.
              </p>
            )}
            {ownAttempt?.result === "pending" && (
              <div className="rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">
                <p>
                  Your answers are waiting for review by {task.owner_name}
                  {isTeamOwner ? "" : " or the team owner"}. Passing adds you to this task&apos;s
                  bus factor.
                </p>
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-medium underline underline-offset-4">
                    View your answers
                  </summary>
                  <ol className="mt-2 space-y-2">
                    {checkQuestions.map((question, index) => (
                      <li key={index}>
                        <p className="text-xs font-medium">{question}</p>
                        <p className="mt-0.5 whitespace-pre-wrap">
                          {[ownAttempt.answer_1, ownAttempt.answer_2, ownAttempt.answer_3][index]}
                        </p>
                      </li>
                    ))}
                  </ol>
                </details>
              </div>
            )}
            {ownAttempt?.result !== "passed" && ownAttempt?.result !== "pending" && (
              <div className="space-y-2">
                <p className="text-sm leading-6 text-muted">
                  Answer the three questions to show you can do this task. The task owner or the
                  team owner marks your answers passed.
                </p>
                <AttemptForm
                  checkQuestions={checkQuestions}
                  initial={
                    ownFailedAttempt
                      ? [ownFailedAttempt.answer_1, ownFailedAttempt.answer_2, ownFailedAttempt.answer_3]
                      : ["", "", ""]
                  }
                  resubmit={ownAttempt?.result === "failed"}
                  firstAnswerId={`answer-${task.id}`}
                  onSubmit={async (answers) => {
                    const failure = await onSubmitAttempt(task, answers);
                    if (failure) return failure;
                    setAttemptNotice("Answers sent. They are waiting for review.");
                    return null;
                  }}
                />
                {attemptNotice && (
                  <p role="status" className="rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent">
                    {attemptNotice}
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {check && task.attempts.some((attempt) => attempt.kind !== "deputy") && (
          <section aria-label="Attempts" className="border-t border-border pt-4">
            <h4 className="text-sm font-semibold">
              Attempts ({task.attempts.filter((attempt) => attempt.kind !== "deputy").length})
            </h4>
            <ul className="mt-2 space-y-2">
              {task.attempts.filter((attempt) => attempt.kind !== "deputy").map((attempt) => {
                const canReview =
                  attempt.result === "pending" &&
                  viewer.id !== attempt.peer_id &&
                  (isClaimant || isTeamOwner);
                return (
                  <AttemptRow
                    key={attempt.id}
                    attempt={attempt}
                    checkQuestions={checkQuestions}
                    canReview={canReview}
                    onReview={onReview}
                  />
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}
