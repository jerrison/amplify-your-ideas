"use client";

import { cellLabel, deputyColumnLabel, riskLabel } from "@/lib/radar";
import type { CellState, DeputyState, HeatmapRow, RadarMember, TeamSummary } from "@/lib/types";

type Props = {
  rows: HeatmapRow[];
  members: RadarMember[];
  summary: TeamSummary;
};

const CELL_STYLE: Record<CellState, string> = {
  owner: "bg-surface-muted text-foreground ring-1 ring-inset ring-border",
  verified: "bg-accent-soft text-accent",
  pending: "bg-warn-soft text-warn",
  failed: "bg-danger-soft text-danger",
  none: "bg-surface text-muted",
};

const CELL_GLYPH: Record<CellState, string> = {
  owner: "Owner",
  verified: "Passed",
  pending: "Waiting",
  failed: "Not passed",
  none: "—",
};

const DEPUTY_STYLE: Record<DeputyState, string> = {
  passed: CELL_STYLE.verified,
  pending: CELL_STYLE.pending,
  failed: CELL_STYLE.failed,
  none: CELL_STYLE.none,
};

export default function Heatmap({ rows, members, summary }: Props) {
  if (rows.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-surface px-4 py-6 text-sm text-muted">
        The heatmap appears once a critical duty is mapped.
      </p>
    );
  }

  return (
    // The focus ring sits on this frame because the pinned cells paint over a
    // ring drawn inside the scroll box.
    <div className="overflow-hidden rounded-xl border border-border bg-surface has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
      {/* "relative" keeps the visually hidden cell labels inside this scroll box;
          without it they sit against the page and widen it past the window.
          The height limit is what lets the heading row stay in view: a box that
          scrolls sideways pins its cells to itself, never to the page. */}
      <div
        role="region"
        aria-label="Risk heatmap table"
        tabIndex={0}
        className="relative isolate max-h-[clamp(16rem,70vh,42rem)] overflow-auto outline-none print:max-h-none"
      >
        {/* Borders are separate because collapsed ones stay behind when a pinned cell moves. */}
        <table className="w-full border-separate border-spacing-0 text-left text-sm">
          <caption className="sr-only">
            Risk heatmap: each critical duty against each team member, plus a Deputy column
          </caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky left-0 top-0 z-20 max-w-40 border-b border-r border-border bg-surface px-3 py-2.5 text-xs font-semibold text-muted sm:max-w-64"
              >
                Critical duty
              </th>
              {members.map((member) => (
                <th
                  key={member.user_id}
                  scope="col"
                  className="sticky top-0 z-10 border-b border-border bg-surface px-2 py-2.5 text-center text-xs font-semibold text-muted"
                >
                  <span className="block max-w-24 truncate">{member.display_name}</span>
                  <span className="block text-[11px] font-normal">
                    {member.role === "owner" ? "Team owner" : "Member"}
                  </span>
                </th>
              ))}
              <th
                scope="col"
                className="sticky top-0 z-10 border-b border-border bg-surface px-2 py-2.5 text-center text-xs font-semibold text-muted"
              >
                Deputy
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.task_id} className="group">
                <th
                  scope="row"
                  className="sticky left-0 z-10 min-w-40 max-w-40 border-b border-r border-border bg-surface px-3 py-2.5 align-top font-medium group-last:border-b-0 sm:min-w-0 sm:max-w-64"
                >
                  <span className="line-clamp-2 wrap-anywhere font-medium sm:block sm:truncate" title={row.title}>
                    {row.title}
                  </span>
                  <span className="mt-0.5 block text-xs font-normal text-muted">
                    Bus factor {row.bus_factor}
                  </span>
                  <span className="block text-xs font-normal text-muted">
                    {riskLabel(row.bus_factor, summary.goal)}
                  </span>
                </th>
                {row.cells.map((cell) => (
                  <td
                    key={cell.user_id}
                    className="border-b border-border px-1.5 py-2 text-center align-middle group-last:border-b-0"
                  >
                    <span
                      title={`${row.title} — ${cell.display_name}: ${cellLabel(cell.state)}`}
                      className={`inline-flex min-w-16 items-center justify-center rounded-md px-2 py-1 text-xs font-medium ${CELL_STYLE[cell.state]}`}
                    >
                      <span aria-hidden="true">{CELL_GLYPH[cell.state]}</span>
                      <span className="sr-only">
                        {cell.display_name}: {cellLabel(cell.state)}
                      </span>
                    </span>
                  </td>
                ))}
                <td className="border-b border-border px-1.5 py-2 text-center align-middle group-last:border-b-0">
                  <span
                    title={`${row.title} — Deputy: ${deputyColumnLabel(row.deputy)}`}
                    className={`inline-flex min-w-16 items-center justify-center rounded-md px-2 py-1 text-xs font-medium ${DEPUTY_STYLE[row.deputy]}`}
                  >
                    <span aria-hidden="true">{deputyColumnLabel(row.deputy)}</span>
                    <span className="sr-only">Deputy: {deputyColumnLabel(row.deputy)}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border px-3 py-2 text-xs text-muted">
        <span className="font-medium text-foreground">Legend</span>
        <span className="inline-flex items-center gap-1.5">
          <span className={`rounded-sm px-1.5 py-0.5 ${CELL_STYLE.owner}`}>Owner</span>
          the one who claims it
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className={`rounded-sm px-1.5 py-0.5 ${CELL_STYLE.verified}`}>Passed</span>
          passed the shadow check
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className={`rounded-sm px-1.5 py-0.5 ${CELL_STYLE.pending}`}>Waiting</span>
          waiting for review
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className={`rounded-sm px-1.5 py-0.5 ${CELL_STYLE.failed}`}>Not passed</span>
          not passed yet
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className={`rounded-sm px-1.5 py-0.5 ${CELL_STYLE.none}`}>Not run</span>
          deputy has not answered
        </span>
      </div>
    </div>
  );
}
