"use client";

import { useState } from "react";
import { buildSprintBoard, sprintColumnLabel, type SprintColumn } from "@/lib/radar";
import type { RadarData, RadarTask, SessionUser } from "@/lib/types";

type Props = {
  radar: RadarData;
  viewer: SessionUser;
  onClaim: (taskId: number) => Promise<string | null>;
  onRelease: (taskId: number) => Promise<string | null>;
  onAnswer: (taskId: number) => void;
  onReview: (attemptId: number) => void;
};

const COLUMNS: SprintColumn[] = ["open", "locked", "waiting", "covered"];

const COLUMN_BADGE: Record<SprintColumn, string> = {
  open: "bg-danger-soft text-danger",
  locked: "bg-warn-soft text-warn",
  waiting: "bg-warn-soft text-warn",
  covered: "bg-accent-soft text-accent",
};

const PRIMARY =
  "rounded-lg bg-accent px-2.5 py-1 text-xs font-medium text-accent-contrast transition-colors hover:bg-accent-strong disabled:opacity-60";
const QUIET =
  "rounded-lg bg-surface px-2.5 py-1 text-xs font-medium text-foreground ring-1 ring-border transition-colors hover:bg-surface-muted disabled:opacity-60";

type CardProps = {
  task: RadarTask;
  column: SprintColumn;
  goal: number;
  viewer: SessionUser;
  isTeamOwner: boolean;
  onClaim: (taskId: number) => Promise<string | null>;
  onRelease: (taskId: number) => Promise<string | null>;
  onAnswer: (taskId: number) => void;
  onReview: (attemptId: number) => void;
};

function BoardCard({
  task,
  column,
  goal,
  viewer,
  isTeamOwner,
  onClaim,
  onRelease,
  onAnswer,
  onReview,
}: CardProps) {
  const [busy, setBusy] = useState<"claim" | "release" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pending = task.attempts.find((attempt) => attempt.result === "pending") ?? null;
  const isClaimant = viewer.id === task.owner_id;
  const hasPassed = task.attempts.some(
    (attempt) => attempt.peer_id === viewer.id && attempt.result === "passed",
  );
  const isHolder = task.lock?.holder_id === viewer.id;
  const canRelease = Boolean(task.lock) && (isHolder || isClaimant || isTeamOwner);
  const canReview =
    pending !== null && pending.peer_id !== viewer.id && (isClaimant || isTeamOwner);

  const run = async (action: "claim" | "release", call: () => Promise<string | null>) => {
    if (busy) return;
    setError(null);
    setBusy(action);
    try {
      const failure = await call();
      if (failure) setError(failure);
    } finally {
      setBusy(null);
    }
  };

  let line = `Bus factor ${task.bus_factor} of ${goal}`;
  if (column === "open") line = `${task.owner_name} · ${line}`;
  if (column === "locked" && task.lock) {
    line = `${task.lock.holder_name}${isHolder ? " (you)" : ""} is on this · ${line}`;
  }
  if (column === "waiting" && pending) {
    line = `${pending.peer_name} answered · ${line}`;
  }
  if (column === "covered") line = `${task.owner_name} · ${line}`;

  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2.5">
      <p className="text-sm font-medium">{task.title}</p>
      <p className="mt-0.5 text-xs text-muted">{line}</p>

      {column === "open" && isClaimant && (
        <p className="mt-1.5 text-xs text-muted">You own this duty.</p>
      )}
      {column === "open" && !isClaimant && hasPassed && (
        <p className="mt-1.5 text-xs text-muted">You passed this one.</p>
      )}
      {column === "locked" && isHolder && !task.check && (
        <p className="mt-1.5 text-xs text-muted">
          {task.owner_name} has not written the shadow check yet.
        </p>
      )}

      {(column !== "covered" || task.lock) && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {column === "open" && !isClaimant && !hasPassed && (
            <button
              type="button"
              onClick={() => run("claim", () => onClaim(task.id))}
              disabled={busy !== null}
              className={PRIMARY}
            >
              {busy === "claim" ? "Locking…" : "Lock duty"}
            </button>
          )}
          {column === "locked" && isHolder && task.check && (
            <button type="button" onClick={() => onAnswer(task.id)} className={PRIMARY}>
              Answer
            </button>
          )}
          {column === "waiting" && canReview && pending && (
            <button type="button" onClick={() => onReview(pending.id)} className={PRIMARY}>
              Review
            </button>
          )}
          {canRelease && (
            <button
              type="button"
              onClick={() => run("release", () => onRelease(task.id))}
              disabled={busy !== null}
              className={QUIET}
            >
              {busy === "release" ? "Releasing…" : "Release"}
            </button>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-danger-soft px-2.5 py-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export default function SprintBoard({
  radar,
  viewer,
  onClaim,
  onRelease,
  onAnswer,
  onReview,
}: Props) {
  const board = buildSprintBoard(radar);
  const goal = radar.summary.goal;

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {COLUMNS.map((column) => (
        <section key={column} aria-label={sprintColumnLabel(column)}>
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <span>{sprintColumnLabel(column)}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${COLUMN_BADGE[column]}`}
            >
              {board[column].length}
            </span>
          </h3>
          {board[column].length > 0 && (
            <ul className="mt-2 max-h-[30rem] space-y-2 overflow-y-auto pr-1">
              {board[column].map((task) => (
                <li key={task.id}>
                  <BoardCard
                    task={task}
                    column={column}
                    goal={goal}
                    viewer={viewer}
                    isTeamOwner={radar.viewer.is_owner}
                    onClaim={onClaim}
                    onRelease={onRelease}
                    onAnswer={onAnswer}
                    onReview={onReview}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
