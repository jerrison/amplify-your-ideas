# Bus Factor Radar: proving who can cover the duties only one person can do

*Category tag: `#workplace-efficiency`*

Every small team has a duty that stops when one person is out. In a twelve-person property-management office, if the only person who knows how to submit the property tax and insurance renewals calls in sick, the work waits, and nobody notices until a due date is close. The knowledge is in somebody's head, and the team carries on anyway.

## The problem

The problem is not only that teams lack documentation. A wiki page nobody has rehearsed is not coverage. What a team needs to know is a number: for each critical duty, how many people can actually do it today? The honest answer only shows up when someone else tries the duty and a person who knows it checks the attempt. That number is the bus factor, and tracking it by hand means writing tests, scheduling practice and remembering who passed what.

## The aha moment

The aha moment came when I stopped trying to store the answer and made the team produce it. A member claims a duty and writes three short shadow-check questions, the things only they would know about how the duty really works. A teammate answers them, and the claimant or the team owner marks the answers passed or not passed. The moment a pass is recorded, the duty's bus factor goes up on the dashboard. The score is computed in the database from the passes, never typed in by hand.

## What the app does

Bus Factor Radar is a full-stack web app built with Next.js and AWS Amplify Gen 3. **Try the demo** opens a seeded team of twelve people and 24 duties with one click. From there:

- **Sprint scoreboard.** The team owner starts a coverage sprint, and the app shows coverage, single points of failure and team bus factor at the start and now. The demo team has moved from 29% to 75% coverage, and from 14 single points of failure to 4.
- **Sprint board.** Every duty below the goal of three verified people is open, locked, or waiting for review. A lock means one teammate is working on it, so two people never do the same work.
- **AI deputy.** Amazon Bedrock reads only the notes for a duty and answers the same three questions a teammate would. Where the notes do not say, it is told to answer "Not in the notes". Its answers count only after a person passes them, and a deputy adds at most one to a duty's bus factor.
- **Risk heatmap and cross-training plan.** Duties against members, with a Deputy column, plus a plan that names who to ask next, exportable as Markdown.

Row-level security in the Postgres database keeps each team's duties, checks and attempts visible only to that team.

## A tip for anyone building this kind of tool

Let the person who holds the knowledge write the test, and let a person do the reviewing. The claimant knows which three questions separate "I read the wiki once" from "I can run this on my own". Nobody passes their own answers, and the AI deputy never passes itself. That separation turns a self-assessed survey into a number you can act on.

## Lessons learned, and what I would do differently

- **Let the database hold the rules.** The bus factor, the one-lock-per-duty rule and the review rules live in SQL and row-level security, so the browser cannot flatter the score.
- **An AI answer should not count on its own.** The deputy's answers wait for a person, and they add no more than one.
- **Applied migrations are history.** When the data model changed, the change went into a new migration, because a deployed backend had already run the old one.
- **Check the live demo, not just the code.** The demo button depends on two settings on the deployed app, and I found late that they were missing. Next time the live sign-in page is part of the release check.
- **Slow the video down.** My first demo video was 31 seconds and hard to follow. The new one shows one idea at a time, with a pause between steps.

## Run cost

- **Amplify Basic plan: $0 a month** for hosting, the managed backend database and email/password sign-in, within the plan's allowances.
- **Bedrock: billed per token, outside the free tier.** The live app uses Amazon Nova Lite in `us-east-2`, at $0.06 per million input tokens and $0.24 per million output tokens. One measured deputy run used 246 input and 19 output tokens, about $0.00002. Each user is limited to 10 model calls in 24 hours. Visitors to the demo share one account, which gets 100.

An idle backend pauses after 7 days without traffic. It keeps its data but serves no requests until you run `aws amplifygen3 backend resume`.

## Links

- Live app: https://amplify-your-ideas.amplify.app
- Public repo: https://github.com/jerrison/amplify-your-ideas
- Demo video: https://youtu.be/K90kJA3J6NU

*Built for the Amplify Your Ideas hackathon on AWS Builder Center.*
