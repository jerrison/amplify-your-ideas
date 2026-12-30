"use client";

import { useState } from "react";
import { formatDate } from "@/lib/radar";
import type { SprintInfo, TeamSummary } from "@/lib/types";

type ScoreboardProps = {
  summary: TeamSummary;
  sprint: SprintInfo;
};

function Tile({ label, before, now }: { label: string; before: string; now: string }) {
  return (
    <div className="rounded-lg bg-surface-muted px-3 py-2">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-1 flex items-baseline gap-2">
        <span className="text-sm text-muted">
          <span className="sr-only">At sprint start: </span>
          {before}
        </span>
        <span aria-hidden="true" className="text-sm text-muted">
          →
        </span>
        <span className="text-2xl font-semibold">
          <span className="sr-only">Now: </span>
          {now}
        </span>
      </p>
    </div>
  );
}

// The team's summary from the moment the sprint started beside today's. It
// takes the place of the plain risk summary while a sprint is running, so each
// number has one home on the page.
export function SprintScoreboard({ summary, sprint }: ScoreboardProps) {
  const before = sprint.before;
  if (!sprint.started_at || !before) return null;

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold tracking-tight">Sprint scoreboard</h2>
        <p className="text-xs text-muted">Sprint started {formatDate(sprint.started_at)}</p>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Tile
          label="Coverage"
          before={`${before.coverage_percent}%`}
          now={`${summary.coverage_percent}%`}
        />
        <Tile
          label="Single points of failure"
          before={String(before.at_risk)}
          now={String(summary.at_risk)}
        />
        <Tile
          label="Team bus factor"
          before={String(before.bus_factor)}
          now={String(summary.bus_factor)}
        />
      </div>

      <p className="mt-3 flex flex-wrap gap-x-4 text-xs text-muted">
        <span>
          Thin cover {before.thin} → {summary.thin}
        </span>
        <span>
          Covered {before.covered} → {summary.covered}
        </span>
        <span>{summary.tasks} critical duties</span>
      </p>
    </div>
  );
}

type StartProps = {
  isOwner: boolean;
  onStart: () => Promise<string | null>;
};

// Shown under the risk summary until the owner starts the team's first sprint.
export function SprintStart({ isOwner, onStart }: StartProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const failure = await onStart();
      if (failure) setError(failure);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 border-t border-border pt-3">
      <p className="text-sm leading-6 text-muted">
        No sprint has started. Starting one keeps today&apos;s numbers as the baseline the team
        is measured against.
      </p>
      {isOwner ? (
        <button
          type="button"
          onClick={start}
          disabled={busy}
          className="mt-2 rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-strong disabled:opacity-60"
        >
          {busy ? "Starting…" : "Start sprint"}
        </button>
      ) : (
        <p className="mt-1 text-xs text-muted">Only the team owner can start a sprint.</p>
      )}
      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
