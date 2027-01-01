// The seeded demo team from seed.sql, as public.team_radar() returns its
// heatmap: Riverside Property Management's 12 teammates and 24 duties, with
// each duty's claimant and the shadow checks passed or waiting for review.

import type { CellState, HeatmapRow, RadarMember, TeamSummary } from "@/lib/types";

const people = [
  ["dana", "Dana Ruiz"],
  ["maya", "Maya Patel"],
  ["jordan", "Jordan Lee"],
  ["alex", "Alex Rivera"],
  ["priya", "Priya Nair"],
  ["sam", "Sam Okafor"],
  ["elena", "Elena Brooks"],
  ["marcus", "Marcus Chen"],
  ["hannah", "Hannah Kim"],
  ["omar", "Omar Haddad"],
  ["tessa", "Tessa Nguyen"],
  ["liam", "Liam Byrne"],
] as const;

type Key = (typeof people)[number][0];

// [claimant, title, teammates who passed, teammates waiting for review]
const duties: [Key, string, Key[], Key[]][] = [
  ["dana", "Run month-end owner statements", ["maya", "jordan"], []],
  ["maya", "Reconcile the trust account", ["dana", "jordan"], []],
  ["priya", "Collect rent and post payments", ["elena", "sam"], []],
  ["alex", "Screen and approve rental applications", ["hannah", "tessa"], []],
  ["jordan", "File work orders for the west buildings", ["alex", "dana"], []],
  ["marcus", "Issue security deposit refunds", ["omar", "hannah"], []],
  ["sam", "Process vendor invoices and payments", ["liam", "alex"], []],
  ["hannah", "Schedule move-in and move-out inspections", ["tessa", "jordan"], []],
  ["tessa", "Run the eviction filing process", ["dana", "marcus"], []],
  ["dana", "File the annual trust account report", ["sam", "priya"], []],
  ["omar", "Coordinate emergency maintenance calls", ["priya", "sam"], []],
  ["liam", "Handle fair housing complaints", ["dana", "elena"], []],
  ["maya", "Prepare the annual operating budget", ["omar", "tessa"], []],
  ["elena", "Renew vendor and insurance contracts", ["jordan", "marcus"], []],
  ["priya", "Audit rent rolls against leases", ["hannah", "liam"], []],
  ["alex", "Coordinate unit turns between tenants", ["maya", "omar"], []],
  ["sam", "Send delinquency notices and set up payment plans", ["dana"], []],
  ["hannah", "Handle utility billing and transfers", ["omar"], []],
  ["omar", "Maintain the spare key and lockbox log", ["elena"], ["marcus"]],
  ["tessa", "Run the resident portal and send notices", ["priya"], []],
  ["marcus", "Submit property tax and insurance renewals", [], []],
  ["liam", "Manage the HOA and condo board liaison", [], []],
  ["elena", "Prepare and sign lease renewals", [], []],
  ["jordan", "Onboard new vendors and collect W-9s", [], []],
];

export const demoMembers: RadarMember[] = people.map(([key, name]) => ({
  user_id: key,
  display_name: name,
  role: key === "dana" ? "owner" : "member",
  joined_at: "2026-11-30T00:00:00.000Z",
  verified_tasks: duties.filter(([, , passed]) => passed.includes(key)).length,
}));

function cellState(key: Key, claimant: Key, passed: Key[], waiting: Key[]): CellState {
  if (key === claimant) return "owner";
  if (passed.includes(key)) return "verified";
  if (waiting.includes(key)) return "pending";
  return "none";
}

// team_radar() orders heatmap rows by bus factor, then by when the duty was
// created, which is seed order.
export const demoRows: HeatmapRow[] = duties
  .map(([claimant, title, passed, waiting], index) => ({
    task_id: index + 1,
    title,
    bus_factor: 1 + passed.length,
    deputy: "none" as const,
    cells: people.map(([key, name]) => ({
      user_id: key,
      display_name: name,
      state: cellState(key, claimant, passed, waiting),
    })),
  }))
  .sort((a, b) => a.bus_factor - b.bus_factor || a.task_id - b.task_id);

// The seed's README figures for now: 4 single points, 4 thin, 16 covered, 75%.
export const demoSummary: TeamSummary = {
  tasks: 24,
  members: 12,
  goal: 3,
  bus_factor: 1,
  at_risk: 4,
  thin: 4,
  covered: 16,
  coverage_percent: 75,
};
