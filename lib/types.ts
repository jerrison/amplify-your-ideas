export type SessionUser = {
  id: string;
  name: string;
  email: string;
};

// What POST /api/demo-session answers: a short-lived Data API token and its
// remaining life in seconds.
export type DemoSession = {
  token: string;
  expiresIn: number;
  user: SessionUser;
};

export type RiskLevel = "high" | "medium" | "low";
export type AttemptResult = "pending" | "passed" | "failed";
export type AttemptKind = "peer" | "deputy";
export type DeputyState = "passed" | "pending" | "failed" | "none";
export type CellState = "owner" | "verified" | "pending" | "failed" | "none";

export type TeamSummary = {
  tasks: number;
  members: number;
  goal: number;
  bus_factor: number;
  at_risk: number;
  thin: number;
  covered: number;
  coverage_percent: number;
};

export type TeamInfo = {
  id: number;
  name: string;
  description: string;
  owner_id: string;
  join_code: string | null;
  created_at: string;
};

export type RadarTeamCard = {
  team: TeamInfo;
  role: "owner" | "member";
  summary: TeamSummary;
};

export type RadarMember = {
  user_id: string;
  display_name: string;
  role: "owner" | "member";
  joined_at: string;
  verified_tasks: number;
};

export type ShadowCheck = {
  id: number;
  question_1: string;
  question_2: string;
  question_3: string;
  source: "manual" | "bedrock";
  created_by: string;
  updated_at: string;
};

export type Attempt = {
  id: number;
  kind: AttemptKind;
  peer_id: string | null;
  peer_name: string;
  answer_1: string;
  answer_2: string;
  answer_3: string;
  result: AttemptResult;
  reviewed_by: string | null;
  reviewed_by_name: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

// The live lock on a duty: the teammate answering it while nobody else starts
// on it. A released lock is not part of the radar payload.
export type DutyLock = {
  id: number;
  holder_id: string;
  holder_name: string;
  created_at: string;
};

export type RadarTask = {
  id: number;
  title: string;
  notes: string;
  owner_id: string;
  owner_name: string;
  created_at: string;
  bus_factor: number;
  lock: DutyLock | null;
  check: ShadowCheck | null;
  attempts: Attempt[];
};

export type HeatmapCell = {
  user_id: string;
  display_name: string;
  state: CellState;
};

export type HeatmapRow = {
  task_id: number;
  title: string;
  bus_factor: number;
  deputy: DeputyState;
  cells: HeatmapCell[];
};

// The sprint's start and the summary as it read at that moment. Both are null
// until the team owner starts a sprint.
export type SprintInfo = {
  started_at: string | null;
  before: TeamSummary | null;
};

export type RadarData = {
  team: TeamInfo;
  viewer: { user_id: string; is_owner: boolean };
  members: RadarMember[];
  summary: TeamSummary;
  sprint: SprintInfo;
  tasks: RadarTask[];
  heatmap: HeatmapRow[];
};
