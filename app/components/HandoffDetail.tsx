"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ITEM_STATUSES,
  buildMarkdownSummary,
  handedOverCount,
  memberName,
  openQuestionCount,
  readinessPercent,
} from "@/lib/handoffs";
import type {
  Handoff,
  HandoffItem,
  HandoffMember,
  HandoffQuestion,
  ItemStatus,
  SessionUser,
} from "@/lib/types";

type Props = {
  user: SessionUser;
  handoff: Handoff;
  members: HandoffMember[];
  items: HandoffItem[];
  questions: HandoffQuestion[];
  onBack: () => void;
  onAssignIncoming: (userId: string | null) => Promise<string | null>;
  onAddItem: (title: string, notes: string, status: ItemStatus) => Promise<string | null>;
  onUpdateStatus: (itemId: number, status: ItemStatus) => Promise<string | null>;
  onAsk: (itemId: number, body: string) => Promise<string | null>;
  onAnswer: (questionId: number, answer: string) => Promise<string | null>;
};

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy selection copy below.
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function AnswerForm({ onAnswer }: { onAnswer: (answer: string) => Promise<string | null> }) {
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const trimmed = answer.trim();
    if (!trimmed) {
      setError("Write an answer first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await onAnswer(trimmed);
      if (result) {
        setError(result);
      } else {
        setAnswer("");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-2 space-y-2">
      <textarea
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        rows={2}
        maxLength={4000}
        placeholder="Write the answer"
        aria-label="Answer"
        className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
      />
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
        {busy ? "Sending…" : "Send answer"}
      </button>
    </form>
  );
}

function AskForm({ onAsk }: { onAsk: (body: string) => Promise<string | null> }) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm font-medium text-accent underline-offset-4 hover:underline"
      >
        Ask a question
      </button>
    );
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const trimmed = body.trim();
    if (!trimmed) {
      setError("Write your question first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await onAsk(trimmed);
      if (result) {
        setError(result);
      } else {
        setBody("");
        setOpen(false);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-2">
      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={2}
        maxLength={2000}
        placeholder="What do you need to know about this responsibility?"
        aria-label="Question"
        className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
      />
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-strong disabled:opacity-60"
        >
          {busy ? "Asking…" : "Ask question"}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
          className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted hover:text-foreground"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function QuestionRow({
  question,
  members,
  isOwner,
  onAnswer,
}: {
  question: HandoffQuestion;
  members: HandoffMember[];
  isOwner: boolean;
  onAnswer: (questionId: number, answer: string) => Promise<string | null>;
}) {
  return (
    <div className="rounded-xl bg-background p-3">
      <p className="text-sm font-medium">{question.body}</p>
      <p className="mt-0.5 text-xs text-muted">
        Asked by {memberName(members, question.asked_by)}
      </p>
      {question.answer !== null ? (
        <div className="mt-2">
          <p className="text-sm">{question.answer}</p>
          <p className="mt-0.5 text-xs text-muted">
            Answered by {memberName(members, question.answered_by)}
          </p>
        </div>
      ) : isOwner ? (
        <AnswerForm onAnswer={(answer) => onAnswer(question.id, answer)} />
      ) : (
        <p className="mt-2 text-xs font-medium text-warn">Open question</p>
      )}
    </div>
  );
}

function ItemCard({
  item,
  questions,
  members,
  isOwner,
  onUpdateStatus,
  onAsk,
  onAnswer,
}: {
  item: HandoffItem;
  questions: HandoffQuestion[];
  members: HandoffMember[];
  isOwner: boolean;
  onUpdateStatus: (itemId: number, status: ItemStatus) => Promise<string | null>;
  onAsk: (itemId: number, body: string) => Promise<string | null>;
  onAnswer: (questionId: number, answer: string) => Promise<string | null>;
}) {
  const [statusBusy, setStatusBusy] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const changeStatus = async (next: ItemStatus) => {
    if (next === item.status || statusBusy) return;
    setStatusBusy(true);
    setStatusError(null);
    try {
      const result = await onUpdateStatus(item.id, next);
      if (result) setStatusError(result);
    } finally {
      setStatusBusy(false);
    }
  };

  return (
    <article className="rounded-2xl bg-surface p-5 ring-1 ring-border">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold tracking-tight">{item.title}</h3>
          {item.notes.trim() && (
            <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{item.notes}</p>
          )}
        </div>
        <label className="flex shrink-0 items-center gap-2 text-xs text-muted">
          <span>Status</span>
          <select
            value={item.status}
            onChange={(event) => changeStatus(event.target.value as ItemStatus)}
            disabled={statusBusy}
            aria-label={`Status for ${item.title}`}
            className="rounded-lg border border-border bg-background px-2 py-1 text-sm text-foreground outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
          >
            {ITEM_STATUSES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {statusError && (
        <p role="alert" className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {statusError}
        </p>
      )}

      <div className="mt-4 space-y-3">
        {questions.map((question) => (
          <QuestionRow
            key={question.id}
            question={question}
            members={members}
            isOwner={isOwner}
            onAnswer={onAnswer}
          />
        ))}
        <AskForm onAsk={(body) => onAsk(item.id, body)} />
      </div>
    </article>
  );
}

export default function HandoffDetail({
  user,
  handoff,
  members,
  items,
  questions,
  onBack,
  onAssignIncoming,
  onAddItem,
  onUpdateStatus,
  onAsk,
  onAnswer,
}: Props) {
  const isOwner = handoff.owner_id === user.id;
  const ready = readinessPercent(items);
  const handedOver = handedOverCount(items);
  const open = openQuestionCount(questions);
  const otherMembers = members.filter((member) => member.user_id !== handoff.owner_id);

  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [codeCopied, setCodeCopied] = useState(false);
  const [ownerBusy, setOwnerBusy] = useState(false);
  const [ownerError, setOwnerError] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [itemTitle, setItemTitle] = useState("");
  const [itemNotes, setItemNotes] = useState("");
  const [itemStatus, setItemStatus] = useState<ItemStatus>("open");
  const [addBusy, setAddBusy] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  useEffect(() => {
    if (copyState === "idle") return;
    const timer = window.setTimeout(() => setCopyState("idle"), 2500);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  useEffect(() => {
    if (!codeCopied) return;
    const timer = window.setTimeout(() => setCodeCopied(false), 2500);
    return () => window.clearTimeout(timer);
  }, [codeCopied]);

  const copySummary = async () => {
    const markdown = buildMarkdownSummary(handoff, members, items, questions);
    const ok = await copyText(markdown);
    setCopyState(ok ? "copied" : "failed");
  };

  const copyCode = async () => {
    const ok = await copyText(handoff.join_code);
    setCodeCopied(ok);
  };

  const changeIncomingOwner = async (value: string) => {
    if (ownerBusy) return;
    setOwnerBusy(true);
    setOwnerError(null);
    try {
      const result = await onAssignIncoming(value || null);
      if (result) setOwnerError(result);
    } finally {
      setOwnerBusy(false);
    }
  };

  const submitAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (addBusy) return;
    setAddError(null);
    const trimmedTitle = itemTitle.trim();
    if (!trimmedTitle) {
      setAddError("Enter a title for the responsibility.");
      return;
    }
    setAddBusy(true);
    try {
      const result = await onAddItem(trimmedTitle, itemNotes.trim(), itemStatus);
      if (result) {
        setAddError(result);
        return;
      }
      setItemTitle("");
      setItemNotes("");
      setItemStatus("open");
      setShowAdd(false);
    } finally {
      setAddBusy(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <button
        type="button"
        onClick={onBack}
        className="text-sm font-medium text-muted hover:text-foreground"
      >
        All handoffs
      </button>

      <header className="mt-3">
        <h1 className="text-2xl font-semibold tracking-tight">{handoff.title}</h1>
        {handoff.description.trim() && (
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">
            {handoff.description}
          </p>
        )}
      </header>

      <section className="mt-6 rounded-2xl bg-surface p-5 ring-1 ring-border">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-semibold tabular-nums">{ready}%</span>
              <span className="text-sm text-muted">relay-ready</span>
            </div>
            <div
              role="progressbar"
              aria-label="Relay readiness"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={ready}
              className="mt-3 h-2 w-full max-w-sm overflow-hidden rounded-full bg-surface-muted"
            >
              <div className="h-full rounded-full bg-accent" style={{ width: `${ready}%` }} />
            </div>
            <p className="mt-2 text-sm text-muted">
              {handedOver} of {items.length} responsibilities handed over
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-3 sm:w-56">
            <div>
              <p className="text-xs font-medium text-muted">Open questions</p>
              <p className="text-2xl font-semibold tabular-nums">{open}</p>
            </div>
            {isOwner && (
              <div>
                <p className="text-xs font-medium text-muted">Join code</p>
                <div className="mt-1 flex items-center gap-2">
                  <code className="rounded-md bg-surface-muted px-2 py-1 font-mono text-sm tracking-wider">
                    {handoff.join_code}
                  </code>
                  <button
                    type="button"
                    onClick={copyCode}
                    className="rounded-lg px-2 py-1 text-xs font-medium text-accent underline-offset-4 hover:underline"
                  >
                    {codeCopied ? "Copied" : "Copy code"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-border pt-4">
          <div className="flex flex-wrap items-start gap-x-8 gap-y-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted">Incoming owner</span>
              {isOwner ? (
                <select
                  value={handoff.incoming_owner_id ?? ""}
                  onChange={(event) => changeIncomingOwner(event.target.value)}
                  disabled={ownerBusy}
                  aria-label="Incoming owner"
                  className="w-48 rounded-lg border border-border bg-background px-2 py-1.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
                >
                  <option value="">Unassigned</option>
                  {otherMembers.map((member) => (
                    <option key={member.user_id} value={member.user_id}>
                      {member.display_name.trim() || "Member"}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-sm font-medium">
                  {memberName(members, handoff.incoming_owner_id)}
                </span>
              )}
              {isOwner && otherMembers.length === 0 && (
                <span className="text-xs text-muted">
                  Share the join code so the incoming owner can join.
                </span>
              )}
            </div>

            <div>
              <p className="text-xs font-medium text-muted">Members</p>
              <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-sm font-medium">
                {members.map((member) => (
                  <li key={member.user_id}>
                    {memberName(members, member.user_id)}
                    {member.user_id === handoff.owner_id && (
                      <span className="font-normal text-muted"> (outgoing owner)</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={copySummary}
              className="rounded-lg bg-surface-muted px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-border"
            >
              Copy Markdown summary
            </button>
            {copyState === "copied" && (
              <span role="status" className="text-sm text-accent">
                Copied
              </span>
            )}
            {copyState === "failed" && (
              <span role="alert" className="text-sm text-danger">
                Couldn&apos;t copy to the clipboard.
              </span>
            )}
          </div>
        </div>
        {ownerError && (
          <p role="alert" className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
            {ownerError}
          </p>
        )}
      </section>

      <section aria-labelledby="responsibilities-heading" className="mt-8">
        <div className="flex items-center justify-between gap-4">
          <h2 id="responsibilities-heading" className="text-lg font-semibold tracking-tight">
            Responsibilities
          </h2>
          <button
            type="button"
            onClick={() => {
              setShowAdd((openForm) => !openForm);
              setAddError(null);
            }}
            className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-strong"
          >
            {showAdd ? "Close" : "Add responsibility"}
          </button>
        </div>

        {showAdd && (
          <form
            onSubmit={submitAdd}
            className="mt-4 space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-border"
          >
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Title</span>
              <input
                type="text"
                name="item-title"
                value={itemTitle}
                onChange={(event) => setItemTitle(event.target.value)}
                maxLength={160}
                placeholder="Run the Monday metrics report"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Notes (optional)</span>
              <textarea
                name="item-notes"
                value={itemNotes}
                onChange={(event) => setItemNotes(event.target.value)}
                maxLength={4000}
                rows={3}
                placeholder="Where the data lives, who to ask, and what good looks like"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </label>
            <label className="block max-w-xs">
              <span className="mb-1 block text-sm font-medium">Status</span>
              <select
                name="item-status"
                value={itemStatus}
                onChange={(event) => setItemStatus(event.target.value as ItemStatus)}
                className="w-full rounded-lg border border-border bg-background px-2 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              >
                {ITEM_STATUSES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            {addError && (
              <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
                {addError}
              </p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={addBusy}
                className="rounded-lg bg-accent px-3 py-2 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-strong disabled:opacity-60"
              >
                {addBusy ? "Adding…" : "Add responsibility"}
              </button>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {items.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No responsibilities yet. Add the first one so the incoming person knows what to take
            over.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {items.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                questions={questions.filter((question) => question.item_id === item.id)}
                members={members}
                isOwner={isOwner}
                onUpdateStatus={onUpdateStatus}
                onAsk={onAsk}
                onAnswer={onAnswer}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
