# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`README.md`** at the repo root — the current product and domain language, architecture, setup and checks for Bus Factor Radar.
- **`docs/research/`** — the dated, sourced evidence and product decisions behind the app. Read the documents relevant to the area you are changing; their claims are snapshots with access dates, not current app behavior.
- **`docs/submission/`** — the submission checklist, article, video script, media and skill proof. Read these before changing anything described in the public submission.

## File structure

Single-context repo:

```
/
├── README.md
├── app/                 # Next.js App Router UI and API routes
├── lib/                 # Shared app helpers
├── migrations/          # Amplify Gen 3 database schema and RLS
├── scripts/             # Executable checks
├── docs/
│   ├── agents/          # Agent workflow and tracker conventions
│   ├── research/        # Sourced research and product rationale
│   └── submission/      # Public submission records and media
├── amplify.jsonc
└── package.json
```

## Use the project's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term defined in `README.md`: critical duty, claimant, shadow check, attempt, bus factor, coverage, single point of failure, thin cover, covered and cross-training plan. The database may use implementation names such as `tasks`; make that mapping explicit when it matters rather than inventing another product term.

Use `docs/research/` for why a choice was made and `docs/submission/` for what was publicly claimed. Neither replaces the current README and app behavior as evidence of what exists now.

## Flag documentation conflicts

If your output contradicts the README, a current submission record or a sourced research finding, surface it explicitly rather than silently overriding it. Say which document conflicts, whether it is stale or the new work changes the claim, and which document must be updated with the change.
