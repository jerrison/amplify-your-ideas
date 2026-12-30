<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## How agents work here

- **Approval** is given in chat, never by a ticket. Needs the user's own words each time: publishing, distributing or releasing the app, spending money, or changing the deployed app or its data. A direct-pull-request task approves pushing its branch and opening its pull request. Merging always requires the captain's click on the merge card; an agent never merges on its own.
- **Private:** keep keys, passwords, API tokens, and user or team data out of every commit, ticket, comment and pull request. Name the thing and leave its value out.

### Ticket flow

Linear is the ledger: the session that talks to the user gives every decision and every piece of work a line there in the same turn, and a subagent reports its choices, findings and leftovers to that session. The ticket holds the spec; the pull request holds the evidence. Read `docs/agents/ticket-flow.md` when a request comes from Linear, and before ending a turn that decided, started, merged, released, found or put off something, or that stops on something only the user can give.

- Project: **AWS - Amplify Your Ideas** (team `GTD`, project id `3ae828b2-593b-4484-b884-3b5d8a30a201`)
- Rules for the whole project go on a dedicated issue in that project named **Decisions that hold for the whole project**.

### Pull requests

A change gets a branch of its own from fresh `main` and reaches `main` through one direct pull request. The captain merges it by clicking the merge card once its checks and its review are settled. A subagent builds on the branch it was given and reports its tip: it pushes and opens only when its brief says so, and never merges. Read `docs/agents/pull-requests.md` before the first commit of a change, before each push, before a merge, and when a review comment arrives.

- Review bot: Greptile, `docs/agents/greptile.md`
- **Every Greptile issue is addressed before merging:** each one fixed test-first, or replied to in its thread with the reason the change stands; every thread resolved and Greptile's review of the tip ended or its page says to stop; never merge with an open Greptile thread.
- Record the checks that ran on the tip, their results, and anything not checked in the pull request's evidence.

### Next.js app and project docs

Bus Factor Radar is a Next.js App Router application backed by AWS Amplify Gen 3. The frontend and API routes live in `app/`, shared helpers in `lib/`, database migrations in `migrations/`, and executable checks in `scripts/`. Read `README.md` for the architecture, domain language, setup and checks before changing the app.

- `docs/research/` holds dated, sourced product and hackathon research; it is evidence, not a statement of current app behavior.
- `docs/submission/` holds the submission checklist, article, video script, media and skill proof. Keep public claims and links there consistent with changes that affect them.
- Deployed AWS resources use **`us-east-2`**. Pass `--region us-east-2` to Amplify Gen 3 commands that accept a region; older examples may name another region.

## Agent skills

### Issue tracker

Issues live in Linear, project AWS - Amplify Your Ideas (team `GTD`), not GitHub Issues. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage labels, mapped to Linear labels. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `README.md`, `docs/research/` and `docs/submission/`. See `docs/agents/domain.md`.
