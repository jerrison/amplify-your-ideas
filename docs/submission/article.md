# Bus Factor Radar: proving who can cover the duties only one person can do

*Category tag: `#workplace-efficiency`*

Every small team has a duty that stops when one person is out. In a twelve-person property-management office, if the only person who knows how to run month-end owner statements calls in sick, three tasks stop with them. The knowledge exists in somebody's head, the team carries on anyway, and nobody notices until the day it actually breaks.

## The problem

The problem is not that teams lack documentation. It is that a wiki page nobody has rehearsed is not coverage. What a team needs to know is a number: for each critical duty, how many people can actually do it today? Most teams cannot answer that, because the honest answer only shows up when someone else tries the duty and a person who knows it checks the attempt. That number has a name — the bus factor — and almost no team tracks it, because tracking it by hand means writing tests, scheduling practice runs and remembering who passed what.

## The aha moment

The aha moment came when I stopped trying to store the answer and started making the team produce it. In Bus Factor Radar, a member claims a duty by writing three short shadow-check questions — the things only they would know about how the duty really works. A teammate answers the three questions, and the claimant marks the attempt passed or not passed. The moment that pass is recorded, the duty's bus factor goes from 1 to 2, live, on a dashboard. Nothing about that is a document; it is a verified attempt, and the score is computed in the database from the attempts that actually passed, never typed in by hand. Seeing a heatmap cell turn green when a teammate passes a check is the whole product in one picture.

## What the app does

Bus Factor Radar is a full-stack web app built with Next.js and AWS Amplify Gen 3. You sign up with email and password, start a team or join one with a six-character code, and claim the duties that would stop without you. The dashboard shows each team's live bus factor (the lowest of its duties), a coverage meter toward the goal of three verified people per duty, a risk heatmap of duties against members, the single points of failure that are still at bus factor 1, and a cross-training plan that names who to ask next — exportable as Markdown without exposing the join code. Row-level security in the Postgres database keeps every team's duties, checks and attempts visible only to that team, and the join code is readable only by the team owner.

## A tip for anyone building this kind of tool

Let the person who claims the knowledge write the test, and let a different person do the reviewing. The claimant knows which three questions separate "I read the wiki once" from "I can run this on my own"; a peer or the team owner, never the attempt's author, marks the result. That one separation is what turns a self-assessed survey into a number you can act on — and it is also what keeps the data honest when the score moves.

## Lessons learned

- **The database can hold the rules, not just the rows.** Computing the bus factor in SQL from verified attempts only meant the client cannot flatter the score, and the review rules (a reviewer never reviews their own attempt; a peer can never pass themselves) live in row-level security policies rather than in code someone can route around.
- **Deploying a schema change taught me the migration rule.** When the app's data model pivoted, the fix went into a new migration that drops the old tables, because an applied migration file is never renamed or removed — a backend out there had already run it.
- **Optional means optional.** Drafting the three questions with Amazon Bedrock is a button, not a dependency: with the integration unconnected, the mechanic works fully with hand-written questions, which also keeps the run cost at zero.
- **The demo matters as much as the feature.** A password-free demo path that opens a seeded team in one click made it possible to show the whole loop — claim, check, attempt, pass, score moves — in one take.

## Run cost

The app runs for **$0 a month on the Amplify Basic plan**: free-tier hosting, the managed backend database and email/password auth, with no paid add-ons or custom domains. One thing to know: an idle backend **pauses after 7 days without traffic**. It keeps its data but serves no requests until you resume it (`aws amplifygen3 backend resume`), which is worth doing before any demo.

## Links

- Live app: `[LIVE APP URL — added after the production deploy]`
- Public repo: `[PUBLIC REPO URL — added when the repository goes public]`
- Demo video: `[VIDEO URL — added when the video is published]`

*Built for the Amplify Your Ideas hackathon on AWS Builder Center.*
