import type { AttemptResult, CellState, DeputyState, RadarData, RadarTask, RiskLevel } from "./types";

// The demo account is public by design: these values are inlined in the
// browser bundle so the "Try the demo" button can sign in without a password.
// Point them at a demo-only account, never at a real person's login.
export const DEMO_EMAIL = process.env.NEXT_PUBLIC_DEMO_EMAIL ?? "";
export const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_PASSWORD ?? "";

export function demoConfigured(): boolean {
  return Boolean(DEMO_EMAIL && DEMO_PASSWORD);
}

export function riskLevel(busFactor: number, goal: number): RiskLevel {
  if (busFactor <= 1) return "high";
  if (busFactor >= goal) return "low";
  return "medium";
}

export function riskLabel(busFactor: number, goal: number): string {
  const level = riskLevel(busFactor, goal);
  if (level === "high") return "Single point of failure";
  if (level === "medium") return "Thin cover";
  return "Covered";
}

export function cellLabel(state: CellState): string {
  switch (state) {
    case "owner":
      return "Owns this task";
    case "verified":
      return "Passed the shadow check";
    case "pending":
      return "Shadow check waiting for review";
    case "failed":
      return "Shadow check not passed yet";
    default:
      return "Not checked";
  }
}

export function deputyColumnLabel(state: DeputyState): string {
  switch (state) {
    case "passed":
      return "Passed";
    case "pending":
      return "Waiting";
    case "failed":
      return "Not passed";
    default:
      return "Not run";
  }
}

export type SprintColumn = "open" | "locked" | "waiting" | "covered";

export function sprintColumnLabel(column: SprintColumn): string {
  switch (column) {
    case "open":
      return "Open";
    case "locked":
      return "Locked";
    case "waiting":
      return "Waiting for review";
    default:
      return "Covered";
  }
}

// Where a duty sits on the sprint board. A covered duty is finished with the
// sprint. Below the goal, the next thing to happen comes first: an attempt
// waiting for its review, then a live lock, then the duty is open for anyone.
export function sprintColumn(task: RadarTask, goal: number): SprintColumn {
  if (task.bus_factor >= goal) return "covered";
  if (task.attempts.some((attempt) => attempt.result === "pending")) return "waiting";
  if (task.lock) return "locked";
  return "open";
}

export type SprintBoard = Record<SprintColumn, RadarTask[]>;

export function buildSprintBoard(radar: RadarData): SprintBoard {
  const board: SprintBoard = { open: [], locked: [], waiting: [], covered: [] };
  for (const task of radar.tasks) {
    board[sprintColumn(task, radar.summary.goal)].push(task);
  }
  return board;
}

export function attemptLabel(result: AttemptResult): string {
  switch (result) {
    case "passed":
      return "Passed";
    case "failed":
      return "Not passed";
    default:
      return "Waiting for review";
  }
}

export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export type PlanPeer = {
  userId: string;
  name: string;
  verifiedTasks: number;
};

export type PlanItem = {
  taskId: number;
  title: string;
  ownerName: string;
  busFactor: number;
  goal: number;
  level: RiskLevel;
  needed: number;
  suggested: PlanPeer[];
  inProgress: string[];
  lockHolder: string | null;
};

