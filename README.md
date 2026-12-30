# Baton

**A role-change handoff checklist.** Baton turns a role change into a shared checklist: the outgoing person lists each responsibility, shares a short join code, the incoming person joins and asks questions on individual items, the outgoing person answers and marks items handed over, and a relay-readiness meter shows how much is still open.

Category tag for the Amplify Your Ideas hackathon: `#workplace-efficiency`

## What the app does

- **Email and password sign-up, sign-in and sign-out** through the Amplify Gen 3 backend auth API.
- **Dashboard** listing the signed-in user's outgoing handoffs (ones they own) and incoming handoffs (ones they joined with a code). Each handoff shows its **relay-readiness percentage** (the share of responsibilities marked `handed_over`) and its **open-question count**; incoming handoffs also name the outgoing owner.
- **Create a handoff** with a title and optional context. The backend returns a short six-character join code, which the outgoing owner sees on the handoff page and the dashboard.
- **Join a handoff** with the join code. A wrong code is refused and adds no membership.
- **Responsibilities (items)** with a title, notes and a status of `open`, `in_progress` or `handed_over`. Any member can add items and change a status.
- **Assign an incoming owner**: the handoff owner picks one of the joined members as the incoming owner. The handoff page lists the outgoing owner and everyone who has joined.
- **Questions and answers**: any member can ask a question on an item; the handoff owner answers it. Open questions are counted on the dashboard and the handoff page.
- **Copy a Markdown summary** of the handoff (title, readiness, outgoing and incoming owners, items with statuses and notes, and each question with its answer or open state) to the clipboard.

## Setup

Prerequisites:

- Node.js 22.12 or newer and npm.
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
aws amplifygen3 local db lint --level error
```

Row-level security check through the Data API (creates two throwaway users, deletes the test rows it creates, and prints the two user emails to delete afterwards):

```bash
API=$(jq -r '.local.endpoint' amplify.local.json)
AMPLIFY_BACKEND_URL="$API" AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local \
  CHECK_RLS_PASSWORD="$(openssl rand -base64 18)" node scripts/check-rls.mjs
