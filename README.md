# Bus Factor Radar

**Find the tasks only one person can do, and prove who else can do them.** A team maps its critical duties; a teammate proves they can take one over by passing a short shadow check written by the person who claims it; a dashboard computes a live bus factor per duty from the checks that actually passed, a risk heatmap and a cross-training plan you can export.

Category tag for the Amplify Your Ideas hackathon: `#workplace-efficiency`

The story it is built for: a twelve-person property-management office. If the person who runs month-end owner statements is out sick, three tasks stop. Bus Factor Radar shows which duties rest on one person, and lets a teammate prove they can do one so the number moves.

## What the app does

- **Email and password sign-up, sign-in and sign-out** through the Amplify Gen 3 backend auth API.
- **Password-free demo path**: when a public demo account is configured, the sign-in screen shows **Try the demo**, which signs in to the seeded demo team with no password typed. See [Demo path](#demo-path).
- **Teams**: start a team (you become its owner and get a six-character join code) or join one with a code from its owner. The join code is visible only to the team owner.
- **Dashboard** listing the signed-in user's teams with each team's live bus factor, coverage meter, single-point-of-failure / thin / covered counts and join code.
- **Critical duties (claims)**: a member claims a duty that stops when they are out, with a title and optional notes (the SOP for how it is done today). The claimant is the one who says "only I can do this".
- **Shadow checks**: the claimant writes three questions a teammate answers to prove they can do the duty. Optionally, **Bedrock drafts the three questions from the pasted SOP**; the claimant reviews and saves them. Without Bedrock, the mechanic works with hand-written questions.
- **Attempts and verification**: any other member answers the three questions. The attempt starts `pending`; the duty's claimant or the team owner marks it `passed` or `failed` (never their own attempt). A failed attempt can be revised and resubmitted.
- **Live bus-factor score**: a duty's bus factor is **1 plus the number of distinct teammates (never the claimant) whose attempt on that duty was passed**. The team's bus factor is the lowest of its duties. The score is computed in SQL from verified attempts only — never by a model, never by the client.
- **Risk heatmap**: duties against members, one cell per pair: owner, passed, waiting for review, not passed yet, or not checked. A cell turns green only when that teammate passes the shadow check.
- **Single points of failure**: the duties still at bus factor 1, listed with who claims them.
- **Cross-training plan**: for every duty below the goal, the next teammates to ask, least cross-trained first, plus who already has an attempt waiting. **Export plan (.md)** downloads the plan as Markdown (the join code is never included); **Copy plan** copies the same text.

## The score in one sentence

> A duty's bus factor is 1 plus the number of distinct teammates other than its claimant whose shadow-check attempt was marked passed; the team's bus factor is the lowest of its duties, and coverage is the share of the way every duty has got toward the goal.

The **goal** is three verified people per duty, or two on a team of one or two people (a duty only one person can do is never covered). Coverage is `0%` when every duty rests on one person and `100%` when every duty reaches the goal. Risk labels follow from the same numbers: bus factor 1 is a **single point of failure**, below the goal is **thin cover**, at or above the goal is **covered**.

The score lives in SQL only: `private.task_bus_factor(bigint)` and `private.team_summary(bigint)` in the migration, served to the app by `public.team_radar(bigint)` and `public.my_radar()`. The cross-training plan and its export are derived from that same radar payload in `lib/radar.ts`.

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
aws amplifygen3 local db lint --level error
```

`npm test` runs `scripts/check-radar.mjs`, which checks the pure helpers: risk labels, the cross-training plan and its Markdown export, and the Bedrock draft parser.

Row-level security and score check through the Data API (creates three throwaway users — a team owner, a member who joins and a signed-in non-member — deletes the test team it creates, and prints the three user emails to delete afterwards):

```bash
API=$(jq -r '.local.endpoint' amplify.local.json)
AMPLIFY_BACKEND_URL="$API" AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local \
  CHECK_RLS_PASSWORD="$(openssl rand -base64 18)" node scripts/check-rls.mjs
aws amplifygen3 local backend user delete --email <email> --yes
```

Deploy (the default environment is `preview`):

```bash
aws amplifygen3 deploy --region us-east-2
aws amplifygen3 deploy -e production --region us-east-2
```

Pass `--region us-east-2` so the commands reach the app's region; the CLI's configured region can differ. A deployment injects `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` into the Next.js build, applies the migrations, and sends the `backend.auth` settings from `amplify.jsonc`. No `.env` file is needed.

## Demo path

The demo is a seeded property-management team, opened with one button and no password typed.

1. Create three users in the environment: the public demo account and two teammates who appear on the seeded team. A password goes on stdin, never in a flag.

   ```bash
   printf %s "$DEMO_PASSWORD" | aws amplifygen3 local backend user create \
     --email demo@busfactor.example --name "Dana Ruiz" --email-verified
   printf %s "$(openssl rand -base64 24)" | aws amplifygen3 local backend user create \
     --email maya@busfactor.example --name "Maya Patel" --email-verified
   printf %s "$(openssl rand -base64 24)" | aws amplifygen3 local backend user create \
     --email jordan@busfactor.example --name "Jordan Lee" --email-verified
   ```

   (For a deployed environment use `aws amplifygen3 backend user create --env preview --region us-east-2 ...`.)

2. Run the seed: `aws amplifygen3 local backend seed` (or `aws amplifygen3 backend seed --env preview --region us-east-2`). `seed.sql` creates the team **Riverside Property Management** with three duties: one passed shadow check (Maya, so that duty is at bus factor 2 of 3), one attempt waiting for review (Jordan), and one duty with no check yet. Re-running the seed adds nothing twice.

3. Give the dev server or the build the demo account's email and password, then restart it or redeploy:

   ```bash
   export NEXT_PUBLIC_DEMO_EMAIL=demo@busfactor.example
   export NEXT_PUBLIC_DEMO_PASSWORD="$DEMO_PASSWORD"
   ```

   For a deployment: `aws amplifygen3 var set NEXT_PUBLIC_DEMO_EMAIL demo@busfactor.example -e preview -e production` and `printf %s "$DEMO_PASSWORD" | aws amplifygen3 var set NEXT_PUBLIC_DEMO_PASSWORD -e preview -e production` (not `--secret`: `NEXT_PUBLIC_` values are inlined into browser code).

**These two values are public by design.** The `NEXT_PUBLIC_` prefix inlines them into the browser bundle so the button can sign in without a form. Point them at a demo-only account that holds nothing but the seeded demo team, and never reuse that account for real work. Leave them unset and the demo button does not appear.

## Optional Bedrock question drafting

The drafting button is optional: the shadow-check mechanic works with hand-written questions, and the route only exists to draft them from the task notes.

- **Route**: `POST /api/draft-questions` (`app/api/draft-questions/route.ts`). It checks the caller's session cookie first (401 when signed out), validates the notes (40 to 4000 characters), then reserves one draft for that user through `public.claim_ai_draft()`, which returns the reservation id or null when the budget is spent (10 drafts per user per rolling 24 hours; 429). Only then does it call Bedrock. Once the model answers, the route confirms the reservation through `public.confirm_ai_draft(bigint)`, so the call counts for the day even if its reply fails to parse; when the model call throws before answering, the reservation is left unconfirmed and stops counting after two minutes, so a transient model error costs nothing while concurrent calls stay capped at ten. There is no release function and no delete grant on `ai_drafts`, so a caller cannot clear their own rows to reset the budget. A deployment URL is public, so the session check and the per-user budget are what bound who can spend.
- **Model**: the route reads `BEDROCK_REGION` and `BEDROCK_MODEL_ID` (falling back to `AI_MODEL_ID`) and calls the model once with the task notes, asking for exactly three numbered questions. It never writes the score: the questions are filled into the form, the claimant edits or saves them, and the saved check is marked `bedrock` or `manual` (editing a drafted question makes it the claimant's own wording). The response parser drops numbering, bullets and a preamble and refuses anything that is not three questions.
- **Without Bedrock**: with no `BEDROCK_REGION` or model id in the environment, the route answers 503 "Bedrock question drafting is not connected for this deployment. Write the three questions yourself." and the form shows that message; the three fields stay editable.
- **Connecting it** (needs the AWS account, so it is a deploy-time step): call the model once in the Bedrock console if the account has never used it (Marketplace-sold models need a one-time subscription the app's role does not have), then pin one inference profile:

  ```bash
  aws amplifygen3 integration connect bedrock --name question_draft --app amplify-your-ideas \
    --env preview --env production \
    --arn arn:aws:bedrock:us-east-2:<account>:inference-profile/<profile-id>
  ```

  The integration injects `BEDROCK_REGION` and `BEDROCK_MODEL_ID` into the server environment and grants the app's role permission to invoke that model. Redeploy after connecting. The Bedrock call is billed per use by AWS; the per-user budget RPC bounds how many calls a signed-in user can trigger.

## Architecture

- **Frontend**: Next.js 16 App Router with React 19 and Tailwind CSS 4. `app/page.tsx` renders `app/components/RadarApp.tsx`, a client-side app with three views: `AuthPanel` (sign in / sign up / Try the demo), `Dashboard` (your teams with each team's bus factor, coverage and counts, plus start-team and join-team forms) and `TeamRadar` (risk summary, single points of failure, `Heatmap`, cross-training plan with export, and a `TaskCard` per critical duty with its shadow check, attempt form and review buttons). `lib/backend.ts` creates one `@aws-amplifygen3/backend-client-js` client from the two build-time variables; `lib/radar.ts` holds the risk labels, plan builder, Markdown export, draft parser and error messages.
- **Backend**: AWS Amplify Gen 3 fullstack backend (managed PostgreSQL 17, email/password auth, and a PostgREST-compatible Data API at `/rest` and `/auth`). Configuration lives in `amplify.jsonc`; the schema lives in two migrations: `migrations/20261229235547_create_baton_handoff_schema.sql` is the earlier handoff schema this branch deployed first and stays byte for byte because an applied migration file is never renamed or removed, and `migrations/20261230004500_create_bus_factor_radar_schema.sql` drops those tables and functions and creates the radar schema.
- **Tables** in `public`:
  - `teams`: `id`, `owner_id`, `name`, `description`, `join_code` (unique, six characters), `created_at`.
  - `team_members`: `(team_id, user_id)` primary key, `role` (`owner` or `member`), `display_name` (from the sign-up name in the token), `joined_at`.
  - `tasks`: `id`, `team_id`, `owner_id` (the claimant), `title`, `notes`, `created_at`.
  - `shadow_checks`: `id`, `task_id` (one per task), `team_id`, `question_1`, `question_2`, `question_3`, `source` (`manual` or `bedrock`), `created_by`, `created_at`, `updated_at`.
  - `attempts`: `id`, `check_id`, `task_id`, `team_id`, `peer_id`, `answer_1`, `answer_2`, `answer_3`, `result` (`pending`, `passed`, `failed`), `reviewed_by`, `reviewed_at`, timestamps. One attempt per peer per check; a table check keeps `result` and the review columns consistent.
  - `ai_drafts`: `id`, `user_id`, `state` (`reserved` or `spent`), `created_at` — one row per AI draft reservation. `claim_ai_draft()` counts the caller's spent rows in the last 24 hours plus unconfirmed reservations younger than two minutes.
- **Composite foreign keys** pin `shadow_checks` and `attempts` to their task's team, so a row can never point across teams.
- **Entry points**: `public.create_team(name, description)` creates the team with a unique join code and adds the caller as the owner member; `public.join_team(code)` adds the caller as a member of the team with that code; `public.my_radar()` returns the caller's teams with their live summaries; `public.team_radar(p_team_id)` returns one team's radar (team, members, summary, tasks with checks and attempts, heatmap) for a member and refuses anyone else; `public.claim_ai_draft()` reserves an AI draft within the per-user budget and returns its id (or null when the budget is spent), and `public.confirm_ai_draft(bigint)` marks the caller's own reservation spent once the model answered. `create_team`, `join_team`, `claim_ai_draft` and `confirm_ai_draft` are `security definer` with `set search_path = ''`; the radar functions run as the caller so RLS applies. Execute on every function is revoked from `public` and `anon` and granted only to `authenticated`.
- **Secrets**: the browser bundle only inlines `AMPLIFY_BACKEND_URL`, `AMPLIFY_BACKEND_PUBLISHABLE_KEY`, and the public demo account's email and password through `next.config.ts` `env`. The publishable key is meant for clients and only grants `anon` (or the signed-in user's role); no `service_role` credential, database password, AWS credential or `.secrets/` file is in client code or committed. `next.config.ts` also sets security headers (CSP with the backend origin in `connect-src`, HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).

## Row-level security

Every table in `public` has row-level security enabled, grants only to `authenticated` (never `anon`), and policies `TO authenticated`. No policy uses `USING (true)`, and no table can be written around the rules that own membership and review:

- **`private.my_team_ids()`**, **`private.is_team_owner(bigint)`**, **`private.is_task_claimant(bigint)`** and **`private.team_join_code(bigint)`** are `security definer` helpers in the `private` schema, which the Data API does not serve. All use `set search_path = ''` and check `auth.uid()`. Usage on `private` and execute on the helpers are granted only to `authenticated`.
- **`teams`**: members select their teams through `private.my_team_ids()`; only the owner updates `name` or `description` or deletes the team; there is no insert grant, so teams come only from `create_team`. The select grant covers `id`, `owner_id`, `name`, `description` and `created_at` but not `join_code`, so a direct select of the join code is refused for every role; the owner alone receives it from `my_radar()` and `team_radar()`, which read it through the `security definer` helper `private.team_join_code(bigint)` that answers only when the caller owns the team.
- **`team_members`**: members select the member list of their teams; select is the only grant, so membership rows come only from `create_team` and `join_team`.
- **`tasks`**: members select and add claims on their own team; the insert grant omits `owner_id` (default `auth.uid()`) and the policy requires `owner_id = auth.uid()`, so nobody claims a duty for someone else. Only the claimant edits `title` or `notes`; the claimant or the team owner deletes a duty.
- **`shadow_checks`**: members select the check; only the task's claimant inserts, edits or deletes it (the insert grant omits `created_by`, default `auth.uid()`). The update grant covers the three questions, `source` and `updated_at`, so the task and team pins cannot move.
- **`attempts`**: members select every attempt on their team. A member who is not the duty's claimant inserts their own attempt, which must start `pending` and unreviewed (the insert grant omits `peer_id`, `result`, `reviewed_by` and `reviewed_at`); one attempt per peer per check. A peer may revise `answer_1` to `answer_3` while their attempt is pending or failed, and a failed attempt may go back to `pending` with `reviewed_by`/`reviewed_at` cleared — the peer's update policy's `WITH CHECK` requires the row to stay pending and unreviewed, so a peer can never pass themselves. The duty's claimant or the team owner reviews a pending attempt, never their own (`peer_id <> auth.uid()`), and must set `result` to `passed` or `failed` with `reviewed_by = auth.uid()` and a review time. `reviewed_by` is a plain user id rather than a foreign key, so deleting a reviewer's account leaves the review record intact and never fails on the review-state check.
- **`ai_drafts`**: a signed-in user reads their own rows; there is no insert, update or delete grant, so rows come only from `claim_ai_draft()`, and only `confirm_ai_draft()` changes one, for its own owner, from `reserved` to `spent`. Nobody can delete a row, so a caller cannot reset their budget.
- **`private.task_bus_factor(bigint)` and `private.team_summary(bigint)`** run as the caller, so RLS limits what they can read; a signed-in user outside a team sees no attempts and a bus factor of 1. `team_radar` refuses a non-member with `42501`.

Test the policies as a team owner, a member, a signed-in non-member and signed out through the Data API with `scripts/check-rls.mjs` (above), and confirm there are no RLS or grant findings with `aws amplifygen3 local db lint --level error`. SQL access (`local db query`) logs in as the admin role and bypasses RLS, so it cannot stand in for a user test.

## Run cost

**$0 a month on the Amplify Basic plan.** The app uses the free-tier hosting, the managed backend database and email/password auth; there are no paid add-ons, custom domains or extra AWS resources. An idle backend **pauses after 7 days without traffic**. A paused backend keeps its data but serves no requests until it is resumed; run:

```bash
aws amplifygen3 backend resume --region us-east-2
```

to resume it before a demo. Resume runs in the background; `aws amplifygen3 app get --app amplify-your-ideas --region us-east-2 --output json` shows the backend `READY` again when it finishes.

The optional Bedrock drafting is the one part that can cost money: Bedrock bills per token and is not part of the free tier. Leave the integration unconnected to keep the run at $0; if you connect it, the per-user budget RPC limits each signed-in user to 10 drafts per 24 hours.

## Amplify skill proof

The app was built with the **`aws-amplify` skill (version 3)** from the AWS Agent Toolkit, installed with:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
```

`aws agent-toolkit list-installed-skills` lists the installed skill as `aws-amplify` (Universal agent, version 3). The skill's references guided the scaffold (`aws amplifygen3 local init --type fullstack`), the migrations with their grants, row-level security, `security definer` helpers and SQL score, and the rule that an applied migration file is never renamed or removed (the removal of the earlier schema goes in the new migration), the Data API and SDK calls for sign-in and rows, the server-side session read (`createServerAuth`) and Bedrock integration in the drafting route, the RLS test approach, and the run-cost and pause/resume behavior above.

## License

MIT. See [LICENSE](LICENSE).
