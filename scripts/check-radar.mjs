// Deterministic checks for the pure radar helpers: risk labels, the
// cross-training plan and its Markdown export, and the Bedrock draft parser.
// No backend or network needed; run with `node scripts/check-radar.mjs`.
// Node strips the TypeScript types from lib/radar.ts directly (Node 24+).

import {
  buildCrossTrainingPlan,
  buildPlan,
  buildSprintBoard,
  cellLabel,
  claimDutyErrorMessage,
  deputyColumnLabel,
  describeClaimDutyError,
  parseDeputyAnswers,
  parseDraftedQuestions,
  riskLabel,
  riskLevel,
  sprintColumn,
  sprintColumnLabel,
} from "../lib/radar.ts";

const failures = [];
function check(name, ok, detail = "") {
  if (ok) {
    console.log(`ok   ${name}`);
  } else {
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
    failures.push(name);
  }
}

// Risk labels.
check("bus factor 1 is a single point of failure", riskLevel(1, 3) === "high" && riskLabel(1, 3) === "Single point of failure");
check("bus factor 2 of a goal of 3 is thin cover", riskLevel(2, 3) === "medium" && riskLabel(2, 3) === "Thin cover");
check("bus factor at the goal is covered", riskLevel(3, 3) === "low" && riskLabel(3, 3) === "Covered");
check("a two-person team is covered at bus factor 2", riskLevel(2, 2) === "low" && riskLabel(2, 2) === "Covered");
check("a solo team's task is still a single point of failure", riskLevel(1, 2) === "high");
check("cell labels name every state", cellLabel("owner") === "Owns this task" && cellLabel("verified") === "Passed the shadow check" && cellLabel("pending") === "Shadow check waiting for review" && cellLabel("failed") === "Shadow check not passed yet" && cellLabel("none") === "Not checked");

// A three-person team matching the demo seed.
function attempt(overrides) {
  return {
    id: 1,
    peer_id: "maya",
    peer_name: "Maya Patel",
    answer_1: "a",
    answer_2: "b",
    answer_3: "c",
    result: "passed",
    reviewed_by: "dana",
    reviewed_by_name: "Dana Ruiz",
    reviewed_at: "2026-12-29T10:00:00.000Z",
    created_at: "2026-12-28T10:00:00.000Z",
    updated_at: "2026-12-29T10:00:00.000Z",
    ...overrides,
  };
}

const members = [
  { user_id: "dana", display_name: "Dana Ruiz", role: "owner", joined_at: "2026-12-01T00:00:00.000Z", verified_tasks: 0 },
  { user_id: "maya", display_name: "Maya Patel", role: "member", joined_at: "2026-12-02T00:00:00.000Z", verified_tasks: 1 },
  { user_id: "jordan", display_name: "Jordan Lee", role: "member", joined_at: "2026-12-03T00:00:00.000Z", verified_tasks: 0 },
];

function task(overrides) {
  return {
    id: 1,
    title: "Run month-end owner statements",
    notes: "Export, check the trust account, email owners.",
    owner_id: "dana",
    owner_name: "Dana Ruiz",
    created_at: "2026-12-01T00:00:00.000Z",
    bus_factor: 1,
    lock: null,
    check: null,
    attempts: [],
    ...overrides,
  };
}

const radar = {
  team: {
    id: 1,
    name: "Riverside Property Management",
    description: "Twelve-person office.",
    owner_id: "dana",
    join_code: "DEMO42",
    created_at: "2026-12-01T00:00:00.000Z",
  },
  viewer: { user_id: "dana", is_owner: true },
  members,
  summary: { tasks: 3, members: 3, goal: 3, bus_factor: 1, at_risk: 2, thin: 1, covered: 0, coverage_percent: 17 },
  sprint: { started_at: null, before: null },
  tasks: [
    task({
      id: 1,
      bus_factor: 2,
      attempts: [attempt({ id: 1 }), attempt({ id: 2, peer_id: "jordan", peer_name: "Jordan Lee", result: "pending", reviewed_by: null, reviewed_by_name: null, reviewed_at: null })],
    }),
    task({
      id: 2,
      title: "Reconcile the trust account",
      owner_id: "maya",
      owner_name: "Maya Patel",
      bus_factor: 1,
      attempts: [attempt({ id: 3, peer_id: "jordan", peer_name: "Jordan Lee", result: "failed", reviewed_by: "maya", reviewed_by_name: "Maya Patel" })],
    }),
    task({
      id: 3,
      title: "File work orders for the west buildings",
      owner_id: "jordan",
      owner_name: "Jordan Lee",
      bus_factor: 3,
      attempts: [
        attempt({ id: 4, peer_id: "dana", peer_name: "Dana Ruiz", reviewed_by: "jordan", reviewed_by_name: "Jordan Lee" }),
        attempt({ id: 5, peer_id: "maya", peer_name: "Maya Patel", reviewed_by: "jordan", reviewed_by_name: "Jordan Lee" }),
      ],
    }),
  ],
  heatmap: [],
};

