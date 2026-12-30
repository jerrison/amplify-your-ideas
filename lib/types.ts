export type ItemStatus = "open" | "in_progress" | "handed_over";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
};

export type Handoff = {
  id: number;
  owner_id: string;
  title: string;
  description: string;
  join_code: string;
  incoming_owner_id: string | null;
  created_at: string;
};

export type HandoffMember = {
  handoff_id: number;
  user_id: string;
  role: "owner" | "member";
  display_name: string;
  joined_at: string;
};

export type HandoffItem = {
  id: number;
  handoff_id: number;
  title: string;
  notes: string;
  status: ItemStatus;
  created_by: string;
  created_at: string;
};

export type HandoffQuestion = {
  id: number;
  handoff_id: number;
  item_id: number;
  asked_by: string;
  body: string;
  answer: string | null;
  answered_by: string | null;
  answered_at: string | null;
  created_at: string;
};

export type WorkspaceData = {
  handoffs: Handoff[];
  members: HandoffMember[];
  items: HandoffItem[];
  questions: HandoffQuestion[];
};
