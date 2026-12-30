"use client";

import { useMemo, useState, type FormEvent } from "react";
import Heatmap from "./Heatmap";
import SprintBoard from "./SprintBoard";
import { SprintScoreboard, SprintStart } from "./SprintScoreboard";
import TaskCard from "./TaskCard";
import { buildCrossTrainingPlan, buildPlan, plural, riskLabel } from "@/lib/radar";
import type { RadarData, RadarTask, SessionUser } from "@/lib/types";

type QuestionSet = [string, string, string];

type Props = {
  user: SessionUser;
  radar: RadarData;
  onBack: () => void;
  onAddTask: (title: string, notes: string) => Promise<string | null>;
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
  onClaimDuty: (taskId: number) => Promise<string | null>;
  onReleaseDuty: (taskId: number) => Promise<string | null>;
  onStartSprint: () => Promise<string | null>;
  notice: string | null;
  onNotice: (message: string | null) => void;
};

// The board's Answer and Review actions take the viewer to the control itself
// in the duty's card below, so one review button and one answer form exist.
function jumpTo(elementId: string): void {
  const element = document.getElementById(elementId);
  if (!element) return;
  element.scrollIntoView({ behavior: "smooth", block: "center" });
  element.focus({ preventScroll: true });
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the older path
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
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

function AddTaskForm({ onAdd }: { onAdd: (title: string, notes: string) => Promise<string | null> }) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Name the critical duty.");
      return;
    }
    if (trimmedTitle.length > 160) {
      setError("Keep the title to 160 characters or fewer.");
      return;
    }
    if (notes.trim().length > 4000) {
      setError("Keep the notes to 4000 characters or fewer.");
      return;
    }
    setBusy(true);
    try {
      const failure = await onAdd(trimmedTitle, notes.trim());
      if (failure) {
        setError(failure);
        return;
      }
      setTitle("");
      setNotes("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-border bg-surface p-4" noValidate>
      <div>
        <h3 className="text-sm font-semibold">Claim a critical duty</h3>
        <p className="mt-1 text-sm leading-6 text-muted">
          Name a task that stops when you are out. You are claiming only you can do it today;
          a teammate proves they can too by passing a shadow check.
        </p>
      </div>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Critical duty</span>
        <input
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={160}
          placeholder="Run month-end owner statements"
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">How it is done today (SOP)</span>
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={3}
          maxLength={4000}
          placeholder="Export from the property system, check the trust account, email owners by the 5th."
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
        <span className="mt-1 block text-xs text-muted">
          Optional. A shadow check needs three questions; notes of 40+ characters also let Bedrock
          draft them for you.
        </span>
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
        {busy ? "Adding…" : "Add critical duty"}
      </button>
    </form>
  );
}