const plan = buildPlan(radar);
check("plan lists only duties below the goal", plan.length === 2 && plan[0].taskId === 1 && plan[1].taskId === 2, JSON.stringify(plan.map((item) => item.taskId)));
check(
  "duty 1: a pending peer is in progress, no one else is suggested",
  plan[0].needed === 1 && plan[0].suggested.length === 0 && plan[0].inProgress.length === 1 && plan[0].inProgress[0] === "Jordan Lee",
  JSON.stringify(plan[0]),
);
check(
  "duty 2: a failed peer can retry and the least cross-trained teammate goes first",
  plan[1].needed === 2 &&
    plan[1].suggested.length === 2 &&
    plan[1].suggested[0].name === "Dana Ruiz" &&
    plan[1].suggested[1].name === "Jordan Lee" &&
    plan[1].level === "high",
  JSON.stringify(plan[1]),
);

check("a plan without locks names no lock holder", plan.every((item) => item.lockHolder === null), JSON.stringify(plan.map((item) => item.lockHolder)));

// Sprint board: where each duty sits while a teammate answers its shadow check.
check(
  "board columns are named",
  sprintColumnLabel("open") === "Open" &&
    sprintColumnLabel("locked") === "Locked" &&
    sprintColumnLabel("waiting") === "Waiting for review" &&
    sprintColumnLabel("covered") === "Covered",
);

const locked = { id: 9, holder_id: "maya", holder_name: "Maya Patel", created_at: "2026-12-29T08:00:00.000Z" };
const pendingByJordan = attempt({ id: 6, peer_id: "jordan", peer_name: "Jordan Lee", result: "pending", reviewed_by: null, reviewed_by_name: null, reviewed_at: null });
const openDuty = task({ id: 1, bus_factor: 1 });
const waitingDuty = task({ id: 2, title: "Reconcile the trust account", owner_id: "maya", owner_name: "Maya Patel", bus_factor: 2, attempts: [pendingByJordan] });
const lockedDuty = task({ id: 3, title: "File work orders for the west buildings", owner_id: "jordan", owner_name: "Jordan Lee", bus_factor: 1, lock: locked });
const coveredDuty = task({ id: 4, title: "Collect rent and post payments", bus_factor: 3 });
check("a duty below the goal with no lock and no pending attempt is open", sprintColumn(openDuty, 3) === "open");
check("a duty below the goal with a live lock is locked", sprintColumn(lockedDuty, 3) === "locked");
check("a duty below the goal with an attempt waiting for review is waiting", sprintColumn(waitingDuty, 3) === "waiting");
check("a duty at the goal is covered", sprintColumn(coveredDuty, 3) === "covered");
check(
  "the review comes before the lock: a locked duty whose holder has answered is waiting",
  sprintColumn({ ...lockedDuty, attempts: [pendingByJordan] }, 3) === "waiting",
);
check("a covered duty stays covered even with a lock left on it", sprintColumn({ ...coveredDuty, lock: locked }, 3) === "covered");

const board = buildSprintBoard({ ...radar, summary: { ...radar.summary, goal: 3 }, tasks: [openDuty, waitingDuty, lockedDuty, coveredDuty] });
check(
  "the board holds one duty per column",
  board.open.length === 1 && board.open[0].id === 1 && board.waiting.length === 1 && board.waiting[0].id === 2 && board.locked.length === 1 && board.locked[0].id === 3 && board.covered.length === 1 && board.covered[0].id === 4,
  JSON.stringify(Object.fromEntries(Object.entries(board).map(([column, tasks]) => [column, tasks.map((item) => item.id)]))),
);

