# Winning Amplify Your Ideas: the evidence-ranked playbook

*Prepared December 29, 2026 from public sources. All sources accessed December 29, 2026 (Pacific Time).*

## Executive answer

**Project: Bus Factor Radar** (#workplace-efficiency). A team maps the tasks only one person can do; peers verify each "only I can do this" claim with a short shadow check (Bedrock can draft three questions from a pasted SOP); a dashboard computes a live bus factor per task, a risk heatmap and a cross-training plan.

**Category: #workplace-efficiency**, provided the entry names a specific non-software operator (a clinic practice manager, a property-management office, a warehouse receiver) and makes verification deterministic; the category is crowded with developer-default tools, and the whitespace is verifiable operational risk [1][43][49].

**Baton verdict: pivot the mechanic, keep the scaffold.** Baton as a plain checklist scores 2/5 on originality in a crowded handover market and a saturated category, and originality is 25% plus the tie-break [2][68][69]. Bus Factor Radar reuses Baton's auth, join code, member RLS and dashboard in the same category, but replaces the checklist with a mechanic judges have not seen: a risk number that drops only when a second person passes a verification check.

**Why.** Originality is 25% and the tie-breaker [2]; Gates 1–2 are global cuts, so category choice mainly changes Gate 3, where each category awards two winners [1][2]; registrations overstate submissions (18,000 registered vs 570 submissions) [39][33][41]; and the ship gate plus the free-tier backend pause can eliminate a good entry silently [2][23][24].

## How the judging works

**Pipeline.** A pass/fail ship gate comes first. Gate 1 (AI plus human review) advances the top 100 by composite score — about 1.6% of the 6,233 participants counted on December 29. Gate 2 sends those 100 to AWS experts, who pick 50 finalists. Finalists get panel feedback and one week to revise; Gate 3 re-scores and picks 10 winners, a champion and runner-up per category. Judging runs January 16–February 12, 2027 PT; winners are announced the week of February 22. Ties go to Technical innovation and originality [1][2]. Gate 1's AI-versus-human weighting is unpublished; write for a text-reading scorer and a live human [2][8].

**Four criteria, 25% each** [1]: technical innovation and originality ("how fresh the idea is and how creatively it uses Amplify and other AWS services": a new approach to a familiar problem, an unexpected mix of services, a feature judges haven't seen); craft and execution (clean UI, error handling, organized repo, a README that lets someone else run it, reliability at the public URL); usefulness and impact (a named user, a clear problem, proof the app makes their day faster, easier or better); creativity and storytelling (open with the problem, show the app working in the video, share an honest "aha"). Mirror this wording in the app, article and video.

**Ship gate (no exceptions)** [2][4][7]: live public URL on the Amplify free tier at evaluation, accessible to both the AI scoring system and human judges; public repo with an OSI license; video under three minutes on YouTube, Vimeo, Facebook Video or Youku with a verbal competition mention, `#AWSAmplifyCompetition` at the start of the description, no unlicensed music or trademarks; Builder Center article of at least 500 words covering (a) overview and problem, (b) "aha", (c) a tip, (d) lessons and what you would do differently, (e) running cost, (f) category, (g) links to app, repo and video; one category tag; proof the Amplify skill in the AWS Agent Toolkit was installed and used; original, unpublished app [1][2][4]. The Builder Center project must be **published**, not a draft — at the end date everything freezes [6]; title (255 characters), description (512), cover (1200x675), up to five tags, repo and demo links are the structured text a scorer reads [6].

**Judge access.** The rules say only "accessible to both the AI scoring system and human judges"; credentials never appear [2]. An AWS Japan employee reports a December 10 organizer Q&A answer asking sign-in apps to add a password-free guest or demo mode so judges and AI scoring can use the URL without contacting the author, and advises plain labels so an AI can operate the UI [5]. Ship a demo path anyway: winning Builder Center entries removed the login wall or offered a self-serve demo, and Devpost tells entrants to give test credentials or a demo mode [33][42][84].

**Judges and silent killers.** The five listed judges' public profiles match AWS technical field roles (TAMs, solutions architects, cloud architects), so Gate 2–3 likely reward architecture, security and cost realism [10][11][12][13][14]. On Basic a backend sleeps after five idle minutes and wakes in seconds, but after seven days without branch use it **pauses**: it keeps data, serves no requests, and a request does not wake it — run `aws amplifygen3 backend resume` [23][24][25]. Judging spans four weeks; at one BCU, 100 BCU-hours per backend per month is about 4.2 days of continuous activity, so 24/7 polling would pause it, while a sparse real request every few days prevents the pause [23][26]. Limits pause rather than bill (1M CDN requests, 100 GB transfer, 1 GB per branch, 100 BCU-hours per backend, 5 vCPU-hours including builds); Bedrock and S3 bill separately [23][27].

## What "original" means here, and what is saturated

The rubric defines originality as "a new approach to a familiar problem, an unexpected mix of services, or a feature that makes judges say 'I haven't seen that before'" [1]. Winners rarely ship a generic assistant: they pick one overlooked user, solve one concrete workflow, and make the sponsor's signature capability structurally necessary — EcoLafaek's waste photos to cleanup jobs (Nova-Pro, AgentCore), HealthSurface's source-labeled items where code decides facts, BlastGuard's court-verifiable invoice arithmetic under Amplify RLS [46], MyFixam's "what artisans wanted was to get paid, safely", Modal Literacy built solo by a teacher of the Deaf, Spare Key's "names stay on the device; the cloud gets codes", and Unforged's DKIM-checked claim-once ledger [33][34][35][40][38][37][42].

The field is sampled, not censused: on December 29 GitHub search returned 109 public repos matching "Amplify Your Ideas"; a sample of 120 repos and 63 videos carried explicit tags on only social-good 16, workplace 6, commercial 5, daily-life 3 and personal-expression 2, and some entries use Gen 2 [43][44][45][50]. Directionally:

- **#workplace-efficiency**: crowded with developer-default tools (meeting notes, release rehearsals, AI-output checks and prompt-injection scanners, shift and handover boards, trackers); whitespace is a non-software operator with deterministic reconciliation, compliance evidence or institutional memory [43][45][51].
- **#social-good**: most crowded (scam and fraud checkers, caregiver medication apps, disaster prep, plain-language explainers, tutoring, volunteer matching); institution-scale outcomes and accessibility stand out [43][49][62].
- **#daily-life-enhancement**: saturated with meal planners, food expiry, expense and habit trackers, rental helpers; fresher is administrative and legal-life documents with money consequences [43].
- **#commercial-potential**: fewer high-quality entries but a high bar — booking and quoting clones are common, while strong entries name a vertical, a loss and a payback [43][47][48].
- **#personal-expression**: quietest lane (2 of 120 tagged, quality looks thin) but usefulness and impact is hardest to prove there [43][45].

Official example ideas (meeting-notes summarizer, meal planner, local-service booking, tutoring match, portfolio builder) seed these defaults, so a familiar shape needs a new mechanism or a named niche [1][36].

## Ranked candidate projects

Scores are 1–5: the concept audit's judgment across the four rubric criteria plus build feasibility; they are estimates from research, not measured outcomes [68][69][70][71][73][74].

| Rank | Project | Category | Orig. | Craft | Impact | Story | Feas. | Originality / competition |
|---:|---|---|---:|---:|---:|---:|---:|---|
| 1 | Bus Factor Radar | #workplace-efficiency | 4 | 4 | 5 | 5 | 4 | High: peer-verified checks + live score; matrices exist, verification does not |
| 2 | Curio | #personal-expression | 4 | 5 | 3 | 5 | 5 | High: co-curated object exhibits; quietest category; Are.na/StoryWorth adjacent |
| 3 | SteadyHome | #daily-life-enhancement | 3 | 4 | 5 | 5 | 4 | Medium: single-user photo audits exist; multi-user proof is the wedge |
| 4 | TalkBridge | #social-good | 3 | 4 | 5 | 5 | 4 | Medium: near the tutoring-match example; crowded; pair RLS is the hook |
| 5 | Sibling Rota | #daily-life-enhancement | 3 | 4 | 5 | 5 | 4 | Medium: Lotsa covers the care calendar; fairness ledger is the wedge |
| 6 | ShiftGuard | #commercial-potential | 3 | 4 | 5 | 4 | 4 | Medium: incumbents bundle pieces; explainable compliance offers are the wedge |
| 7 | Baton | #workplace-efficiency | 2 | 4 | 4 | 4 | 5 | Low: crowded handover market and saturated category |
| 8 | Tree Tender | #social-good | 2 | 4 | 4 | 4 | 5 | Low: Athens' Adopt-a-Tree already logs "I watered my tree!" |
| 9 | Waitlist Autopilot | #commercial-potential | 2 | 4 | 4 | 3 | 4 | Low: Waitwhile already covers waitlist and reminder flows |
| 10 | Pantry Relay | #social-good | 1 | 4 | 4 | 3 | 4 | Low: essentially Olio plus Food Rescue US |

**1. Bus Factor Radar — #workplace-efficiency (4/4/5/5/4).** *Pitch:* map tasks only one person can do; peers pass short shadow checks (Bedrock drafts three questions from a pasted SOP); a dashboard computes a live bus factor, risk heatmap and cross-training plan. *Originality:* skills-matrix tools exist (Vact), but peer-verified checks plus a live score is fresh [1][70]. *Gen 3 hook:* teams, tasks, claims, checks and attempts in Postgres with membership RLS via a `SECURITY DEFINER` helper; a SQL view or RPC computes the score; optional Bedrock; polling only [15][17][18][19][31][20]. *Usefulness:* median tenure 3.9 years, $5,475 average nonexecutive cost per hire, 62% struggling with too much time searching, 12% strongly agreeing onboarding is great (2018) [55][52][54][53]. *Aha:* a red single-owner task becomes verified and the risk number drops. *Feasibility:* reuses Baton's auth, join code and RLS. *Risk:* looks like a skills matrix unless verification is central.

**2. Curio — #personal-expression (4/5/3/5/5).** *Pitch:* a tiny museum for personal objects — museum labels (title, story, provenance, photo or emoji), rooms, co-curators via join code, a public exhibit with guestbook and "on loan" toggle. *Originality:* highest-upside swing; Are.na and StoryWorth prove curation demand, but neither offers co-curated object exhibits [71][72]. *Usefulness:* weak — 52% of U.S. adults made art in 2022, participation not pain [65]. *Aha:* turn an heirloom into an exhibit, invite a sibling as co-curator, publish the room. *Feasibility:* highest. *Risk:* toy perception, image moderation, storage; the story must carry impact.

**3. SteadyHome — #daily-life-enhancement (3/4/5/5/4).** *Pitch:* a room-by-room home safety audit for an aging parent: photo checklist, prioritized fixes with cost ranges, siblings claiming fixes by join code, contractor-ready report. *Originality:* SafeHome AI ($19.99, photos) and similar single-user tools exist; multi-user assignment, proof and handoff are the wedge [73]. *Usefulness:* more than one in four older adults fall yearly, over 43,000 deaths and about 4.5 million ED visits in 2024 (search excerpts); 63 million U.S. family caregivers [67][66][56]. *Aha:* a photo reveals a hazard; a sibling claims the fix and the report shows it resolved. *Feasibility:* solid. *Risk:* adjacent tools; medical claims; photo privacy.

**4. TalkBridge — #social-good (3/4/5/5/4).** *Pitch:* 1:1 ESL conversation practice for local volunteer programs: volunteers post availability, learners request, a coordinator matches; pair-scoped notes, topic cards, session logs, join code. *Originality:* strong story, but near the official "tutoring match app" example and social-good is the most crowded category [1][43]. *Usefulness:* about seven million California adults (roughly 18%) speak English "less than well"; 63 libraries serve 5,600+ ESL learners [75]. *Aha:* a learner requests a slot, the coordinator matches, and one pair's notes stay invisible to another. *Feasibility:* solid. *Risk:* safeguarding, privacy; cold start; no reminders without cron.

**5. Sibling Rota — #daily-life-enhancement (3/4/5/5/4).** *Pitch:* a shared care rota among siblings for an aging parent: recurring rides, calls, meals and meds; claim slots; log hours and expenses; fairness score; handoff notes; join code. *Originality:* Lotsa Helping Hands already posts requests and sends reminders; the fairness ledger, expense split and sibling buy-in are the wedge [74]. *Usefulness:* 63 million caregivers, nearly 1 in 4 adults, up 20 million since 2015; 27 hours per week; 47% report negative financial impact [56][57]. *Aha:* the fairness score shifts as one sibling claims three rides and another logs a cost. *Feasibility:* solid. *Risk:* incumbent overlap; no reminders.

**Ranks 6–10 in brief.** *ShiftGuard* (3/4/5/4/4): explainable, compliance-aware shift offers; When I Work already bundles pieces [76]. *Baton* (2/4/4/4/5): the current checklist — see the verdict below. *Tree Tender* (2/4/4/4/5): street-tree watering; Athens' Adopt-a-Tree already logs "I watered my tree!" [80]. *Waitlist Autopilot* (2/4/4/3/4): Waitwhile already moves bookings to waitlists [77]. *Pantry Relay* (1/4/4/3/4): Olio has 9 million users and 140 million meals shared; Food Rescue US runs surplus-to-agency logistics [78][79].

## Baton verdict: pivot the mechanic, keep the scaffold

**Why not keep the checklist.** Baton scores 2/5 on originality: relational CRUD with member RLS, and "relay-readiness" is a label, not a mechanic. The market is crowded — Flamekeeper (AI interviews the departing employee and drafts the handover, updated December 20, 2026) and Bridger — and the sample already includes handover and shift boards (HandoverHQ, ShiftSwap Board, ShiftLoom, Shift Gap, FloorPulse) [68][69][43]. With 25% on originality plus the tie-break, a checklist starts at a structural disadvantage [1][2].

**Why keep the problem.** Role-transition has the strongest official numbers reviewed: $5,475 average nonexecutive cost per hire and $35,879 executive [52]; median tenure 3.9 years in January 2024, lowest since 2002 [55]; 62% of workers struggling with too much time searching [54]; and a natural departing-employee-to-successor two-user loop. Replace the mechanic, not the problem.

**What to salvage.** The Next.js 16.5.3 scaffold, email/password auth, the join-code pattern, the `private.my_*()` helpers and owner policies, the dashboard shell, README and MIT license, the two-user RLS test approach, the demo-mode plan and the submission pack.

**Build instead: Bus Factor Radar.** Entities: teams, members, tasks (critical duties, not job titles), claims ("only I can do this"), shadow_checks (three questions per task, drafted by Bedrock from a pasted SOP or written by the claimant), attempts (a peer's answers), verification flags, bus factor per task. A task starts red at bus factor 1; a peer passes the check, the task turns verified and the team's risk drops. The score is computed deterministically in SQL from verified-peer counts — never by the model — so it is auditable and explainable in one sentence. The dashboard shows a risk heatmap, a "single points of failure" list and an exportable cross-training plan; a second user joins by code, attempts a check and moves the number. Bedrock drafts questions and summarizes gaps after the model is called once and pinned, with a per-user AI budget RPC bounding spend [20]; without Bedrock the mechanic works with hand-written questions. Name one non-software operator (a clinic practice manager, a 12-person property-management office, a warehouse receiver) and tell the story: "if this one person is out sick, three tasks stop; the team can prove who else can do them."

**If you keep the Baton name.** Ship the same verification mechanic inside Baton: a handoff item is "handed over" only when the incoming owner passes a shadow check, and the readiness meter is earned, not self-declared. That minimum change moves originality from 2 to roughly 4.

| Criterion | Differentiator | Demo beat | Article angle |
|---|---|---|---|
| Technical innovation & originality (25%, tie-break) | Peer-verified shadow checks plus a deterministic SQL bus-factor score; Bedrock only drafts questions, never decides the score; RLS-enforced team separation | Red single-owner task → peer answers three questions → task verified → risk number drops | "The score that only drops when a second person passes" |
| Craft & execution | Tested two-user RLS, adversarial non-member test, `db lint`, error and loading states, password-free demo, plain labels, runnable README with skill proof | Two browser windows, two users, one live score; a third signed-out window cannot read the team | "How I tested row-level security with two accounts and a signed-out tab" |
| Usefulness & impact | One named operator and one measured outcome: risk count before and after, shadow time, exported plan; sourced anchors with dates | Dashboard goes from "3 single points of failure" to "1" after two checks | "What a 12-person office loses when one person is out" — sourced numbers and limits |
| Creativity & storytelling | Open on the person, not the database; the aha is that the team believed two people could do a task until a check proved only one could | A peer fails a check first, then passes after a short SOP — the score stays red until it is real | "The task everyone thought two people could do" |

## Category strategy

| Category | Competition (sample) | Fit and evidence | Verdict |
|---|---|---|---|
| **#workplace-efficiency** | Crowded with dev-tool entries (meeting notes, release rehearsals, AI-output checks, shift and handover boards); 6 of 120 tagged [43][45] | Strongest impact numbers; two-user loops; whitespace is non-software operators with deterministic verification | **Recommended** with Bus Factor Radar: verified operational risk is not another dev-tool checklist |
| **#personal-expression** | Quietest: 2 of 120 tagged; portfolios, journals, worldbuilding, family memory, toys [43] | Weakest acute-pain evidence; arts participation is broad, not painful [65] | **Fallback only** with Curio: best top-2 odds, hardest impact score |
| **#social-good** | Most crowded: 16 of 120 tagged; scam checkers, caregiver meds, disaster prep, explainers, tutoring, volunteering [43][49] | Needs measurable improvement for underserved communities; accessibility (95.9% fail WCAG) and food waste are freshest [1][62][64] | **Avoid** unless institution-scale outcome or fresh accessibility number |
| **#commercial-potential** | Fewer strong entries (5 of 120), but booking/quoting clones are common [43][47][48] | Needs a narrow vertical with verifiable loss math and payback [63] | **Viable** only with narrow vertical and loss math |
| **#daily-life-enhancement** | Saturated: meal planners, food expiry, expense and habit trackers, rental helpers; 3 of 120 tagged [43][45] | Large pains: 63M caregivers; 37% could not cover a $400 emergency; 41% have medical or dental debt [56][60][59] | **Workable** with SteadyHome or a money-consequence document workflow |

**Overall.** Gates 1 and 2 are global cuts, so a quieter category does not help there; category choice mainly changes Gate 3, where two of the ten prizes are decided per category [1][2]. Stay where evidence, demo and mechanic are strongest: **#workplace-efficiency with Bus Factor Radar**, one polished entry, one tag [2].

## Execution plan for the remaining ~17 days (December 29 – January 15)

Dates are targets, with January 14–15 held as buffer; the deadline is January 15, 2027 at 11:59 PM PST [3].

1. **Dec 29–Jan 1 — Lock mechanic and user.** Choose Bus Factor Radar on the Baton scaffold; name one non-software operator; write the problem sentence, measured change and rubric map. Confirm account type and Region (new accounts get one of seven Regions; docs say `us-east-2` for the US, the deploy plan passes `us-east-1`) [30]. Confirm `aws agent-toolkit list-installed-skills` shows `aws-amplify`; Node 24, `amplifygen3` 2.43.0+, `agent-toolkit` 2.35.0+, Docker or Finch [29][21][28]. Keep a build journal as skill proof [28][33].
2. **Jan 1–Jan 7 — Build.** One migration for teams, members, tasks, claims, shadow_checks, attempts: grants to `authenticated` only, RLS on every table, `(select auth.uid())` policies, `SECURITY DEFINER` helpers in a `private` schema, no `anon`, no `USING (true)` [16][17][32]. A SQL view or RPC computes bus factor and heatmap [19]. Screens: sign-in/up, team create/join, task map, shadow check, dashboard, export. Optional Bedrock drafts questions from a pasted SOP — call the model once, then create and pin the integration [20]. Poll only; no realtime, cron or edge functions exist [18][31].
3. **Jan 1–Jan 7 — Judge access.** Add a password-free demo: seeded demo team and one-click entry via a pre-verified account (`aws amplifygen3 backend user create --env production --email ... --email-verified`, sends no email) or a read-only demo RPC [22]. Plain labels; test with headless Playwright [5]. Add a three-step "try this first" walkthrough to README, article and project page [84][85].
4. **Jan 4–Jan 8 — Craft and tests.** `npm run lint`, `npm run build`, `aws amplifygen3 local run`, `aws amplifygen3 local db lint --level error` [21][17]. Test two signed-in users and a signed-out client through the Data API, including that a non-member cannot read or write another team's rows and an UPDATE policy without SELECT fails closed [4][17]. Error and loading states, runnable README, MIT license [33].
5. **Jan 7–Jan 9 — Deploy live.** Preview deploy, test logged out and with two fresh accounts, delete test data; production deploy, verify the public URL logged out [4][23]. Confirm Basic allowances (1M CDN requests, 100 GB transfer, 100 BCU-hours per backend, 1 GB per branch, 5 vCPU-hours including builds); limits pause rather than bill [27].
6. **Jan 8–Jan 11 — Video.** 2:40–2:50: app on screen within 10 seconds, one user and one task, the red task becoming verified and the risk number dropping, demo URL on screen; speak the competition mention; hand-write the script [84]. Publish publicly on YouTube with `#AWSAmplifyCompetition` at the very start of the description, no unlicensed music or trademarks [2]. Playwright recording, Polly narration and ffmpeg captions took one walkthrough about 13 minutes [5].
7. **Jan 8–Jan 12 — Article.** At least 500 words (aim 900–1,200), opening with the problem and named user, covering (a)–(g), with run cost as a table (Amplify Basic $0 within allowances; Bedrock and S3 billed separately; observed spend) [2][27]. Mirror the four criteria in headings; sourced numbers with dates, an honest "aha", a "what it does not do yet" section, skill proof and the demo walkthrough [82][83].
8. **Jan 9–Jan 13 — Publish and submit.** Public repo with MIT license, README and skill proof; article and video published; Builder Center project filled (title ≤255 characters, description 512, cover 1200x675, one tag `#workplace-efficiency`, repo and demo links); confirm **Published**, not a draft, before January 15 at 11:59 PM PST [6].
9. **Jan 15–Feb 12 — Keep it alive.** A paused backend serves no requests and a request does not wake it [24][25]. Schedule a real Data API request every two to three days — not 24/7 polling, since 100 BCU-hours at one BCU is about 4.2 days of continuous activity — check "Last used" with `aws amplifygen3 app get`, and run `aws amplifygen3 backend resume` if paused [23][25][5]. Watch storage, BCU-hours and CDN requests; keep the demo account and seeded data.
10. **Finalist revision week (expected early February; exact dates unpublished).** Gate 3 re-scores the revised submission on the same criteria: treat panel feedback as a build sprint and lift the weakest criterion first; rebuild if feedback names a premise problem — ASET rebuilt after judges called it single-domain with no differentiation and no user validation, and won the Global Champion title [81][82][83]. Keep the live app and every ship-gate requirement intact; resubmit within the one-week window; with no revisions, the original submission is judged [2]. Audit the ship gate twice before submitting [2][4][6][7].

## Uncertainties

- **Gate 1 mechanics unpublished:** AI/human weighting, scorer tools, and whether the scorer drives the live URL or only reads text are unknown [2][8].
- **Demo-mode guidance secondhand:** the December 10 organizer Q&A answer is an AWS Japan employee's summary; the Discussion tab could not be read [5].
- **Finalist revision logistics unpublished:** how revisions are submitted and exact dates are not described; the FAQ says projects freeze at the end date [6][2].
- **Category allocation at Gates 1–2 unclear:** rules say overall top 100, then top 50; only Gate 3 is explicitly per category [1][2].
- **Judge identities inferred** from public profiles matching sidebar aliases; no judge statements found [10][11][12][13][14].
- **Crowding is directional:** 120 public repos and 63 videos, mostly early publishers; only a minority tag a category; the Projects tab is client-rendered and its API returned 403 [43][44][45].
- **Registrations overstate submissions:** 6,233 participants on December 29, 5,921 on December 28, "more than 4,000" on December 18; a third-party tracker's 3,371 conflicts. Comparables: 18,000 registered vs 570 submissions; 3,812 participants vs 326 submissions [3][4][9][39][33][41]. Per-category counts are unknown.
- **Gen 2 versus Gen 3:** whether Gen 2 is disqualifying or only penalized is unclear [1][2].
- **Skill-proof format unspecified:** only "Proof that the Amplify skill was installed in the AWS Agent Toolkit, and used to build your app"; the form is behind sign-in and was not inspected [1][3][29].
- **Documentation conflicts:** storage 2 GB-months/account and 1 GB/branch vs 1 GB/backend; Node 24+ vs 22.12+; Regions 7 vs 3. Treat 1 GiB/branch, Node 24, 7 Regions as current [26][21][30].
- **Keep-alive unspecified:** which request resets the seven-day clock is unknown; one walkthrough found only Data API calls counted as use, not HTML pings [24][5].
- **Region/Bedrock constraints:** whether Bedrock can pin a model outside the assigned Region is unverified; the deploy plan uses `us-east-1` while docs assign US new accounts to `us-east-2` [30][20].
- **Impact statistics caveats:** AARP out-of-pocket $7,200 (July 2025) vs $11,508 (March 2026); SHRM averages vs lower secondary medians (member-gated report); Gallup's 12% is 2018; WHO's 1.3 billion is global; WebAIM detects only automated failures; CDC figures are search excerpts [56][58][52][53][62][61][67].
- **Scores are judgment:** the ranked scores are the concept audit's estimates, not measured outcomes; Baton's actual UI and code were not reviewed [68][69].
- **Partial access:** some pages (Devpost galleries, LinkedIn, CDC) were blocked or script-rendered and read through excerpts; dates sometimes approximate; the deadline appears as both PST and PT [2][3].

## Sources

All sources accessed December 29, 2026 (Pacific Time).

**Rules, judging and the field**

1. Amplify Your Ideas | Hackathon | AWS Builder Center — https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas — AWS Builder Center (Amazon Web Services), AWS, 2026-12-07.
2. Amplify your Ideas Competition - Terms and Conditions (Rules tab) — https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules — AWS Builder Center (Amazon Web Services), AWS, 2026-12-09 (last updated).
3. That app idea you keep coming back to could win $15,000 — https://builder.aws.com/content/3Nf3J1dL47nHYBNjnDDww7EGWuQ/that-app-idea-you-keep-coming-back-to-could-win-dollar15000 — AWS Builder Center, Ben Fowler, 2026-12-18.
4. AWS has a $100,000 Amplify hackathon. I can't enter, so I'm building along — https://builder.aws.com/content/3O5RQ4t2A1Xs9nn8sFh05k8orQm/aws-has-a-dollar100000-amplify-hackathon-i-cant-enter-so-im-building-along — AWS Builder Center, Duc Vo, 2026-12-28.
5. 年末年始に Amplify Gen 3 で Web アプリを作り、Amplify Your Ideas に応募してみないか — https://zenn.dev/aws_japan/articles/00cfbf686687dd — Zenn (AWS Japan contributors), icoxfog417, 2026-12-27.
6. AWS Builder Center FAQs — https://builder.aws.com/faq — AWS Builder Center, AWS.
7. Zero to Shipped - FAQs — https://builder.aws.com/content/3JVxSt0eLCUFivz63h9RFbQtmLv/zero-to-shipped-faqs — AWS Builder Center, Ben Fowler, 2026-09-18.
8. AWS opens a US$100,000 hackathon for apps built on the new Amplify — https://news.sulat.com/2026/12/09/aws-amplify-hackathon/ — Sulat AI & Tech News, JP Caparas, 2026-12-09.
9. Amplify Your Ideas: $100,000 prizes, due Jan 15 — https://aicontest.info/contest/amplify-your-ideas/ — AI Contest (aicontest.info), AI Contest editorial, 2026-12-26.
10. Hardik Mody - Profile | AWS Builder Center — https://builder.aws.com/community/@hmody — AWS Builder Center, Hardik Mody.
11. Hari (@hkrishg) - Profile | AWS Builder Center — https://builder.aws.com/community/@hkrishg — AWS Builder Center, Hari.
12. Ram Nethi - LinkedIn profile — https://www.linkedin.com/in/ramnethi — LinkedIn, Ram Nethi.
13. Manideep Reddy Gillela - LinkedIn profile — https://linkedin.com/in/manideep-reddy-gillela — LinkedIn, Manideep Reddy Gillela.
14. Sunil Divvela - HackerNoon profile — http://hackernoon.com/u/sdivvela — HackerNoon, Sunil Divvela.

**Amplify Gen 3 documentation and guides**

15. Getting started - AWS Amplify User Guide — https://docs.aws.amazon.com/amplify/latest/userguide/welcome.html — Amazon Web Services, AWS.
16. Tables and migrations - AWS Amplify User Guide — https://docs.aws.amazon.com/amplify/latest/userguide/backend-data.html — Amazon Web Services, AWS.
17. Secure your data - AWS Amplify User Guide — https://docs.aws.amazon.com/amplify/latest/userguide/backend-rls.html — Amazon Web Services, AWS.
18. Data API - AWS Amplify User Guide — https://docs.aws.amazon.com/amplify/latest/userguide/backend-data-api.html — Amazon Web Services, AWS.
19. Call database functions - AWS Amplify User Guide — https://docs.aws.amazon.com/amplify/latest/userguide/backend-data-api-rpc.html — Amazon Web Services, AWS.
20. Amazon Bedrock - AWS Amplify User Guide — https://docs.aws.amazon.com/amplify/latest/userguide/integrations-amazon-bedrock.html — Amazon Web Services, AWS.
21. Docker and Finch - AWS Amplify User Guide — https://docs.aws.amazon.com/amplify/latest/userguide/backend-local-runtimes.html — Amazon Web Services, AWS.
22. Manage users - AWS Amplify User Guide — https://docs.aws.amazon.com/amplify/latest/userguide/backend-users.html — Amazon Web Services, AWS.
23. Pricing and spend limits - AWS Amplify User Guide — https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html — Amazon Web Services, AWS.
24. Capacity - AWS Amplify User Guide — https://docs.aws.amazon.com/amplify/latest/userguide/backend-capacity.html — Amazon Web Services, AWS.
25. Amplify backend - AWS Amplify User Guide — https://docs.aws.amazon.com/amplify/latest/userguide/deploy-backend.html — Amazon Web Services, AWS.
26. Quotas for AWS Amplify — https://docs.aws.amazon.com/amplify/latest/userguide/quotas-chapter.html — Amazon Web Services, AWS.
27. AWS Amplify Pricing — https://aws.amazon.com/amplify/pricing/ — Amazon Web Services, AWS.
28. Deploy with AI coding agents - AWS Amplify User Guide — https://docs.aws.amazon.com/amplify/latest/userguide/deploy-with-ai-agents.html — Amazon Web Services, AWS.
29. AWS CLI - Agent Toolkit for AWS — https://docs.aws.amazon.com/agent-toolkit/latest/userguide/aws-cli.html — Amazon Web Services, AWS.
30. AWS Regions for your projects — https://docs.aws.amazon.com/accounts/latest/reference/project-regions.html — Amazon Web Services, AWS.
31. What Is Available (backend-available.md) — https://github.com/aws/agent-toolkit-for-aws/blob/main/plugins/aws-core/skills/aws-amplify/references/backend-available.md — GitHub (aws/agent-toolkit-for-aws), AWS.
32. Policy Patterns (backend-auth-policies.md) — https://github.com/aws/agent-toolkit-for-aws/blob/main/skills/core-skills/aws-amplify/references/backend-auth-policies.md — GitHub (aws/agent-toolkit-for-aws), AWS.

**Prior winners and comparable hackathons**

33. HealthSurface: Health news, funding and jobs, labeled by source type — https://hellonadine.com/projects/healthsurface — Nadine E. portfolio, Nadine E..
34. Congratulations to the Winners of the AWS AI Agent Global Hackathon! — https://aws-agent-hackathon.devpost.com/updates/38140-congratulations-to-the-winners-of-the-aws-ai-agent-global-hackathon — Devpost / AWS, AWS, 2025-12-05.
35. Achievements: from Dili to the world | EcoLafaek — https://www.ecolafaek.com/achievements — EcoLafaek.
36. AWS Amplify x Hashnode Winners — https://townhall.hashnode.com/aws-amplify-winners — Hashnode, Daniela Passos, 2023-08-24.
37. #BuildHybridAI 2026 project gallery — https://firebasehybridaihackathon.devpost.com/project-gallery — Devpost / Firebase, Firebase, 2026-12.
38. Replit 10 Year Buildathon winners — https://buildathons.replit.app/replit-10-year-buildathon/winners — Replit, Replit, 2026-05.
39. AI Agents Hackathon 2025 - Category Winners Showcase — https://microsoft.github.io/AI_Agents_Hackathon/winners/ — Microsoft, Microsoft, 2025-05.
40. She almost didn't submit, then won $100,000 at the Build with Gemini XPRIZE — https://info.devpost.com/blog/hackathon-winning-project-myfixam — Devpost, Darlyze Calixte, 2025-11.
41. Unforged | Ashutosh Jha — https://www.ashutosh887.in/projects/unforged — Ashutosh Jha (personal site), Ashutosh Jha, 2026.
42. A payment screenshot is a picture. Here is how I made the bank's signed email the judge — https://builder.aws.com/content/3JztvFTHp1kaXp1h1nDiCkKltr4 — AWS Builder Center, Ashutosh Jha, 2026-10-02.

**Category saturation and public entries**

43. GitHub repository search for "Amplify Your Ideas" — https://github.com/search?q=%22Amplify+Your+Ideas%22&type=repositories — GitHub, GitHub.
44. GitHub repository search API for "Amplify Your Ideas" — https://api.github.com/search/repositories?q=%22Amplify+Your+Ideas%22 — GitHub, GitHub search API.
45. YouTube search: "Amplify Your Ideas" — https://www.youtube.com/results?search_query=%22Amplify+Your+Ideas%22 — YouTube.
46. armageden/blastguard — https://github.com/armageden/blastguard — GitHub, armageden, 2026-12-10.
47. Imaya-thillai/tankerproof — https://github.com/Imaya-thillai/tankerproof — GitHub, Imaya-thillai, 2026-12-27.
48. javierguioc/closer — https://github.com/javierguioc/closer — GitHub, javierguioc, 2026-12-14.
49. tian77-jq/medthread — https://github.com/tian77-jq/medthread — GitHub, tian77-jq, 2026-12-28.
50. Building SevaConnect ... with AWS Amplify Gen 2 — https://builder.aws.com/content/3NgcQihVxfLxVasl8gwcUWgP37o/building-sevaconnect-a-serverless-hyperlocal-home-services-marketplace-with-aws-amplify-gen-2 — AWS Builder Center, Gaurav Yadav, 2026-12-19.
51. From Classroom to Global Recognition: My Journey to Becoming a Top 50 AWS Builder Center Winner — https://builder.aws.com/content/3GrIldyx4M2JIKTOW1XhRRUolpy/from-classroom-to-global-recognition-my-journey-to-becoming-a-top-50-aws-builder-center-winner — AWS Builder Center, Sankar Saravanakumar, 2026-07-22.

**Problem-impact evidence**

52. SHRM Releases 2025 Benchmarking Reports: How Does Your Organization Compare? — https://www.shrm.org/about/press-room/shrm-releases-2025-benchmarking-reports--how-does-your-organizat — SHRM, 2025-10-15.
53. Why the Onboarding Experience Is Key for Retention — https://www.gallup.com/workplace/235121/why-onboarding-experience-key-retention.aspx — Gallup, 2018-05-16.
54. Work Trend Index: Will AI Fix Work? — https://www.microsoft.com/en-us/worklab/work-trend-index/will-ai-fix-work — Microsoft WorkLab, 2023-05-09.
55. Employee Tenure in 2024 — https://www.bls.gov/news.release/archives/tenure_09262024.htm — U.S. Bureau of Labor Statistics, 2024-09-26.
56. New Report Reveals Crisis Point for America's 63 million Family Caregivers — https://www.aarp.org/press/releases/2025-07-24-new-report-reveals-crisis-point-for-americas-63-million-family-caregivers.html — AARP, AARP Press Team, 2025-07-24.
57. Caregiving in the U.S. 2025 — https://www.aarp.org/content/dam/aarp/ppi/topics/ltss/family-caregiving/caregiving-in-us-2025.doi.10.26419-2fppi.00373.001.pdf?mod=article_inline — AARP Public Policy Institute and National Alliance for Caregiving, 2025-07.
58. Valuing the Invaluable 2026: Family Caregivers' Contribution Reaches $1 Trillion — https://www.aarp.org/pri/topics/ltss/family-caregiving/valuing-the-invaluable-2026-update/ — AARP Public Policy Institute, Ari Houser, Selena Caldera, Brendan Flinn and Rita Choula, 2026-03-26.
59. Health Care Debt In The U.S.: The Broad Consequences Of Medical And Dental Bills — https://www.kff.org/health-costs/poll-finding/kff-health-care-debt-survey/ — KFF, Lunna Lopes, Audrey Kearney, Alex Montero, Liz Hamel and Mollyann Brodie, 2022-06-16.
60. Adults who would cover a $400 emergency expense using cash or its equivalent — https://www.federalreserve.gov/consumerscommunities/sheddataviz/unexpectedexpenses-table.html — Board of Governors of the Federal Reserve System, 2025.
61. Disability — https://www.who.int/news-room/fact-sheets/detail/disability-and-health — World Health Organization, 2026-12-01 (updated).
62. The WebAIM Million - The 2026 report on the accessibility of the top 1,000,000 home pages — https://webaim.org/projects/million/ — WebAIM, 2026.
63. New Advocacy Report Shows the Number of Small Businesses in the U.S. Exceeds 36 million — https://advocacy.sba.gov/2025/06/30/new-advocacy-report-shows-the-number-of-small-businesses-in-the-u-s-exceeds-36-million/ — U.S. Small Business Administration Office of Advocacy, 2025-06-30.
64. How Big is the Food Waste Problem in the U.S.—and What Are Its Causes and Impacts? — https://refed.org/food-waste/the-problem/ — ReFED, 2026.
65. New Data Reveal How Adults Participated in the Arts During COVID-19 — https://www.arts.gov/news/press-releases/2023/new-data-reveal-how-adults-participated-arts-during-covid-19 — National Endowment for the Arts, 2023-10-18.
66. About Older Adult Fall Prevention — https://www.cdc.gov/falls/about/index.html — Centers for Disease Control and Prevention, 2026-09-08.
67. Facts About Older Adult Falls — https://www.cdc.gov/falls/data-research/facts-stats/index.html — Centers for Disease Control and Prevention, 2026-09-08.

**Alternatives and prior art**

68. Employee handover software for managers — https://www.useflamekeeper.com/product — Flamekeeper, 2026-12-20.
69. Passing on the knowledge of a role: the options compared — https://askbridger.com/en/knowledge-transfer/tools-compared — Bridger, 2026-11-05.
70. Knowledge Sharing Practices That Eliminate Single Points of Failure — https://vact.com/knowledge-sharing-practices/ — Vact, 2024-10-15 (updated 2025-03-15).
71. About | Are.na — https://www.are.na/about — Are.na.
72. Storyworth - Everyone has a story worth sharing — https://welcome.storyworth.com — Storyworth.
73. SafeHome AI - AI Home Safety Assessment for Aging in Place — https://safehome-ai.com/ — SafeHome AI, Justin Strause.
74. Lotsa Helping Hands - How It Works — https://lotsahelpinghands.com/how-it-works/ — Lotsa Helping Hands.
75. English as a Second Language (ESL) Programs — https://www.library.ca.gov/services/to-libraries/clls/esl/ — California State Library, 2026-03-18.
76. When I Work - Employee Scheduling & Management Software — https://wheniwork.com — When I Work.
77. Waitwhile: Queue Management, Appointments, & Waitlist App — https://waitwhile.com — Waitwhile.
78. Why recycling isn't enough to tackle our waste problem — https://olioapp.com/en/waste-and-our-planet/why-recycling-is-not-enough/ — Olio.
79. Home | Food Rescue US — https://foodrescue.us — Food Rescue US.
80. Adopt-a-Tree in Athens! — https://publicadministration.desa.un.org/good-practices-for-digital-government/compendium/adopt-tree-athens — United Nations Department of Economic and Social Affairs.

**Submission craft and finalist revision**

81. Semi-finalists Instructions (10,000 AIdeas Competition) — https://builder.aws.com/post/39a11B2k6xgpHcIDdMh4K78U7qW_p/semi-finalists-instructions — AWS Builder Center, Ben Fowler, 2026-02.
82. AIdeas Finalist: ASET - Academic Safety and Evidencing Truth — https://builder.aws.com/content/3C9Op6CoAM9vM5BFEnXNFSByj2g/aideas-finalist-aset-academic-safety-and-evidencing-truth — AWS Builder Center, Om Singh, 2026-04-17.
83. AIdeas Finalist: NeuroVoice — https://builder.aws.com/content/3C6m8kDYneFBQuYVRxu1KjHN8FV/aideas-finalist-neurovoice — AWS Builder Center, Yash Aggarwal, 2026-04-16.
84. How to make a winning hackathon demo video — https://info.devpost.com/blog/6-tips-for-making-a-hackathon-demo-video — Devpost, Darlyze Calixte, 2026.
85. How to Write a Winning Devpost Submission, Field by Field — https://hackathontracker.com/blog/how-to-write-a-devpost-submission/ — Hackathon Tracker, 2026-11-17.
