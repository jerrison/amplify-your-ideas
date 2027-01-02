# Bus Factor Radar

**Find the tasks only one person can do, and prove who else can do them.** A team maps its critical duties; a teammate proves they can take one over by passing a short shadow check written by the person who claims it; a dashboard computes a live bus factor per duty from the checks that actually passed, a risk heatmap and a cross-training plan you can export.

Category tag for the Amplify Your Ideas hackathon: `#workplace-efficiency`

- Live app: https://amplify-your-ideas.amplify.app (press **Try the demo**)
- Demo video: https://youtu.be/K90kJA3J6NU

The story it is built for: a twelve-person property-management office. If the person who runs month-end owner statements is out sick, three tasks stop. Bus Factor Radar shows which duties rest on one person, and lets a teammate prove they can do one so the number moves.

## What the app does

- **Email and password sign-up, sign-in and sign-out** through the Amplify Gen 3 backend auth API.
- **Password-free demo path**: when a public demo account is configured, the sign-in screen shows **Try the demo**, which signs in to the seeded demo team with no password typed. See [Demo path](#demo-path).
- **Teams**: start a team (you become its owner and get a six-character join code) or join one with a code from its owner. The join code is visible only to the team owner.
- **Dashboard** listing the signed-in user's teams with each team's live bus factor, coverage meter, single-point-of-failure / thin / covered counts and join code.
- **Critical duties (claims)**: a member claims a duty that stops when they are out, with a title and optional notes (the SOP for how it is done today). The claimant is the one who says "only I can do this".
- **Shadow checks**: the claimant writes three questions a teammate answers to prove they can do the duty. Optionally, **Bedrock drafts the three questions from the pasted SOP**; the claimant reviews and saves them. Without Bedrock, the mechanic works with hand-written questions.
- **Attempts and verification**: any other member answers the three questions. The attempt starts `pending`; the duty's claimant or the team owner marks it `passed` or `failed` (never their own attempt). A failed attempt can be revised and resubmitted.
- **Live bus-factor score**: a duty's bus factor is **1 plus the number of distinct teammates (never the claimant) whose attempt on that duty was passed, plus 1 when a deputy's answers on that duty were passed**. The deputy adds at most 1, and only after the claimant or the team owner passes it. The team's bus factor is the lowest of its duties. The score is computed in SQL from verified attempts only — never by a model, never by the client.
- **Coverage sprint**: the team owner starts a sprint, which keeps that moment's numbers as the baseline. A scoreboard then shows coverage, single points of failure and team bus factor as they were at the start and as they are now.
- **Sprint board**: every duty below the goal sits in one of three columns. *Open*: anyone locks it. *Locked*: one teammate holds the lock while they answer its shadow check, so nobody else starts the same work; the holder, the duty's claimant or the team owner can release it. *Waiting for review*: the answers are in and the duty's claimant or the team owner passes or fails them. A pass closes the lock. Duties at the goal are *Covered*.
- **Risk heatmap**: duties against members, one cell per pair: owner, passed, waiting for review, not passed yet, or not checked. A Deputy column shows Passed, Waiting, Not passed, or Not run. A member cell turns green only when that teammate passes the shadow check.
- **Single points of failure**: the duties still at bus factor 1, listed with who claims them.
- **Cross-training plan**: for every duty below the goal, the next teammates to ask, least cross-trained first, plus who already has an attempt waiting and who holds the duty's lock. **Export plan (.md)** downloads the plan as Markdown (the join code is never included); **Copy plan** copies the same text.

## The score in one sentence

> A duty's bus factor is 1 plus the number of distinct teammates other than its claimant whose shadow-check attempt was marked passed, plus 1 when a deputy's answers were passed; the team's bus factor is the lowest of its duties, and coverage is the share of the way every duty has got toward the goal.

The **goal** is three verified people per duty, or two on a team of one or two people. A passed deputy can be that second person, so a solo member can cover a duty by passing the deputy. Without that pass, the duty remains a single point of failure. A passed deputy counts as one of those, at most, so a team of three or more still needs one human peer besides the claimant to reach 3. Coverage is `0%` when every duty rests on one person and `100%` when every duty reaches the goal. Risk labels follow from the same numbers: bus factor 1 is a **single point of failure**, below the goal is **thin cover**, at or above the goal is **covered**.

The score lives in SQL only: `private.task_bus_factor(bigint, timestamptz)` and `private.team_summary(bigint, timestamptz)` in the migrations, served to the app by `public.team_radar(bigint)` and `public.my_radar()`. Both read the same duties and the same goal at any moment: only the passes are counted at a time, and a pass counts from when it was reviewed. That is how the sprint's "before" is computed, with `at` set to the sprint start. The cross-training plan and its export are derived from that same radar payload in `lib/radar.ts`.

## Setup

Prerequisites:

- Node.js 24 or newer and npm (Node 24+ runs the helper check directly from TypeScript).
- The AWS CLI with the Amplify Gen 3 commands (`aws amplifygen3`) and the `aws-amplify` skill installed from the AWS Agent Toolkit (see [Amplify skill proof](#amplify-skill-proof)).
- Docker or Finch running for the local backend (`aws amplifygen3 local run` starts the database, auth server and Data API in containers).

Run the app locally:

```bash
npm install
aws amplifygen3 local run
```

`local run` starts the local Amplify backend, applies every migration in `migrations/`, then starts the Next.js dev server with `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` set for it. Open the printed dev server URL. The backend's local console and mail catcher URLs are printed too.

Checks:

```bash
npm run lint
npm run build
npm test
npm run test:browser
aws amplifygen3 local db lint --level error
```

`npm test` runs `scripts/check-radar.mjs`, which checks the pure helpers: risk labels, the cross-training plan and its Markdown export, and the Bedrock draft parser, then `scripts/check-rules.mjs`, which checks the project's automation rules in `.infinitary/rules/`: a rule pair the app can read, and the daily demo reset's schedule and commands.

`npm run test:browser` runs the browser tests in `tests/` with Playwright's component test runner (`playwright-ct.config.ts`), which renders a component alone in Chromium with the app's styles. `tests/heatmap-scroll.spec.tsx` renders the risk heatmap with the demo team's 12 teammates and 24 duties, scrolls it down, sideways and both ways, and checks that the teammate headings stay at its top and the duty names at its left with no cell painted over them. Install the browser once with `npx playwright install chromium`.

Row-level security and score check through the Data API (creates four throwaway users — a team owner, two members who join and a signed-in non-member — deletes the test team it creates, and prints the four user emails to delete afterwards):

```bash
API=$(jq -r '.local.endpoint' amplify.local.json)
AMPLIFY_BACKEND_URL="$API" AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local \
  CHECK_RLS_PASSWORD="$(openssl rand -base64 18)" node scripts/check-rls.mjs
aws amplifygen3 local backend user delete --email <email> --yes
```

Shared demo account check, on the local stack or a preview, never production, with the demo users, the seed and the two demo settings in place (see [Demo path](#demo-path)). It opens the demo as a visitor does, sends the backend everything the visitor was handed to try to change the account's name and password, and checks that both are unchanged. It also runs `lib/backend.ts` through a reload, a sign-out, a person's own account in another tab and a browser that blocks cookies. It signs up one throwaway user and prints the command that deletes it:

```bash
APP_URL=<dev server url> AMPLIFY_BACKEND_URL="$API" AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local \
  DEMO_EMAIL=demo@busfactor.example DEMO_PASSWORD="$DEMO_PASSWORD" node scripts/check-demo.mjs
```

Demo reset check, on the local stack with the twelve demo users created (see [Demo path](#demo-path)). It re-runs the seed and prints one test user's email to delete afterwards:

```bash
AMPLIFY_BACKEND_URL="$API" AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local \
  DEMO_PASSWORD="$DEMO_PASSWORD" node scripts/check-seed.mjs
```

Deploy (the default environment is `preview`):

```bash
aws amplifygen3 deploy --region us-east-2
aws amplifygen3 deploy -e production --region us-east-2
```

Pass `--region us-east-2` so the commands reach the app's region; the CLI's configured region can differ. A deployment injects `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` into the Next.js build, applies the migrations, and sends the `backend.auth` settings from `amplify.jsonc`. No `.env` file is needed.

### Preview backend cleanup

AWS allows ten backend branches per app, and Amplify Gen 3 leaves a preview branch behind when a pull request closes. `.github/workflows/delete-preview-backend.yml` deletes the preview backend branch of a pull request's git branch when the pull request merges or closes, so the limit is not reached again. It runs as a GitHub OIDC role whose ARN sits in the repository variable `AWS_PREVIEW_CLEANUP_ROLE_ARN`; the role `amplify-preview-cleanup` allows only `amplifygen3:ListBranches` on the `preview` environment and `amplifygen3:DeleteBranch` on its branches, and is trusted only for this repository's `pull_request` events. The job is skipped while the variable is empty. The workflow checks out `main`, never the pull request's code. `node scripts/check-preview-cleanup.mjs` checks the branch picker against a `branch list` answer.

The workflow also needs a repository Actions policy that allows `pull_request_target` for it: since December 2, 2026 GitHub blocks that event by default in public repositories, and a blocked run ends in `startup_failure` with no jobs, so nothing is deleted. The policy `Allow preview cleanup workflow on pull_request_target` (id 45830) allows the event for `.github/workflows/delete-preview-backend.yml` alone. Recreate it with:

```bash
gh api repos/{owner}/{repo}/actions/policies --method POST --input policy.json
```

where `policy.json` is:

```json
{
  "name": "Allow preview cleanup workflow on pull_request_target",
  "enforcement": "active",
  "conditions": { "workflow_path": { "include": [".github/workflows/delete-preview-backend.yml"], "exclude": [] } },
  "rules": [{ "type": "restrict_action_events", "parameters": { "allowed_events": ["pull_request_target"] } }]
}
```

The workflow never checks out or runs the pull request's code, so allowing the event for this one file keeps the protection everywhere else.

## Demo path

The demo is a seeded property-management team, opened with one button and no password typed. The live app has it configured. Its visitors share one account, so they see each other's changes to the sample data until someone [resets the demo](#reset-the-demo).

1. Create twelve users in the environment: the public demo account and the eleven teammates who appear on the seeded team. A password goes on stdin, never in a flag.

   ```bash
   printf %s "$DEMO_PASSWORD" | aws amplifygen3 local backend user create \
     --email demo@busfactor.example --name "Dana Ruiz" --email-verified
   for pair in "maya|Maya Patel" "jordan|Jordan Lee" "alex|Alex Rivera" "priya|Priya Nair" \
     "sam|Sam Okafor" "elena|Elena Brooks" "marcus|Marcus Chen" "hannah|Hannah Kim" \
     "omar|Omar Haddad" "tessa|Tessa Nguyen" "liam|Liam Byrne"; do
     printf %s "$(openssl rand -base64 24)" | aws amplifygen3 local backend user create \
       --email "${pair%%|*}@busfactor.example" --name "${pair##*|}" --email-verified
   done
   ```

   (For a deployed environment use `aws amplifygen3 backend user create --env production --region us-east-2 ...`. The teammates' passwords are random and never known, so nobody can sign in as them.)

2. Run the seed: `aws amplifygen3 local backend seed` (or `aws amplifygen3 backend seed --env production --region us-east-2`). `seed.sql` creates the team **Riverside Property Management** with twelve members and 24 property-management duties, and a coverage sprint that started two days ago. The sprint reads 14 single points, 6 thin and 4 covered (29%) at its start and 4, 4 and 16 (75%) now. Two duties are locked, one attempt waits for review, and the board reads Open 5, Locked 2, Waiting for review 1, Covered 16. The seed skips with a notice when a demo user is missing. Re-running it [resets the demo](#reset-the-demo).

3. Give the app's server the demo account's email and password, then restart the dev server, or build and deploy again (the build decides whether the page has the demo button):

   ```bash
   export DEMO_EMAIL=demo@busfactor.example
   export DEMO_PASSWORD
   ```

   For a deployment: `aws amplifygen3 var set DEMO_EMAIL demo@busfactor.example -e production --region us-east-2` and `printf %s "$DEMO_PASSWORD" | aws amplifygen3 var set DEMO_PASSWORD --secret -e production --region us-east-2`. Leave them unset and the demo button does not appear.

**The password is a secret.** With it, or with the demo account's session, one visitor could change the account's password or name and lock everyone else out. So `POST /api/demo-session` signs in on the server and hands the browser only a 15-minute Data API token, which reads and writes the demo team's rows but is refused by every account call. Never give these two a `NEXT_PUBLIC_` name, which would inline them into browser code. Point them at a demo-only account that holds nothing but the seeded demo team.

Replace a password that was ever in a `NEXT_PUBLIC_` setting, and remove that setting with `aws amplifygen3 var unset`: every visitor of that build was given it.

To change the password of a deployed demo, store the new one (at least 8 characters) with the `var set` command above and deploy. Once that deployment is live, run the script below with the same password. It also signs out everyone who holds an older session of the account. The demo is closed between the two, about a minute.

```bash
AWS_REGION=us-east-2 AMPLIFY_BACKEND_URL=<BackendUrl from "aws amplifygen3 backend info --env production"> \
  DEMO_EMAIL=demo@busfactor.example DEMO_PASSWORD="$DEMO_PASSWORD" node scripts/rotate-demo-password.mjs
```

### Reset the demo

One command gives the next visitor the seeded team:

```bash
aws amplifygen3 backend seed --env production --region us-east-2
```

It puts back the team's name, members, duties, shadow checks, attempts and two locks. It deletes everything else on the demo team: added duties, extra attempts, every deputy attempt, other locks and members who joined with their own accounts. It also deletes the model-call records of the twelve demo users, any other team one of them owns, and their membership of other teams. Teams that other accounts own stay, without the demo user. The sign-in accounts themselves are not changed. The sprint keeps the start date it already has, and every other date is counted from it.

The reset runs as one transaction, so a visitor sees the team before or after it, never half of it. A visitor's write in the same moment can make it fail with a constraint error; nothing has changed then, so run it again. What a visitor saves while it runs can also stay, as if they had saved it just after; the next reset removes it.

`scripts/check-seed.mjs` proves this on the local stack: it signs in as the demo account, changes the team, duties, checks, attempts, locks and model-call budget as a visitor can, re-runs the seed and compares what the next visitor reads.

A daily reset runs the same command at 04:00 Pacific time. Its rule is in `.infinitary/rules/daily-demo-reset.json` and its prompt in `.infinitary/rules/daily-demo-reset.md`, so it arrives off and starts only when the captain turns it on in Settings → Automation. While the backend is paused the run resumes it first; the prompt has both commands and asks for a retry before it reports a failure.

## Optional Bedrock

Bedrock is optional. The shadow-check mechanic works with hand-written questions, and a teammate can still answer them when the deputy is not connected. The live app's `production` environment is connected to Amazon Nova Lite (`amazon.nova-lite-v1:0`); `preview` has no model.

- **Route**: `POST /api/draft-questions` (`app/api/draft-questions/route.ts`). It identifies the caller first, by their session cookie or, in a tab that opened the demo, as the demo account (401 when signed out), validates the notes (40 to 4000 characters), then reserves one draft for that user through `public.claim_ai_draft()`, which returns the reservation id or null when the budget is spent (10 drafts per user per rolling 24 hours, or 100 for the demo account because its visitors share them; 429). Only then does it call Bedrock. Once the model answers, the route confirms the reservation through `public.confirm_ai_draft(bigint)`, so the call counts for the day even if its reply fails to parse; when the model call throws before answering, the reservation is left unconfirmed and stops counting after two minutes, so a transient model error costs nothing while concurrent calls stay capped at the same limit. There is no release function and no delete grant on `ai_drafts`, so a caller cannot clear their own rows to reset the budget. A deployment URL is public, so the session check and the per-user budget are what bound who can spend.
- **Model**: the route reads `BEDROCK_REGION` and `BEDROCK_MODEL_ID` (falling back to `AI_MODEL_ID`) and calls the model once with the task notes, asking for exactly three numbered questions. It never writes the score: the questions are filled into the form, the claimant edits or saves them, and the saved check is marked `bedrock` or `manual` (editing a drafted question makes it the claimant's own wording). The response parser drops numbering, bullets and a preamble and refuses anything that is not three questions.
- **Deputy**: `POST /api/deputy-answer` (`app/api/deputy-answer/route.ts`) uses the same caller check, note-length check, 503 when no region or model id is set, and the same draft budget. It reads the duty's notes and shadow check with the caller's token, so row-level security proves membership. A deputy that is already waiting or has passed is refused before a draft is reserved or the model is called. Otherwise it calls Bedrock once for three short answers grounded only in the notes. Where the notes do not say, the answer is `Not in the notes`. After the model answers it confirms the reservation and calls `public.record_deputy_attempt`, which is the only way a deputy row is written. A second rerun updates a failed row only while it is still failed, so it cannot replace answers another rerun already stored.
- **Without Bedrock**: with no `BEDROCK_REGION` or model id in the environment, drafting answers 503 and the form stays editable. The deputy route answers 503 "Bedrock is not connected for this deployment. The deputy cannot answer until a model is pinned." and no draft is reserved.
- **Connecting it** (needs the AWS account, so it is a deploy-time step): call the model once in the Bedrock console if the account has never used it (Marketplace-sold models need a one-time subscription the app's role does not have), then pin one inference profile:

  ```bash
  aws amplifygen3 integration connect bedrock --name question_draft --app amplify-your-ideas \
    --env preview --env production \
    --arn arn:aws:bedrock:us-east-2:<account>:inference-profile/<profile-id>
  ```

  The integration injects `BEDROCK_REGION` and `BEDROCK_MODEL_ID` into the server environment and grants the app's role permission to invoke that model. Redeploy after connecting. The Bedrock call is billed per use by AWS; the per-user budget RPC bounds how many calls a signed-in user can trigger.

## Architecture

- **Frontend**: Next.js 16 App Router with React 19 and Tailwind CSS 4. `app/page.tsx` renders `app/components/RadarApp.tsx`, a client-side app with three views: `AuthPanel` (sign in / sign up / Try the demo), `Dashboard` (your teams with each team's bus factor, coverage and counts, plus start-team and join-team forms) and `TeamRadar` (risk summary, `SprintScoreboard`, `SprintBoard`, single points of failure, `Heatmap`, cross-training plan with export, and a `TaskCard` per critical duty with its shadow check, deputy panel, attempt form and review buttons). `lib/backend.ts` creates the browser's `@aws-amplifygen3/backend-client-js` client from the two build-time variables, and a second one for a demo visit that sends the demo token; `lib/server-session.ts` signs in to the demo account on the server and tells the API routes who is calling; `lib/radar.ts` holds the risk labels, plan builder, sprint board grouping, Markdown export, draft parser, deputy answer parser and error messages.
- **Backend**: AWS Amplify Gen 3 fullstack backend (managed PostgreSQL 17, email/password auth, and a PostgREST-compatible Data API at `/rest` and `/auth`). Configuration lives in `amplify.jsonc`; the schema lives in six migrations: `migrations/20261229235547_create_baton_handoff_schema.sql` is the earlier handoff schema this branch deployed first and stays byte for byte because an applied migration file is never renamed or removed, `migrations/20261230004500_create_bus_factor_radar_schema.sql` drops those tables and functions and creates the radar schema, `migrations/20261230041437_add_the_coverage_sprint.sql` adds the duty locks, the sprint baseline and the time-aware score, `migrations/20261230190000_add_the_verified_deputy.sql` adds the deputy attempt kind, the record function and the counted score term, `migrations/20261230210000_refuse_a_lost_deputy_rerun.sql` keeps a second rerun from replacing answers the first rerun already stored, and `migrations/20261231000500_raise_the_demo_account_model_limit.sql` gives the shared demo account 100 model calls in 24 hours instead of 10.
- **Tables** in `public`:
  - `teams`: `id`, `owner_id`, `name`, `description`, `join_code` (unique, six characters), `sprint_started_at` (set once by `start_sprint()`, null until then), `created_at`.
  - `team_members`: `(team_id, user_id)` primary key, `role` (`owner` or `member`), `display_name` (from the sign-up name in the token), `joined_at`.
  - `tasks`: `id`, `team_id`, `owner_id` (the claimant), `title`, `notes`, `created_at`.
  - `shadow_checks`: `id`, `task_id` (one per task), `team_id`, `question_1`, `question_2`, `question_3`, `source` (`manual` or `bedrock`), `created_by`, `created_at`, `updated_at`.
  - `attempts`: `id`, `check_id`, `task_id`, `team_id`, `kind` (`peer` or `deputy`, default `peer`), `peer_id` (required for a peer row, null for a deputy row), `answer_1`, `answer_2`, `answer_3`, `result` (`pending`, `passed`, `failed`), `reviewed_by`, `reviewed_at`, timestamps. One attempt per peer per check, and one deputy row per check; a table check keeps `result` and the review columns consistent.
  - `ai_drafts`: `id`, `user_id`, `state` (`reserved` or `spent`), `created_at` — one row per AI draft reservation. `claim_ai_draft()` counts the caller's spent rows in the last 24 hours plus unconfirmed reservations younger than two minutes, and allows 10, or 100 for the demo account.
  - `duty_locks`: `id`, `task_id`, `team_id`, `holder_id`, `created_at`, `released_at`, `released_by`, `outcome` (`passed`, `released` or `owner_released`). A partial unique index on `(task_id) where released_at is null` keeps a duty to one live lock; a released row stays as the record of how the lock ended.
- **Composite foreign keys** pin `shadow_checks` and `attempts` to their task's team, so a row can never point across teams.
- **Entry points**: `public.create_team(name, description)` creates the team with a unique join code and adds the caller as the owner member; `public.join_team(code)` adds the caller as a member of the team with that code; `public.my_radar()` returns the caller's teams with their live summaries; `public.team_radar(p_team_id)` returns one team's radar (team, members, summary, sprint `{started_at, before}`, tasks with their live lock, checks and attempts, heatmap) for a member and refuses anyone else; `public.claim_duty(bigint)` locks a duty for the caller and returns the lock id, or null when the duty already has a live lock; `public.release_duty(bigint)` frees the duty's live lock and returns whether it freed one; `public.start_sprint(bigint)` fixes the team's sprint start once, for the owner only; `public.claim_ai_draft()` reserves an AI draft within the per-user budget and returns its id (or null when the budget is spent), `public.confirm_ai_draft(bigint)` marks the caller's own reservation spent once the model answered, and `public.record_deputy_attempt(bigint, bigint, text, text, text)` writes or re-opens the deputy row from a spent draft. `create_team`, `join_team`, `claim_duty`, `release_duty`, `start_sprint`, `claim_ai_draft`, `confirm_ai_draft` and `record_deputy_attempt` are `security definer` with `set search_path = ''`; the radar functions run as the caller so RLS applies. Execute on every function is revoked from `public` and `anon` and granted only to `authenticated`.
- **Pass trigger**: `private.release_lock_on_pass()` runs after a peer attempt is marked `passed` and closes the duty's live lock with outcome `passed`. A deputy pass does not close the lock, so a teammate who is answering is not dropped when the owner certifies the deputy. It is `security definer` because the reviewer has no write grant on `duty_locks`, and it only ever touches the live lock of the passed attempt's own duty.
- **Secrets**: the browser bundle only inlines `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` through `next.config.ts` `env`. The demo account's password stays on the server (see [Demo path](#demo-path)). The publishable key is meant for clients and only grants `anon` (or the signed-in user's role); no `service_role` credential, database password, AWS credential or `.secrets/` file is in client code or committed. `next.config.ts` also sets security headers (CSP with the backend origin in `connect-src`, HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).

## Row-level security

Every table in `public` has row-level security enabled, grants only to `authenticated` (never `anon`), and policies `TO authenticated`. No policy uses `USING (true)`, and no table can be written around the rules that own membership and review:

- **`private.my_team_ids()`**, **`private.is_team_owner(bigint)`**, **`private.is_task_claimant(bigint)`**, **`private.team_join_code(bigint)`** and **`private.team_sprint_started_at(bigint)`** are `security definer` helpers in the `private` schema, which the Data API does not serve. All use `set search_path = ''` and check `auth.uid()`. Usage on `private` and execute on the helpers are granted only to `authenticated`.
- **`teams`**: members select their teams through `private.my_team_ids()`; only the owner updates `name` or `description` or deletes the team; there is no insert grant, so teams come only from `create_team`. The select grant covers `id`, `owner_id`, `name`, `description` and `created_at` but not `join_code` or `sprint_started_at`, so a direct select of the join code is refused for every role; the owner alone receives the join code from `my_radar()` and `team_radar()`, which read it through the `security definer` helper `private.team_join_code(bigint)` that answers only when the caller owns the team. Members read the sprint start through `private.team_sprint_started_at(bigint)`, which answers only for a team they belong to. `sprint_started_at` is not in the update grant either, so `start_sprint()` is the only way to set it.
- **`team_members`**: members select the member list of their teams; select is the only grant, so membership rows come only from `create_team` and `join_team`.
- **`tasks`**: members select and add claims on their own team; the insert grant omits `owner_id` (default `auth.uid()`) and the policy requires `owner_id = auth.uid()`, so nobody claims a duty for someone else. Only the claimant edits `title` or `notes`; the claimant or the team owner deletes a duty.
- **`shadow_checks`**: members select the check; only the task's claimant inserts, edits or deletes it (the insert grant omits `created_by`, default `auth.uid()`). The update grant covers the three questions, `source` and `updated_at`, so the task and team pins cannot move.
- **`attempts`**: members select every attempt on their team. A member who is not the duty's claimant inserts their own attempt, which must start `pending` and unreviewed (the insert grant omits `peer_id`, `result`, `reviewed_by` and `reviewed_at`); one attempt per peer per check. A peer may revise `answer_1` to `answer_3` while their attempt is pending or failed, and a failed attempt may go back to `pending` with `reviewed_by`/`reviewed_at` cleared — the peer's update policy's `WITH CHECK` requires the row to stay pending and unreviewed, so a peer can never pass themselves. The duty's claimant or the team owner reviews a pending attempt, including a deputy row, never their own peer attempt (`kind = 'deputy' or peer_id <> auth.uid()`), and must set `result` to `passed` or `failed` with `reviewed_by = auth.uid()` and a review time. A deputy row is not in the insert or update grants' writable path for members: `record_deputy_attempt` is the only insert, and it refuses a caller who is not a member, whose draft is not spent, or whose check already has a pending or passed deputy. `reviewed_by` is a plain user id rather than a foreign key, so deleting a reviewer's account leaves the review record intact and never fails on the review-state check.
- **`ai_drafts`**: a signed-in user reads their own rows; there is no insert, update or delete grant, so rows come only from `claim_ai_draft()`, and only `confirm_ai_draft()` changes one, for its own owner, from `reserved` to `spent`. Nobody can delete a row, so a caller cannot reset their budget.
- **`duty_locks`**: members select the locks on their team; select is the only grant, so rows come only from `claim_duty()`, `release_duty()` and the pass trigger. `claim_duty()` refuses a caller who is not on the duty's team, who is the duty's claimant or who already passed its shadow check, and returns null, never a second lock, when the duty already has a live lock. `release_duty()` answers only for the holder, the duty's claimant and the team owner.
- **`private.task_bus_factor(bigint, timestamptz)` and `private.team_summary(bigint, timestamptz)`** run as the caller, so RLS limits what they can read; a signed-in user outside a team sees no attempts and a bus factor of 1. `team_radar` refuses a non-member with `42501`. Given a time, they count only the passes reviewed at or before it. A passed deputy reviewed by that time adds 1 to that duty, and a second deputy pass cannot add more because there is only one deputy row per check and the term is an existence check.

Test the policies as a team owner, a member, a signed-in non-member and signed out through the Data API with `scripts/check-rls.mjs` (above), and confirm there are no RLS or grant findings with `aws amplifygen3 local db lint --level error`. SQL access (`local db query`) logs in as the admin role and bypasses RLS, so it cannot stand in for a user test.

## Run cost

**$0 a month on the Amplify Basic plan.** The app uses the free-tier hosting, the managed backend database and email/password auth; there are no paid add-ons, custom domains or extra AWS resources. An idle backend **pauses after 7 days without traffic**. A paused backend keeps its data but serves no requests until it is resumed; run:

```bash
aws amplifygen3 backend resume --region us-east-2
```

to resume it before a demo. Resume runs in the background; `aws amplifygen3 app get --app amplify-your-ideas --region us-east-2 --output json` shows the backend `READY` again when it finishes.

Bedrock is the one part that can cost money: it bills per token and is not part of the free tier. The live app uses Amazon Nova Lite in `us-east-2`, at $0.06 per million input tokens and $0.24 per million output tokens; one measured deputy run used 246 input and 19 output tokens, about $0.00002. Question drafting and the deputy share a budget of 10 model calls per user in 24 hours. The demo account gets 100, shared by all its visitors: about $0.02 a day if every call used the longest notes the app accepts, and a [reset](#reset-the-demo) starts the count again. Leave the integration unconnected to keep a copy of the app at $0.

## Amplify skill proof

The app was built with the **`aws-amplify` skill (version 3)** from the AWS Agent Toolkit, installed with:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
```

`aws agent-toolkit list-installed-skills` lists the installed skill as `aws-amplify` (Universal agent, version 3). The skill's references guided the scaffold (`aws amplifygen3 local init --type fullstack`), the migrations with their grants, row-level security, `security definer` helpers and SQL score, and the rule that an applied migration file is never renamed or removed (the removal of the earlier schema goes in the new migration), the Data API and SDK calls for sign-in and rows, the server-side session read (`createServerAuth`) and Bedrock integration in the drafting route, the RLS test approach, and the run-cost and pause/resume behavior above.

## License

MIT. See [LICENSE](LICENSE).