const lockedPlan = buildPlan({ ...radar, summary: { ...radar.summary, goal: 3 }, tasks: [openDuty, waitingDuty, lockedDuty, coveredDuty] });
check(
  "the plan names the lock holder and asks someone else",
  lockedPlan.length === 3 &&
    lockedPlan[2].taskId === 3 &&
    lockedPlan[2].lockHolder === "Maya Patel" &&
    lockedPlan[2].suggested.length === 1 &&
    lockedPlan[2].suggested[0].name === "Dana Ruiz",
  JSON.stringify(lockedPlan[2]),
);
check(
  "the export names the lock holder",
  buildCrossTrainingPlan({ ...radar, summary: { ...radar.summary, goal: 3 }, tasks: [openDuty, waitingDuty, lockedDuty, coveredDuty] }).includes("Locked: Maya Patel is on this duty now."),
);
const heldOnlyRadar = {
  ...radar,
  members: members.slice(0, 2),
  summary: { tasks: 1, members: 2, goal: 2, bus_factor: 1, at_risk: 1, thin: 0, covered: 0, coverage_percent: 0 },
  tasks: [task({ id: 7, title: "Reconcile the trust account", owner_id: "dana", owner_name: "Dana Ruiz", bus_factor: 1, lock: locked })],
};
const heldOnlyPlan = buildPlan(heldOnlyRadar);
const heldOnlyMarkdown = buildCrossTrainingPlan(heldOnlyRadar);
check(
  "when the lock holder is the only other teammate, the plan names the holder and the export does not advise sharing the join code",
  heldOnlyPlan.length === 1 &&
    heldOnlyPlan[0].lockHolder === "Maya Patel" &&
    heldOnlyPlan[0].suggested.length === 0 &&
    heldOnlyMarkdown.includes("Locked: Maya Patel is on this duty now.") &&
    !heldOnlyMarkdown.includes("Share the join code"),
  heldOnlyMarkdown,
);

const markdown = buildCrossTrainingPlan(radar);
check("export opens with the team name", markdown.startsWith("# Cross-training plan: Riverside Property Management\n"));
check(
  "export carries the score line",
  markdown.includes("Bus factor 1 of 3 · 17% coverage · 3 critical duties · 2 single points of failure"),
  markdown.split("\n").slice(0, 5).join(" | "),
);
check(
  "export lists the duty to cross-train with its suggested peers",
  markdown.includes("### Reconcile the trust account — bus factor 1 of 3 (Single point of failure)") &&
    markdown.includes("Ask Dana Ruiz (verified on 0 tasks), Jordan Lee (verified on 0 tasks) to pass the shadow check."),
);
check("export notes the attempt in progress", markdown.includes("In progress: Jordan Lee — shadow check waiting for review"));
check("export leaves out a covered duty", !markdown.includes("File work orders for the west buildings — bus factor"));
check("export never includes the join code", !markdown.includes("DEMO42") && !markdown.includes(radar.team.join_code));
check("export ends with a newline", markdown.endsWith("\n") && !markdown.endsWith("\n\n"));

const emptyRadar = { ...radar, summary: { ...radar.summary, tasks: 0, bus_factor: 0, at_risk: 0, thin: 0, covered: 0, coverage_percent: 0 }, tasks: [] };
check(
  "export for an empty team says nothing is mapped yet",
  buildCrossTrainingPlan(emptyRadar).includes("No critical duties are mapped yet."),
);
const coveredRadar = {
  ...radar,
  summary: { ...radar.summary, bus_factor: 3, at_risk: 0, thin: 0, covered: 1, coverage_percent: 100 },
  tasks: [task({ id: 3, bus_factor: 3 })],
};
check(
  "export for a covered team says no cross-training is needed",
  buildCrossTrainingPlan(coveredRadar).includes("Every task has reached the team goal. No cross-training is needed right now."),
);

// Duty lock claim messages.
check(
  "a deleted duty's lock error says the duty is gone, not the join code",
  describeClaimDutyError({ code: "P0002" }) === "That duty is no longer there. The board will refresh." &&
    describeClaimDutyError({ code: "42501" }) === "You don't have permission to do that." &&
    describeClaimDutyError({ code: "WRITE_CONFLICT" }) === "That change was not allowed." &&
    describeClaimDutyError(null) === "Couldn't lock that duty. Try again.",
  describeClaimDutyError({ code: "P0002" }),
);
check(
  "a lock request with no id reports the duty as already locked so the board can refresh",
  claimDutyErrorMessage(null) === "That duty is already locked. The board shows who holds it." &&
    claimDutyErrorMessage(undefined) === "That duty is already locked. The board shows who holds it." &&
    claimDutyErrorMessage(42) === null,
  String(claimDutyErrorMessage(null)),
);

