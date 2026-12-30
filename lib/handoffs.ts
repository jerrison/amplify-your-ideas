import type {
  Handoff,
  HandoffItem,
  HandoffMember,
  HandoffQuestion,
  ItemStatus,
} from "./types";

export const ITEM_STATUSES: { value: ItemStatus; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "handed_over", label: "Handed over" },
];

export function statusLabel(status: ItemStatus): string {
  return ITEM_STATUSES.find((option) => option.value === status)?.label ?? status;
}

export function handedOverCount(items: HandoffItem[]): number {
  return items.filter((item) => item.status === "handed_over").length;
}

export function readinessPercent(items: HandoffItem[]): number {
  if (items.length === 0) return 0;
  return Math.round((handedOverCount(items) / items.length) * 100);
}

export function openQuestionCount(questions: HandoffQuestion[]): number {
  return questions.filter((question) => question.answer === null).length;
}

export function memberName(
  members: HandoffMember[],
  userId: string | null | undefined,
): string {
  if (!userId) return "Unassigned";
  const member = members.find((entry) => entry.user_id === userId);
  const name = member?.display_name?.trim();
  return name || "Member";
}

type ErrorLike = { code?: string; status?: number } | null | undefined;

export function describeDataError(error: ErrorLike, fallback: string): string {
  if (!error) return fallback;
  if (error.status === 0) {
    return "Can't reach the server. Check your connection and try again.";
  }
  switch (error.code) {
    case "P0002":
      return "No handoff matches that join code.";
    case "42501":
      return "You don't have permission to do that.";
    case "WRITE_CONFLICT":
      return "That change was not allowed.";
    default:
      return fallback;
  }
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

export function buildMarkdownSummary(
  handoff: Handoff,
  members: HandoffMember[],
  items: HandoffItem[],
  questions: HandoffQuestion[],
): string {
  const lines: string[] = [];
  const ready = readinessPercent(items);
  const handedOver = handedOverCount(items);
  const open = openQuestionCount(questions);

  lines.push(`# Baton handoff: ${handoff.title}`);
  lines.push("");
  if (handoff.description.trim()) {
    lines.push(handoff.description.trim());
    lines.push("");
  }
  lines.push(`- Relay readiness: ${ready}% (${handedOver} of ${items.length} responsibilities handed over)`);
  lines.push(`- Open questions: ${open}`);
  lines.push(`- Outgoing owner: ${memberName(members, handoff.owner_id)}`);
  lines.push(`- Incoming owner: ${memberName(members, handoff.incoming_owner_id)}`);
  lines.push(`- Join code: ${handoff.join_code}`);
  lines.push("");
  lines.push("## Responsibilities");
  lines.push("");

  if (items.length === 0) {
    lines.push("No responsibilities listed yet.");
    lines.push("");
    return lines.join("\n");
  }

  items.forEach((item, index) => {
    lines.push(`### ${index + 1}. ${item.title} — ${statusLabel(item.status)}`);
    lines.push("");
    if (item.notes.trim()) {
      lines.push(item.notes.trim());
      lines.push("");
    }
    const itemQuestions = questions.filter((question) => question.item_id === item.id);
    if (itemQuestions.length > 0) {
      lines.push("Questions:");
      for (const question of itemQuestions) {
        lines.push(`- Q: ${question.body} (asked by ${memberName(members, question.asked_by)})`);
        if (question.answer === null) {
          lines.push("  - A: Open");
        } else {
          lines.push(
            `  - A: ${question.answer} (answered by ${memberName(members, question.answered_by)})`,
          );
        }
      }
      lines.push("");
    }
  });

  return lines.join("\n").trimEnd() + "\n";
}
