"use client";

import { useMemo, useState, type FormEvent } from "react";
import { memberName, openQuestionCount, readinessPercent } from "@/lib/handoffs";
import type {
  Handoff,
  HandoffItem,
  HandoffMember,
  HandoffQuestion,
  SessionUser,
  WorkspaceData,
} from "@/lib/types";

type CreateResult = { error: string | null; id: number | null };

type Props = {
  user: SessionUser;
  data: WorkspaceData;
  onOpen: (id: number) => void;
  onCreate: (title: string, description: string) => Promise<CreateResult>;
  onJoin: (code: string) => Promise<CreateResult>;
};

function HandoffCard({
  handoff,
  user,
  members,
  items,
  questions,
  onOpen,
}: {
  handoff: Handoff;
  user: SessionUser;
  members: HandoffMember[];
  items: HandoffItem[];
  questions: HandoffQuestion[];
  onOpen: (id: number) => void;
}) {
  const ready = readinessPercent(items);
  const open = openQuestionCount(questions);
  const isOwner = handoff.owner_id === user.id;
  const isIncomingOwner = handoff.incoming_owner_id === user.id;

  return (
    <li className="rounded-2xl bg-surface p-4 ring-1 ring-border">
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onOpen(handoff.id)}
          className="text-left text-base font-semibold tracking-tight hover:text-accent"
        >
          {handoff.title}
        </button>
        {isIncomingOwner && (
          <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent">
            Incoming owner
          </span>
        )}
      </div>
      {handoff.description.trim() && (
        <p className="mt-1 line-clamp-2 text-sm text-muted">{handoff.description}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-muted"
          >
            <span className="block h-full rounded-full bg-accent" style={{ width: `${ready}%` }} />
          </span>
          <span className="font-medium tabular-nums">{ready}% ready</span>
        </span>
        <span className="text-muted">
          {open} open {open === 1 ? "question" : "questions"}
        </span>
        {!isOwner && (
          <span className="text-muted">
            Outgoing owner {memberName(members, handoff.owner_id)}
          </span>
        )}
        {isOwner && (
          <span className="text-muted">
            Join code <code className="font-mono text-xs text-foreground">{handoff.join_code}</code>
          </span>
        )}
        {isOwner && handoff.incoming_owner_id && (
          <span className="text-muted">
            Incoming owner {memberName(members, handoff.incoming_owner_id)}
          </span>
        )}
      </div>
    </li>
  );
}

export default function Dashboard({ user, data, onOpen, onCreate, onJoin }: Props) {
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [code, setCode] = useState("");
  const [createBusy, setCreateBusy] = useState(false);
  const [joinBusy, setJoinBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

  const outgoing = useMemo(
    () => data.handoffs.filter((handoff) => handoff.owner_id === user.id),
    [data.handoffs, user.id],
  );
  const incoming = useMemo(
    () => data.handoffs.filter((handoff) => handoff.owner_id !== user.id),
    [data.handoffs, user.id],
  );

  const itemsFor = (handoffId: number) => data.items.filter((item) => item.handoff_id === handoffId);
  const questionsFor = (handoffId: number) =>
    data.questions.filter((question) => question.handoff_id === handoffId);
  const membersFor = (handoffId: number) =>
    data.members.filter((member) => member.handoff_id === handoffId);

  const submitCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (createBusy) return;
    setCreateError(null);
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setCreateError("Enter a title for the handoff.");
      return;
    }
    setCreateBusy(true);
    try {
      const result = await onCreate(trimmedTitle, description.trim());
      if (result.error) {
        setCreateError(result.error);
        return;
      }
      setTitle("");
      setDescription("");
      setShowCreate(false);
      if (result.id !== null) onOpen(result.id);
    } finally {
      setCreateBusy(false);
    }
  };

  const submitJoin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (joinBusy) return;
    setJoinError(null);
    if (!code.trim()) {
      setJoinError("Enter the join code.");
      return;
    }
    setJoinBusy(true);
    try {
      const result = await onJoin(code);
      if (result.error) {
        setJoinError(result.error);
        return;
      }
      setCode("");
      setShowJoin(false);
      if (result.id !== null) onOpen(result.id);
    } finally {
      setJoinBusy(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <section aria-labelledby="outgoing-heading">
        <div className="flex items-center justify-between gap-4">
          <h2 id="outgoing-heading" className="text-lg font-semibold tracking-tight">
            Outgoing
          </h2>
          <button
            type="button"
            onClick={() => {
              setShowCreate((open) => !open);
              setCreateError(null);
            }}
            className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-strong"
          >
            {showCreate ? "Close" : "New handoff"}
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={submitCreate}
            className="mt-4 space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-border"
          >
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Title</span>
              <input
                type="text"
                name="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={120}
                placeholder="Handing over the weekly reporting role"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Context (optional)</span>
              <textarea
                name="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={2000}
                rows={2}
                placeholder="Who is taking over, and when the change happens"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </label>
            {createError && (
              <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
                {createError}
              </p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={createBusy}
                className="rounded-lg bg-accent px-3 py-2 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-strong disabled:opacity-60"
              >
                {createBusy ? "Creating…" : "Create handoff"}
              </button>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {outgoing.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No outgoing handoffs yet. Create one to list what the next person needs to know.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {outgoing.map((handoff) => (
              <HandoffCard
                key={handoff.id}
                handoff={handoff}
                user={user}
                members={membersFor(handoff.id)}
                items={itemsFor(handoff.id)}
                questions={questionsFor(handoff.id)}
                onOpen={onOpen}
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="incoming-heading" className="mt-10">
        <div className="flex items-center justify-between gap-4">
          <h2 id="incoming-heading" className="text-lg font-semibold tracking-tight">
            Incoming
          </h2>
          <button
            type="button"
            onClick={() => {
              setShowJoin((open) => !open);
              setJoinError(null);
            }}
            className="rounded-lg bg-surface px-3 py-1.5 text-sm font-medium text-foreground ring-1 ring-border transition-colors hover:bg-surface-muted"
          >
            {showJoin ? "Close" : "Join with a code"}
          </button>
        </div>

        {showJoin && (
          <form
            onSubmit={submitJoin}
            className="mt-4 space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-border"
          >
            <label className="block max-w-xs">
              <span className="mb-1 block text-sm font-medium">Join code</span>
              <input
                type="text"
                name="join-code"
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                maxLength={12}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                placeholder="ABC123"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm tracking-wider outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </label>
            {joinError && (
              <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
                {joinError}
              </p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={joinBusy}
                className="rounded-lg bg-accent px-3 py-2 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-strong disabled:opacity-60"
              >
                {joinBusy ? "Joining…" : "Join handoff"}
              </button>
              <button
                type="button"
                onClick={() => setShowJoin(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {incoming.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No incoming handoffs yet. Join with a code a teammate shares.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {incoming.map((handoff) => (
              <HandoffCard
                key={handoff.id}
                handoff={handoff}
                user={user}
                members={membersFor(handoff.id)}
                items={itemsFor(handoff.id)}
                questions={questionsFor(handoff.id)}
                onOpen={onOpen}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