export default function TeamRadar({
  user,
  radar,
  onBack,
  onAddTask,
  onSaveCheck,
  onUpdateCheck,
  onSubmitAttempt,
  onReview,
  onRefresh,
  onClaimDuty,
  onReleaseDuty,
  onStartSprint,
  notice,
  onNotice,
}: Props) {
  const { team, viewer, members, summary, tasks } = radar;
  const [showAdd, setShowAdd] = useState(tasks.length === 0);
  const [codeNote, setCodeNote] = useState<string | null>(null);
  const [planNote, setPlanNote] = useState<string | null>(null);

  const plan = useMemo(() => buildPlan(radar), [radar]);
  const markdown = useMemo(() => buildCrossTrainingPlan(radar), [radar]);
  const singlePoints = tasks.filter((task) => task.bus_factor <= 1);

  const copyJoinCode = async () => {
    if (!team.join_code) return;
    const ok = await copyText(team.join_code);
    setCodeNote(ok ? "Join code copied." : "Couldn't copy the join code. Select it and copy it by hand.");
  };

  const exportPlan = () => {
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "cross-training-plan.md";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setPlanNote("Downloaded cross-training-plan.md.");
  };

  const copyPlan = async () => {
    const ok = await copyText(markdown);
    setPlanNote(ok ? "Cross-training plan copied." : "Couldn't copy to the clipboard. Use Export plan instead.");
  };

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
      <button
        type="button"
        onClick={onBack}
        className="text-sm font-medium text-accent underline underline-offset-4"
      >
        ← All teams
      </button>

      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-80">
          <h1 className="text-2xl font-semibold tracking-tight">{team.name}</h1>
          {team.description && (
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">{team.description}</p>
          )}
          <ul className="mt-3 flex flex-wrap items-center gap-2" aria-label="Team members">
            {members.map((member) => (
              <li
                key={member.user_id}
                className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-xs ring-1 ring-border"
              >
                <span className="font-medium">{member.display_name}</span>
                <span className="text-muted">{member.role === "owner" ? "team owner" : "member"}</span>
                {member.user_id === viewer.user_id && (
                  <span className="rounded-full bg-accent-soft px-1.5 text-accent">you</span>
                )}
              </li>
            ))}
          </ul>
        </div>

        {team.join_code && (
          <div className="shrink-0 rounded-xl border border-border bg-surface px-4 py-3">
            <p className="text-xs font-semibold text-muted">Join code for teammates</p>
            <div className="mt-1 flex items-center gap-3">
              <code className="font-mono text-lg font-semibold tracking-widest">
                {team.join_code}
              </code>
              <button
                type="button"
                onClick={copyJoinCode}
                className="rounded-lg bg-surface px-2.5 py-1 text-xs font-medium text-foreground ring-1 ring-border transition-colors hover:bg-surface-muted"
              >
                Copy code
              </button>
            </div>
            <p className="mt-1 max-w-56 text-xs leading-5 text-muted">
              Share it so a teammate can join and attempt a shadow check. Only the team owner sees
              the code.
            </p>
            {codeNote && (
              <p role="status" className="mt-1 text-xs text-accent">
                {codeNote}
              </p>
            )}
          </div>
        )}
      </header>

      {tasks.length === 0 ? (
        <section aria-label="Critical duties" className="mt-6">
          <h2 className="text-base font-semibold tracking-tight">Critical duties</h2>
          <div className="mt-2">
            <AddTaskForm onAdd={onAddTask} />
          </div>
        </section>
      ) : (
        <>
          <section
            aria-label="Risk summary"
            className="mt-6 rounded-xl border border-border bg-surface p-4 sm:p-5"
          >
            <SprintScoreboard summary={summary} sprint={radar.sprint} />

            {!radar.sprint.before && (
              <>
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-muted">Team bus factor</p>
                    <p className="mt-1 flex items-baseline gap-2">
                      <span className="text-4xl font-semibold tracking-tight">
                        {summary.bus_factor}
                      </span>
                      <span className="text-sm text-muted">target {summary.goal} per duty</span>
                    </p>
                  </div>
                  <div className="min-w-56 flex-1">
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-medium">Coverage toward the target</span>
                      <span className="font-semibold">{summary.coverage_percent}%</span>
                    </div>
                    <div
                      className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-surface-muted"
                      role="img"
                      aria-label={`${summary.coverage_percent}% coverage toward ${summary.goal}, counting a passed deputy`}
                    >
                      <div
                        className="h-full rounded-full bg-accent transition-[width] duration-300"
                        style={{ width: `${summary.coverage_percent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-lg bg-danger-soft px-3 py-2">
                    <dt className="text-xs font-medium text-danger">Single points of failure</dt>
                    <dd className="text-xl font-semibold text-danger">{summary.at_risk}</dd>
                  </div>
                  <div className="rounded-lg bg-warn-soft px-3 py-2">
                    <dt className="text-xs font-medium text-warn">Thin cover</dt>
                    <dd className="text-xl font-semibold text-warn">{summary.thin}</dd>
                  </div>
                  <div className="rounded-lg bg-accent-soft px-3 py-2">
                    <dt className="text-xs font-medium text-accent">Covered</dt>
                    <dd className="text-xl font-semibold text-accent">{summary.covered}</dd>
                  </div>
                  <div className="rounded-lg bg-surface-muted px-3 py-2">
                    <dt className="text-xs font-medium text-muted">Critical duties</dt>
                    <dd className="text-xl font-semibold">{summary.tasks}</dd>
                  </div>
                </dl>

                <SprintStart isOwner={viewer.is_owner} onStart={onStartSprint} />
              </>
            )}

            <p className="mt-3 text-xs leading-5 text-muted">
              A duty&apos;s bus factor is 1 plus the teammates who passed its shadow check, plus 1 when a
              deputy&apos;s answers were passed. The team&apos;s bus factor is the lowest of its duties. A duty
              is covered at {summary.goal}, counting passed peers and at most one deputy.
            </p>
          </section>

          <section aria-label="Sprint board" className="mt-6">
            <h2 className="text-base font-semibold tracking-tight">Sprint board</h2>
            <p className="mb-3 mt-1 text-sm text-muted">
              One teammate at a time works a duty below the goal: they lock it, answer its shadow
              check, and the duty&apos;s claimant or the team owner passes the answers. A pass
              closes the lock.
            </p>
            <SprintBoard
              radar={radar}
              viewer={user}
              notice={notice}
              onNotice={onNotice}
              onClaim={onClaimDuty}
              onRelease={onReleaseDuty}
              onAnswer={(taskId) => jumpTo(`answer-${taskId}`)}
              onReview={(attemptId) => jumpTo(`review-${attemptId}`)}
            />
          </section>

          <section aria-label="Single points of failure" className="mt-6">
            <h2 className="text-base font-semibold tracking-tight">Single points of failure</h2>
            {singlePoints.length === 0 ? (
              <p className="mt-2 rounded-xl border border-border bg-accent-soft px-4 py-3 text-sm text-accent">
                No single points of failure. Every duty has a passed peer or a passed deputy besides its claimant.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {singlePoints.map((task) => (
                  <li
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                  >
                    <span className="font-medium">{task.title}</span>
                    <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
                      <span>Only {task.owner_name} can do it</span>
                      <span>
                        Bus factor {task.bus_factor} of {summary.goal}
                      </span>
                      <span>{riskLabel(task.bus_factor, summary.goal)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label="Risk heatmap" className="mt-6">
            <h2 className="text-base font-semibold tracking-tight">Risk heatmap</h2>
            <p className="mb-2 mt-1 text-sm text-muted">
              Who can do what. A member cell turns green only when that teammate passes the shadow
              check. The Deputy column turns green when a deputy&apos;s answers were passed.
            </p>
            <Heatmap rows={radar.heatmap} members={members} summary={summary} />
          </section>

          <section aria-label="Cross-training plan" className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold tracking-tight">Cross-training plan</h2>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={exportPlan}
                  className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-strong"
                >
                  Export plan (.md)
                </button>
                <button
                  type="button"
                  onClick={copyPlan}
                  className="rounded-lg bg-surface px-3 py-1.5 text-sm font-medium text-foreground ring-1 ring-border transition-colors hover:bg-surface-muted"
                >
                  Copy plan
                </button>
              </div>
            </div>
            <p className="mt-1 text-sm text-muted">
              The next teammate to ask for each duty that is not covered yet, least cross-trained
              first. Export downloads the plan as Markdown; the join code is never included.
            </p>
            {planNote && (
              <p role="status" className="mt-2 rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent">
                {planNote}
              </p>
            )}
            {plan.length === 0 ? (
              <p className="mt-2 rounded-xl border border-dashed border-border bg-surface px-4 py-4 text-sm text-muted">
                Every duty has reached {summary.goal}, counting passed peers and at most one deputy.
                Nothing to cross-train right now.
              </p>
            ) : (
              <ol className="mt-2 space-y-2">
                {plan.map((item) => (
                  <li key={item.taskId} className="rounded-xl border border-border bg-surface px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium">{item.title}</p>
                      <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
                        <span>
                          Bus factor {item.busFactor} of {item.goal}
                        </span>
                        <span>
                          Needs {plural(item.needed, "more passed peer or deputy", "more passed peers or a deputy")}
                        </span>
                      </span>
                    </div>
                    {item.lockHolder && (
                      <p className="mt-1 text-sm text-warn">
                        Locked: {item.lockHolder} is on this duty now.
                      </p>
                    )}
                    {item.inProgress.length > 0 && (
                      <p className="mt-1 text-sm text-warn">
                        In progress: {item.inProgress.join(", ")} — shadow check waiting for review.
                      </p>
                    )}
                    {item.suggested.length > 0 && (
                      <p className="mt-1 text-sm leading-6">
                        Ask{" "}
                        {item.suggested
                          .map(
                            (peer) =>
                              `${peer.name} (verified on ${plural(peer.verifiedTasks, "duty", "duties")})`,
                          )
                          .join(", ")}{" "}
                        to pass the shadow check.
                      </p>
                    )}
                    {item.suggested.length === 0 &&
                      item.inProgress.length === 0 &&
                      !item.lockHolder && (
                        <p className="mt-1 text-sm leading-6 text-muted">
                          No other teammate is free to ask yet. Share the join code with a
                          teammate.
                        </p>
                      )}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section aria-label="Critical duties" className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold tracking-tight">
                Critical duties ({tasks.length})
              </h2>
              {!showAdd && (
                <button
                  type="button"
                  onClick={() => setShowAdd(true)}
                  className="rounded-lg bg-surface px-3 py-1.5 text-sm font-medium text-foreground ring-1 ring-border transition-colors hover:bg-surface-muted"
                >
                  Add a critical duty
                </button>
              )}
            </div>

            {showAdd && (
              <div className="mt-2">
                <AddTaskForm onAdd={onAddTask} />
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="mt-2 text-sm font-medium text-muted underline underline-offset-4"
                >
                  Close
                </button>
              </div>
            )}

            <div className="mt-3 space-y-4">
              {tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  viewer={user}
                  isTeamOwner={viewer.is_owner}
                  goal={summary.goal}
                  onSaveCheck={onSaveCheck}
                  onUpdateCheck={onUpdateCheck}
                  onSubmitAttempt={onSubmitAttempt}
                  onReview={onReview}
                  onRefresh={onRefresh}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