// The plan is derived from the same radar payload the score comes from, so
// the page and the export always agree. Peers who already passed, have a
// pending attempt or hold the duty's lock are left out of the suggestion;
// among the rest, the teammate verified on the fewest tasks goes first, then
// whoever joined earlier, then user id, so the order is stable for the same
// data.
export function buildPlan(radar: RadarData): PlanItem[] {
  const { summary, members, tasks } = radar;
  const items: PlanItem[] = [];
  for (const task of tasks) {
    if (task.bus_factor >= summary.goal) continue;
    const taken = new Set(
      task.attempts
        .filter(
          (attempt) =>
            attempt.kind !== "deputy" &&
            (attempt.result === "passed" || attempt.result === "pending"),
        )
        .map((attempt) => attempt.peer_id)
        .filter((peerId): peerId is string => peerId !== null),
    );
    if (task.lock) taken.add(task.lock.holder_id);
    const inProgress = task.attempts
      .filter((attempt) => attempt.result === "pending")
      .map((attempt) => attempt.peer_name);
    const needed = Math.max(summary.goal - task.bus_factor, 0);
    const candidates = members
      .filter((member) => member.user_id !== task.owner_id && !taken.has(member.user_id))
      .sort(
        (a, b) =>
          a.verified_tasks - b.verified_tasks ||
          a.joined_at.localeCompare(b.joined_at) ||
          a.user_id.localeCompare(b.user_id),
      );
    items.push({
      taskId: task.id,
      title: task.title,
      ownerName: task.owner_name,
      busFactor: task.bus_factor,
      goal: summary.goal,
      level: riskLevel(task.bus_factor, summary.goal),
      needed,
      suggested: candidates.slice(0, needed).map((member) => ({
        userId: member.user_id,
        name: member.display_name,
        verifiedTasks: member.verified_tasks,
      })),
      inProgress,
      lockHolder: task.lock?.holder_name ?? null,
    });
  }
  return items;
}

export function buildCrossTrainingPlan(radar: RadarData): string {
  const { team, summary, members } = radar;
  const plan = buildPlan(radar);
  const lines: string[] = [];
  lines.push(`# Cross-training plan: ${team.name}`);
  lines.push("");
  lines.push(
    `Bus factor ${summary.bus_factor} of ${summary.goal} · ${summary.coverage_percent}% coverage · ${plural(summary.tasks, "critical duty", "critical duties")} · ${plural(summary.at_risk, "single point of failure", "single points of failure")}`,
  );
  lines.push("");
  lines.push(
    `A task's bus factor is 1 plus the number of teammates who passed its shadow check, plus 1 when a deputy's answers were passed. A task is covered at ${summary.goal}.`,
  );
  lines.push("");
  lines.push("## Team");
  lines.push("");
  for (const member of members) {
    lines.push(
      `- ${member.display_name}${member.role === "owner" ? " (team owner)" : ""} — verified on ${plural(member.verified_tasks, "task", "tasks")}`,
    );
  }
  lines.push("");
  if (plan.length === 0) {
    lines.push(
      summary.tasks === 0
        ? "No critical duties are mapped yet. Add the tasks that stop when one person is out."
        : "Every task has reached the team goal. No cross-training is needed right now.",
    );
    return lines.join("\n").trimEnd() + "\n";
  }
  lines.push("## Tasks to cross-train");
  lines.push("");
  for (const item of plan) {
    lines.push(
      `### ${item.title} — bus factor ${item.busFactor} of ${item.goal} (${riskLabel(item.busFactor, item.goal)})`,
    );
    lines.push("");
    lines.push(`Owner: ${item.ownerName}`);
    if (item.lockHolder) {
      lines.push(`Locked: ${item.lockHolder} is on this duty now.`);
    }
    if (item.inProgress.length > 0) {
      lines.push(`In progress: ${item.inProgress.join(", ")} — shadow check waiting for review`);
    }
    if (item.suggested.length > 0) {
      lines.push(
        `Ask ${item.suggested
          .map(
            (peer) =>
              `${peer.name} (verified on ${plural(peer.verifiedTasks, "task", "tasks")})`,
          )
          .join(", ")} to pass the shadow check.`,
      );
    } else if (item.inProgress.length === 0 && !item.lockHolder) {
      lines.push("No other teammate is free to ask yet. Share the join code with a teammate.");
    }
    lines.push("");
    lines.push(
      "Steps: 1) the owner walks the teammate through the task notes. 2) The teammate answers the three shadow-check questions. 3) The owner or team owner marks the attempt passed.",
    );
    lines.push("");
  }
  lines.push(
    "Exported from Bus Factor Radar. The score comes from verified shadow checks, and the join code is never included.",
  );
  return lines.join("\n").trimEnd() + "\n";
}

const MAX_DRAFT_QUESTION = 500;
const MAX_DEPUTY_ANSWER = 2000;
const NOT_IN_THE_NOTES = "Not in the notes";