aws amplifygen3 local backend user delete --email <email> --yes
```

Deploy (the default environment is `preview`):

```bash
aws amplifygen3 deploy --region us-east-1
aws amplifygen3 deploy -e production --region us-east-1
```

Pass `--region us-east-1` so the commands reach the app's region; the CLI's configured region can differ. A deployment injects `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` into the Next.js build, applies the migrations, and sends the `backend.auth` settings from `amplify.jsonc`. No `.env` file is needed.

## Architecture

- **Frontend**: Next.js 16 App Router with React 19 and Tailwind CSS 4. `app/page.tsx` renders `app/components/BatonApp.tsx`, a client-side app with three views: `AuthPanel` (sign in / sign up), `Dashboard` (outgoing and incoming handoffs, create and join forms) and `HandoffDetail` (readiness meter, outgoing owner, members, incoming owner, responsibilities, questions and answers, Markdown summary copy). `lib/backend.ts` creates one `@aws-amplifygen3/backend-client-js` client from the two build-time variables, and `lib/handoffs.ts` holds the readiness, open-question and Markdown helpers.
- **Backend**: AWS Amplify Gen 3 fullstack backend (managed PostgreSQL 17, email/password auth, and a PostgREST-compatible Data API at `/rest` and `/auth`). Configuration lives in `amplify.jsonc`; the schema lives in one migration, `migrations/20261229235547_create_baton_handoff_schema.sql`.
- **Tables** in `public`:
  - `handoffs`: `id`, `owner_id`, `title`, `description`, `join_code` (unique, six characters), `incoming_owner_id`, `created_at`.
  - `handoff_members`: `(handoff_id, user_id)` primary key, `role` (`owner` or `member`), `display_name` (from the sign-up name in the token), `joined_at`.
  - `handoff_items`: `id`, `handoff_id`, `title`, `notes`, `status` (`open`, `in_progress`, `handed_over`), `created_by`, `created_at`.
  - `handoff_questions`: `id`, `handoff_id`, `item_id`, `asked_by`, `body`, `answer`, `answered_by`, `answered_at`, `created_at`.
- **Entry points**: `public.create_handoff(title, description)` creates the handoff with a unique short join code and adds the caller as the owner member; `public.join_handoff(code)` adds the caller as a member of the handoff with that code and returns its id. Both are `security definer` with `set search_path = ''` and execute granted only to `authenticated`.
- **Secrets**: the browser bundle only inlines `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` through `next.config.ts` `env`. The publishable key is meant for clients and only grants `anon` (or the signed-in user's role); no `service_role` credential, database password or `.secrets/` file is in client code or committed. `next.config.ts` also sets security headers (CSP with the backend origin in `connect-src`, HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).

## Row-level security

Every table in `public` has row-level security enabled, grants only to `authenticated` (never `anon`), and one policy per granted operation. No policy uses `USING (true)`, and no table can be written around the functions that own membership:

- **`private.my_handoff_ids()`** (returns `setof bigint`) and **`private.is_handoff_owner(bigint)`** are `security definer` helpers in the `private` schema, which the Data API does not serve. Both use `set search_path = ''` and check `auth.uid()`. Usage on `private` and execute on both helpers are granted only to `authenticated`.
- **`handoffs`**: members select their handoffs through `private.my_handoff_ids()`; only the owner updates (`private.is_handoff_owner(id)`) or deletes; there is no insert grant, so handoffs are created only by `create_handoff`. The update grant covers only `title`, `description` and `incoming_owner_id`, and the update policy pins `owner_id = auth.uid()` and requires an assigned incoming owner to be a member of the handoff.
- **`handoff_members`**: members select the member list of their handoffs; select is the only grant, so membership rows come only from `create_handoff` and `join_handoff`.
- **`handoff_items`**: members select, insert and change the status of items of their handoffs; the insert grant omits `created_by` (default `auth.uid()`), and the update grant covers only `title`, `notes` and `status`, so an item cannot move between handoffs. Only the owner edits an item's `title` or `notes` (the `handoff_items_guard_update` trigger refuses a non-owner's change to either, with error `42501`) or deletes an item (`private.is_handoff_owner(handoff_id)`), so a joined member cannot rewrite or remove the outgoing person's responsibilities.
- **`handoff_questions`**: members select and ask on items of their handoffs (the insert policy also requires the item to belong to the same handoff); only the owner updates (`private.is_handoff_owner(handoff_id)`), and the update grant covers only `answer`, `answered_by` and `answered_at`; the asker may delete an unanswered question or the owner may delete any question of their handoff.
- **`create_handoff` and `join_handoff`**: execute is revoked from `public` and `anon` and granted only to `authenticated`; both run with `set search_path = ''` and reject a missing `auth.uid()`.

Test the policies as two signed-in users and signed out through the Data API with `scripts/check-rls.mjs` (above), and confirm there are no RLS or grant findings with `aws amplifygen3 local db lint --level error`. SQL access (`local db query`) logs in as the admin role and bypasses RLS, so it cannot stand in for a user test.

## Run cost

**$0 a month on the Amplify Basic plan.** The app uses the free-tier hosting, the managed backend database and email/password auth; there are no paid add-ons, custom domains or extra AWS resources. An idle backend **pauses after 7 days without traffic**. A paused backend keeps its data but serves no requests until it is resumed; run:

```bash
aws amplifygen3 backend resume --region us-east-1
```

to resume it before a demo. Resume runs in the background; `aws amplifygen3 app get --app amplify-your-ideas --region us-east-1 --output json` shows the backend `READY` again when it finishes.

## Amplify skill proof

The app was built with the **`aws-amplify` skill (version 3)** from the AWS Agent Toolkit, installed with:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
```

`aws agent-toolkit list-installed-skills` lists the installed skill as `aws-amplify` (Universal agent, version 3). The skill's references guided the scaffold (`aws amplifygen3 local init --type fullstack`), the single migration with its grants, row-level security and `security definer` helpers, the Data API and SDK calls for sign-in and rows, the RLS test approach, and the run-cost and pause/resume behavior above.

## License

MIT. See [LICENSE](LICENSE).
