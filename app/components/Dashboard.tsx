"use client";

import { useState, type FormEvent } from "react";
import { plural } from "@/lib/radar";
import type { RadarTeamCard, SessionUser } from "@/lib/types";

type MutationResult = { error: string | null; id: number | null };

type Props = {
  user: SessionUser;
  teams: RadarTeamCard[];
  onOpen: (id: number) => void;
  onCreate: (name: string, description: string) => Promise<MutationResult>;
  onJoin: (code: string) => Promise<MutationResult>;
};

function CreateTeamForm({ onCreate, onOpen }: { onCreate: Props["onCreate"]; onOpen: Props["onOpen"] }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    if (!name.trim()) {
      setError("Name your team.");
      return;
    }
    if (name.trim().length > 120) {
      setError("Keep the team name to 120 characters or fewer.");
      return;
    }
    if (description.trim().length > 2000) {
      setError("Keep the description to 2000 characters or fewer.");
      return;
    }
    setBusy(true);
    try {
      const { error: failure, id } = await onCreate(name.trim(), description.trim());
      if (failure) {
        setError(failure);
        return;
      }
      setName("");
      setDescription("");
      if (id !== null) onOpen(id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-border bg-surface p-4" noValidate>
      <div>
        <h2 className="text-sm font-semibold">Start a team</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          You become the team owner and get a six-character join code to share.
        </p>
      </div>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Team name</span>
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={120}
          placeholder="Riverside Property Management"
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Description</span>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={2}
          maxLength={2000}
          placeholder="Twelve-person office: leasing, trust account, work orders."
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </label>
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
        {busy ? "Creating…" : "Create team"}
      </button>
    </form>
  );
}

function JoinTeamForm({ onJoin, onOpen }: { onJoin: Props["onJoin"]; onOpen: Props["onOpen"] }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const trimmed = code.trim().toUpperCase();
    if (!/^[A-Z2-9]{6}$/.test(trimmed)) {
      setError("A join code is six letters and digits, like K7M2QX.");
      return;
    }
    setBusy(true);
    try {
      const { error: failure, id } = await onJoin(trimmed);
      if (failure) {
        setError(failure);
        return;
      }
      setCode("");
      if (id !== null) onOpen(id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-border bg-surface p-4" noValidate>
      <div>
        <h2 className="text-sm font-semibold">Join a team</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          Enter the code the team owner shared. You can then attempt shadow checks and see the
          radar.
        </p>
      </div>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Join code</span>
        <input
          type="text"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          maxLength={6}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          placeholder="K7M2QX"
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm tracking-widest outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </label>
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-surface px-3 py-1.5 text-sm font-medium text-foreground ring-1 ring-border transition-colors hover:bg-surface-muted disabled:opacity-60"
      >
        {busy ? "Joining…" : "Join team"}
      </button>
    </form>
  );
}

const QUIET_BUTTON =
  "rounded-lg bg-surface px-3 py-1.5 text-sm font-medium text-foreground ring-1 ring-border transition-colors hover:bg-surface-muted";

export default function Dashboard({ user, teams, onOpen, onCreate, onJoin }: Props) {
  const firstName = user.name.split(/\s+/)[0] || user.name;
  // With teams already on the dashboard, the two forms are occasional work and
  // stay folded behind one button each; an empty dashboard shows them both.
  const [openForm, setOpenForm] = useState<"create" | "join" | null>(null);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{firstName}&apos;s radar</h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
          Map the duties only one person can do. A teammate proves they can do one by passing a
          short shadow check, the duty&apos;s bus factor rises, and the risk drops.
        </p>
      </header>

      <section aria-label="Your teams" className="mt-6">
        <h2 className="text-base font-semibold tracking-tight">Your teams</h2>
        {teams.length === 0 ? (
          <p className="mt-2 rounded-xl border border-dashed border-border bg-surface px-4 py-6 text-sm leading-6 text-muted">
            No teams yet. Start a team for the duties that stop when one person is out, or join a
            team with a code from its owner.
          </p>
        ) : (
          <ul className="mt-2 grid gap-3 sm:grid-cols-2">
            {teams.map(({ team, role, summary }) => (
              <li key={team.id} className="flex flex-col rounded-xl border border-border bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold tracking-tight">{team.name}</h3>
                    <p className="text-xs text-muted">
                      {role === "owner" ? "You own this team" : "Member"}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                      summary.tasks === 0
                        ? "bg-surface-muted text-muted"
                        : summary.at_risk > 0
                          ? "bg-danger-soft text-danger"
                          : summary.thin > 0
                            ? "bg-warn-soft text-warn"
                            : "bg-accent-soft text-accent"
                    }`}
                  >
                    {summary.tasks === 0 ? "No duties yet" : `Bus factor ${summary.bus_factor}`}
                  </span>
                </div>

                {team.description && (
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">{team.description}</p>
                )}

                <div className="mt-3">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-muted">Coverage toward {summary.goal}, counting a passed deputy</span>
                    <span className="font-semibold">{summary.coverage_percent}%</span>
                  </div>
                  <div
                    className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-muted"
                    role="img"
                    aria-label={`${summary.coverage_percent}% coverage`}
                  >
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${summary.coverage_percent}%` }}
                    />
                  </div>
                </div>

                <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-danger-soft px-2 py-1.5">
                    <dt className="text-[11px] font-medium text-danger">Single points</dt>
                    <dd className="text-base font-semibold text-danger">{summary.at_risk}</dd>
                  </div>
                  <div className="rounded-lg bg-warn-soft px-2 py-1.5">
                    <dt className="text-[11px] font-medium text-warn">Thin</dt>
                    <dd className="text-base font-semibold text-warn">{summary.thin}</dd>
                  </div>
                  <div className="rounded-lg bg-accent-soft px-2 py-1.5">
                    <dt className="text-[11px] font-medium text-accent">Covered</dt>
                    <dd className="text-base font-semibold text-accent">{summary.covered}</dd>
                  </div>
                </dl>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
                    <span>{plural(summary.tasks, "critical duty", "critical duties")}</span>
                    <span>{plural(summary.members, "member", "members")}</span>
                  </span>
                  {team.join_code && (
                    <span className="font-mono text-xs font-semibold tracking-widest">
                      {team.join_code}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onOpen(team.id)}
                  className="mt-3 w-full rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-strong"
                >
                  Open radar
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Start or join a team" className="mt-6">
        {teams.length === 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <CreateTeamForm onCreate={onCreate} onOpen={onOpen} />
            <JoinTeamForm onJoin={onJoin} onOpen={onOpen} />
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setOpenForm(openForm === "create" ? null : "create")}
                className={QUIET_BUTTON}
              >
                Start a team
              </button>
              <button
                type="button"
                onClick={() => setOpenForm(openForm === "join" ? null : "join")}
                className={QUIET_BUTTON}
              >
                Join a team
              </button>
            </div>
            {openForm === "create" && (
              <div className="mt-2">
                <CreateTeamForm onCreate={onCreate} onOpen={onOpen} />
                <button
                  type="button"
                  onClick={() => setOpenForm(null)}
                  className="mt-2 text-sm font-medium text-muted underline underline-offset-4"
                >
                  Close
                </button>
              </div>
            )}
            {openForm === "join" && (
              <div className="mt-2">
                <JoinTeamForm onJoin={onJoin} onOpen={onOpen} />
                <button
                  type="button"
                  onClick={() => setOpenForm(null)}
                  className="mt-2 text-sm font-medium text-muted underline underline-offset-4"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