// Models add numbering, bullets, a preamble or quotes; keep only the question
// text so the three fields can be saved as they are. Numbered or bulleted lines
// win when there are at least three of them, so a preamble is dropped; fewer
// than three usable questions is a refusal, never a partial draft.
export function parseDraftedQuestions(text: string): string[] | null {
  const raw = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const bulleted = raw.filter((line) => /^(?:[-*•]|\d+[.)]|[a-c][.)])\s+/i.test(line));
  const source = bulleted.length >= 3 ? bulleted : raw;
  const questions = source
    .map((line) =>
      line
        .replace(/^(?:[-*•]|\d+[.)]|[a-c][.)])\s+/i, "")
        .replace(/^["“](.*)["”]$/, "$1")
        .trim(),
    )
    .filter((line) => line.length >= 3);
  if (questions.length < 3) return null;
  return questions.slice(0, 3).map((line) => line.slice(0, MAX_DRAFT_QUESTION));
}

function deputyAnswerLine(line: string): string {
  const text = line
    .replace(/^(?:[-*•]|\d+[.)]|[a-c][.)])\s+/i, "")
    .replace(/^["\u201c](.*)["\u201d]$/, "$1")
    .trim();
  if (/^not in the notes\.?$/i.test(text)) return NOT_IN_THE_NOTES;
  return text.slice(0, MAX_DEPUTY_ANSWER);
}

// A numbered or bulleted reply is a list. It is kept only when it has exactly
// three marked lines. Fewer would store a preamble; more would let a sub-bullet
// shift the later answers. An unnumbered reply is kept only when it is exactly
// three lines. The refusal phrase is shorter than a question, so it is still kept.
export function parseDeputyAnswers(text: string): string[] | null {
  const raw = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const marked = raw.filter((line) => /^(?:[-*•]|\d+[.)]|[a-c][.)])\s+/i.test(line));
  const source = marked.length > 0 ? marked : raw;
  if (marked.length > 0 && marked.length !== 3) return null;
  if (marked.length === 0 && raw.length !== 3) return null;
  const answers = source.map(deputyAnswerLine).filter((line) => line.length >= 1);
  if (answers.length !== 3) return null;
  return answers;
}

export function formatDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

type ErrorLike = { code?: string; status?: number } | null | undefined;

export function describeDataError(error: ErrorLike, fallback: string): string {
  if (!error) return fallback;
  if (error.status === 0) {
    return "Can't reach the server. Check your connection and try again.";
  }
  switch (error.code) {
    case "P0002":
      return "No team matches that join code.";
    case "42501":
      return "You don't have permission to do that.";
    case "WRITE_CONFLICT":
      return "That change was not allowed.";
    default:
      return fallback;
  }
}

// claim_duty answers P0002 for a duty that was deleted, while the shared
// P0002 text belongs to join_team; keep the lock message about the duty.
export function describeClaimDutyError(error: ErrorLike): string {
  if (error && error.code === "P0002") {
    return "That duty is no longer there. The board will refresh.";
  }
  return describeDataError(error, "Couldn't lock that duty. Try again.");
}

// claim_duty returns no id when the duty already has a live lock, whether a
// teammate holds it or the caller holds it from another tab.
export function claimDutyErrorMessage(lockId: number | null | undefined): string | null {
  if (lockId === null || lockId === undefined) {
    return "That duty is already locked. The board shows who holds it.";
  }
  return null;
}

export function describeAuthError(error: ErrorLike, fallback: string): string {
  if (!error) return fallback;
  if (error.status === 0) {
    return "Can't reach the server. Check your connection and try again.";
  }
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password don't match.";
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account already exists for that email. Sign in instead.";
    case "PASSWORD_TOO_SHORT":
      return "Use a password of at least 8 characters.";
    case "EMAIL_NOT_VERIFIED":
      return "Verify your email address first, then sign in.";
    case "INVALID_EMAIL":
      return "Enter a valid email address.";
    default:
      return fallback;
  }
}