// Draft parser.
check(
  "numbered questions are stripped of numbering",
  JSON.stringify(parseDraftedQuestions("1. Where is the export?\n2. What do you check?\n3. Who gets the email?")) ===
    JSON.stringify(["Where is the export?", "What do you check?", "Who gets the email?"]),
);
check(
  "a preamble is dropped when three numbered lines follow",
  JSON.stringify(parseDraftedQuestions("Here are three questions:\n1. Where is the export?\n2. What do you check?\n3. Who gets the email?")) ===
    JSON.stringify(["Where is the export?", "What do you check?", "Who gets the email?"]),
);
check(
  "bulleted and quoted questions are cleaned",
  JSON.stringify(parseDraftedQuestions("- “Where is the export?”\n- What do you check?\n- Who gets the email?")) ===
    JSON.stringify(["Where is the export?", "What do you check?", "Who gets the email?"]),
);
check("a plain three-line answer works", parseDraftedQuestions("Where is the export?\nWhat do you check?\nWho gets the email?")?.length === 3);
check("two questions are refused", parseDraftedQuestions("1. Where is the export?\n2. What do you check?") === null);
check("an empty answer is refused", parseDraftedQuestions("") === null);
check("long questions are cut to 500 characters", parseDraftedQuestions(`1. ${"a".repeat(600)}\n2. What do you check?\n3. Who gets the email?`)?.[0].length === 500);

// Deputy column labels and answer parser. The counted scope is what the
// approved plan selected; these labels are the heatmap words, and the parser
// keeps the required refusal phrase.
check(
  "deputy column uses Passed, Waiting, Not passed and Not run",
  deputyColumnLabel("passed") === "Passed" &&
    deputyColumnLabel("pending") === "Waiting" &&
    deputyColumnLabel("failed") === "Not passed" &&
    deputyColumnLabel("none") === "Not run",
);
check(
  "deputy answers keep Not in the notes and drop numbering",
  JSON.stringify(
    parseDeputyAnswers(
      "1. Export from the property system.\n2. Not in the notes.\n3. Email the owners by the 5th.",
    ),
  ) ===
    JSON.stringify([
      "Export from the property system.",
      "Not in the notes",
      "Email the owners by the 5th.",
    ]),
);
check(
  "a deputy answer of not in the notes with a period is normalized",
  parseDeputyAnswers("1. The trust account.\n2. not in the notes.\n3. The broker.")?.[1] === "Not in the notes",
);
check("two deputy answers are refused", parseDeputyAnswers("1. The trust account.\n2. The broker.") === null);
check(
  "a preamble plus two numbered deputy answers is refused",
  parseDeputyAnswers(
    "Here are the answers:\n1. Export from the property system.\n2. The trust account.",
  ) === null,
);
check(
  "a sub-bullet under a numbered deputy answer is refused",
  parseDeputyAnswers(
    "1. Export from the property system.\n  - from the owner portal\n2. The trust account.\n3. Not in the notes.",
  ) === null,
);
check(
  "an unnumbered deputy reply is kept only when it is exactly three lines",
  JSON.stringify(parseDeputyAnswers("The property system.\nThe trust account.\nThe broker.")) ===
    JSON.stringify(["The property system.", "The trust account.", "The broker."]) &&
    parseDeputyAnswers("The property system.\nThe trust account.\nThe broker.\nAlso the ledger.") === null,
);
const deputyPending = task({
  id: 9,
  bus_factor: 1,
  attempts: [attempt({ id: 9, kind: "deputy", peer_id: null, peer_name: "Deputy", result: "pending", reviewed_by: null, reviewed_by_name: null, reviewed_at: null })],
});
check("a pending deputy puts the duty in waiting for review", sprintColumn(deputyPending, 3) === "waiting");
check(
  "a pending deputy does not take a teammate out of the cross-training suggestion",
  buildPlan({
    ...radar,
    tasks: [deputyPending],
    summary: { ...radar.summary, goal: 3 },
  }).some((item) => item.suggested.some((peer) => peer.userId === "jordan")),
);

console.log(
  failures.length === 0
    ? "OK: all radar helper checks passed."
    : `FAILED: ${failures.length} check(s): ${failures.join(", ")}`,
);
process.exitCode = failures.length === 0 ? 0 : 1;
