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

## Agent-management products: Paperclip and the landscape (added December 30, 2026)

*Added after the December 29 ranking. New sources [86]–[154] were accessed December 30, 2026 (Pacific Time) unless a publication date is given.*

**Verdict in one paragraph.** Paperclip is an open-source (MIT) control plane that runs a company of AI agents: an org chart, heartbeats, task checkout, budgets, approval gates, routines and skills, with 125,290 GitHub stars on December 30, 2026 [86]. It and the 20+ similar products reviewed here manage AI agents or agent teams, not human teams, and none reviewed scores a human team's bus factor or verifies an "only I can do this" claim with a peer's shadow check. They are prior art for the *primitives* Bus Factor Radar uses (roles, single ownership, review gates, skills, audit trail) and a source of reusable patterns, not competitors for its mechanic. The ranking and recommendation do not change: Bus Factor Radar stays #1 in `#workplace-efficiency` at originality 4/5; the main lesson is to keep verification central and not pitch an org chart or skills matrix. The one timely addition is to let Bus Factor Radar map AI workflows and prompts as critical duties, because key-person risk now covers the people who build AI workflows [142][143][144].

### What Paperclip is and does

- **What it is.** "The open-source app everyone uses to manage agents at work" — a Node.js server and React UI that orchestrates a team of AI agents as a company; "If OpenClaw is an employee, Paperclip is the company" [86]. MIT, created March 2, 2026; 125,290 stars, 20,879 forks and 6,686 open issues on December 30, 2026 [86]. Self-hosted with `npx paperclipai@latest onboard --yes` (Node.js 24.11+, embedded PostgreSQL); Paperclip Cloud is an invitation-only beta with a waitlist and no published price [86][98][103].
- **How it works.** The control plane manages companies, agents, issues, budgets and heartbeats; agents run externally through adapters (Claude Code, Codex, Antigravity, Gemini CLI, Kimi, OpenCode, Cursor, Pi, Hermes, OpenClaw Gateway, process, HTTP) and phone home on heartbeats [87][88][89][96]. A company has a goal, AI employees in a strict reporting tree, budgets and a task hierarchy where every task traces to the goal [88][95]. Agents wake on assignment, comment, schedule, manual invoke or approval resolution; the heartbeat protocol is: identity, approvals, assignments, pick work, atomic checkout (409 if another agent owns it), context, work, status update [90][91]. A task can carry an execution policy with review and approval stages; the runtime picks the first eligible reviewer, excluding the original executor, and "changes requested" sends the task back [92]. Budgets warn at 80% and pause at 100% by default, but count only dollar-billed spend: subscription-billed runs record $0, so budgets do not stop them [94]. Skills are markdown playbooks with a catalog, role recommendations, version history and file-derived trust levels [97]. Approvals cover hires and CEO strategy; admins can pause, terminate or reassign [93].
- **What it is not.** Not a chatbot, agent framework, workflow builder, prompt manager, single-agent tool or code-review-only tool [86]. It does not run agents; it coordinates them [87].
- **Reception and limits.** Ry Walker's June 11, 2026 analysis found 69,955 stars, 4,953 open issues and 105 contributors, with one pseudonymous lead developer authoring most merged pull requests: "Bus factor is the project's biggest structural risk" [108]. The Terminal reported 89,941 stars, 2,496 open issues and 202 contributors on September 28, 2026, with Paperclip Labs, Inc. now named; its article carries an AI byline [109]. An April 5, 2026 review reported 47.7k stars, one contributor with 1,152 commits, 1,765 open issues, manual crash recovery, no per-agent access control, no local LLM and compounding errors without human checkpoints [110]. Squad's September 2026 comparison (its publisher makes Squad) lists six costs: self-hosting and patching, a paid runtime per seat, token-burning heartbeats, budgets blind to subscription-billed agents, no chat layer and no shared company knowledge layer, and an empty org chart; it cites issues #3401, #339, #49 and #1858 [103]. On December 30, 2026, #3401 (heartbeat token burn, April 11), #339 (subscription cost estimation, March 8) and #1858 (company knowledge layer, March 26) are open; #49 (chat with agents) is closed [86]. On security, CVE-2026-41679 (CVSS 10.0, unauthenticated remote code execution via company import in authenticated mode) was reported by Oasis Security and covered by The Hacker News, CSO Online and SecurityWeek; the GitHub advisory says patched in 2026.410.0 while the news coverage and Squad's page say 2026.416.0 [103][112][113][114][115][116]. Treat the patched version as conflicting.
- **The irony worth using.** The leading app for managing AI-agent teams is itself a bus-factor-1 story: a large share of merged work came from one pseudonymous maintainer, and open issues reached 4,953 against 105 contributors in June 2026 [108][109]. That is the problem Bus Factor Radar addresses, stated in the tooling's own news coverage.

### The landscape: five layers of similar products

**Table A — Agent-team control planes and boards (self-hosted or hosted).**

| Product | What it does | Overlap with Bus Factor Radar / ranked concepts | What to learn or reuse | Source |
|---|---|---|---|---|
| **Paperclip** | MIT control plane for a company of AI agents: org chart, heartbeats, atomic task checkout, goal ancestry, review/approval stages, budgets, routines, skills, approvals, multi-company. 125,290 stars; 13 adapter types in docs. | **Bus Factor Radar: Medium.** Shared primitives (roles, single owner, reviewer excluding executor, skills, audit) but the employees are AI agents; no human shadow check, bus-factor score, heatmap or cross-training plan. **Baton: Medium** (delegation, skills, handover-adjacent). **ShiftGuard: Weak** (roles/reporting, no shift scheduling). **Sibling Rota/SteadyHome: Weak** (claim/checkout analog). Others: none. | Reviewer exclusion, atomic single-owner checkout, review→changes-requested→completed state machine, role/capability profile, skills versioning and trust levels, audit trail, "what it is not" positioning. Avoid heartbeat token burn and dollar-only budgets. | [86][87][88][89][90][91][92][93][94][95][96][97] |
| **Multica** | Project board for people and coding agents: assign an issue to an agent like a colleague, shared skills, cron/webhook autopilots, chat integrations, desktop and web, self-host or cloud. 62,299 stars; Multica License (Apache 2.0 plus conditions); 29 CLIs per its docs (31 per its site). | **Bus Factor Radar: Weak–Medium.** Same board/assignment/review shape; squads have a leader and members, no org chart, no hard budgets, no bus factor. **Baton: Weak–Medium** (work lands in review). | "Work lands in review" with a human Approve step; shared skills library; cost per issue; desktop app. | [98][100][103][104][117] |
| **ByteDesk Workforce** | Open-core control plane: org chart for agents, tasks and ticketing, heartbeat runs, budgets, approvals, audit logs, 9 adapters, multi-company white-label. Free Community; Team $99/month per company; Enterprise $499/month per instance. | **Bus Factor Radar: Medium** on primitives; different user (agent fleets). **Baton: Weak–Medium.** | Open-core tiering; "every edge is labeled with its real state; nothing implies an integration that does not exist yet" is a good honesty pattern for a README. | [104][118] |
| **ThinkingMach (Mach 1)** | Open-source, self-hosted app that mirrors Paperclip's pitch almost word for word: org chart, goal alignment, heartbeats, budgets, ticket system, governance, model-agnostic. | **Bus Factor Radar: Medium** on primitives; no bus factor. Confirms the "org chart + tasks + budgets" feature set is a commodity. | The category is already cloned; differentiation cannot be the org chart. | [119] |
| **Demarly** | One orchestration desk for an agent workforce: agent map (who reports to whom, work moving between agents), shared knowledge base with source tracing, connectors with per-agent access, approvals before writes. Hosted from $24.99/month; open-source self-host. | **Bus Factor Radar: Medium** on primitives; knowledge provenance is the closest analog to linking a check to an SOP. | Trace an answer to its source (`SRC-04-P02` in its sample); approve before writes; one shared brief per team. | [120] |
| **AgentArea** | Control layer for agent teams: roles with instructions/tools/skills, per-run and per-month budgets (warn 80%, block 100%), permissions checked before tool calls, approval rules, audit trails, durable execution. Apache-2.0; Docker Compose or Helm; ready-made bundles. | **Bus Factor Radar: Medium** on primitives; no human bus factor. | Role = instruction + model + tools + skills; permissions before every tool call; a caution that a failed budget check lets the call through (do not claim enforcement you cannot guarantee). | [121] |
| **AionUi** | Open-source 24/7 cowork desktop app for OpenClaw, Hermes, Claude Code, Codex, OpenCode and 20+ CLI agents; Team Mode has a Leader agent break instructions into subtasks and delegate to Teammates sharing an async mailbox and task board. 35,080 stars; Apache-2.0. | **Bus Factor Radar: Weak–Medium** (delegation/leader pattern; no human risk score). | Leader/teammate delegation and shared task board; a team lead could assign shadow checks, but keep the app simpler. | [105][122] |
| **Squad** | Hosted coordination layer for AI teammates on a provisioned cloud computer; lead agent interviews the user and proposes a named squad; shared context files, approvals, per-run token usage, 13 providers, no token markup; $99/month plus your AI subscription. | **Bus Factor Radar: Weak** (org design, shared context; no human bus factor). | Onboarding interview solves the "empty org chart" problem; shared context file every agent reads; approval before outbound work. | [103][123] |
| **Munder Difflin** | Free open-source desktop app for a team of AI agents across knowledge work; a "GOD" orchestrator routes tasks; Slack/webhooks; MCP, skills, plugins; paid Cloud Office. | **Bus Factor Radar: Weak** (routing/handoff; no human bus factor). | Orchestrator routing and handoff; "simulations" are a demo device, not evidence. | [105][137] |
| **LobeHub** | Super-agents that join team chat: read channel history and docs, take on work, build expertise over time. Self-host or cloud; LobeHub Community License; 87,010 stars. | **Bus Factor Radar: Weak** (agent expertise profile; no human bus factor). | "Gets more expert" is the agent-side analog of verified capability; a member profile that accumulates verified tasks is a useful UI idea. | [105][136] |
| **OpenHands** | Open-source platform for software-engineering agents: Agent Canvas runs OpenHands, Claude Code, Codex, Gemini CLI, Pi and OpenCode in Docker/VMs/company infrastructure; Teams $500/month for 10 users adds multi-user identity, roles, budgets and SSO. 96,674 stars; MIT. | **Bus Factor Radar: Weak** (coding agents; team features in paid tier). | Sandboxed runs; multi-user roles/budgets/SSO are paid here, free in Paperclip — a reminder that team features are a differentiator. | [98][102][131] |
| **AgentTeams (Alibaba AgentScope)** | Manager agent directs workers (OpenClaw, QwenPaw, Hermes) in a Matrix chat room where humans watch and intervene; audited interventions. 6,449 stars; Apache-2.0. | **Bus Factor Radar: Weak** (one layer of hierarchy; no budgets/bus factor). | Transparency through a shared room; human-in-the-loop interventions. | [104][139] |
| **Gas Town / Gas City (Steve Yegge)** | Multi-agent workspace manager with fixed roles (Mayor, Polecats, Witness, Refinery, Deacon) for 20–30 parallel coding agents; git-native with a merge queue. 19,222 stars; MIT. | **Bus Factor Radar: Weak** (fixed roles; code-only; no budgets/business roles). | The Refinery serializes merges so parallel agents do not collide; the analog is a single-owner claim lock. | [104][106][138] |
| **OpenAI Symphony** | Turns issue-tracker tickets into isolated autonomous Codex runs; Apache-2.0; 28,746 stars; described as a spec OpenAI deliberately would not productize. | **Bus Factor Radar: Weak** (Codex-only; no org chart, budgets or approvals). | Narrow scope can be a strength: tickets in, reviewed PRs out. | [104][140] |
| **Optio** | Open-source, self-hosted ticket-to-merged-PR orchestration; provisions an isolated environment per run, runs Claude Code/Codex/Copilot/Gemini/OpenCode, polls PR status every 30 seconds and feeds CI failures and review changes back to the agent. | **Bus Factor Radar: Weak** (coding PR loop; no human bus factor). | Feedback loop feeds failures back to the agent; the analog is a failed shadow check returning a short SOP and a retry. | [106] |

**Table B — Hosted company-of-agents and enterprise agent governance.**

| Product | What it does | Overlap with Bus Factor Radar / ranked concepts | What to learn or reuse | Source |
|---|---|---|---|---|
| **Cofounder** | Closed SaaS that builds and runs a company of agents in departments (engineering, sales, marketing, support, ops, finance, legal) under a coordinator, with shared context, approvals, routines and managed integrations; Pro $120/month. No bring-your-own model keys, no self-host, no per-agent budgets per BlackOak. | **Bus Factor Radar: Weak** (company metaphor and approvals; no human bus factor). | Department/role metaphor and approval gates for consequential actions. | [104][124] |
| **OpenAI Frontier** | Enterprise platform to build, deploy and manage AI agents "like employees": shared business context, onboarding, learning with feedback, permissions, evals, execution environment; launched February 5, 2026; limited customers, pricing undisclosed; enterprise sales. | **Bus Factor Radar: Weak** (AI coworkers; no human bus factor). | The four pillars echo Paperclip: shared context, onboarding, feedback, permissions. Big labs are entering agent management, not human team risk. | [104][125][151][152][154] |
| **Microsoft Agent 365** | Central control plane to discover, observe, govern and secure agents across Microsoft and third-party sources; GA May 1, 2026; licensed per user ($15/user/month per BlackOak); governance, not work orchestration (no org chart or per-agent budgets per BlackOak). | **Bus Factor Radar: Weak** (governance of agents; no human bus factor). | Governance and observability are a separate layer; a simple audit trail is enough for Bus Factor Radar. | [104][126][153] |
| **Claude Managed Agents (Anthropic)** | Hosted service for long-horizon agents: sandboxing, long sessions, scoped permissions, tool execution and tracing; public beta April 8, 2026; token price plus $0.08 per session-hour per BlackOak; infrastructure for one agent, no organizational layer. | **Bus Factor Radar: None–Weak.** | Scoping per session/agent; not team management. | [104][127] |
| **Salesforce Agentforce, AWS Bedrock AgentCore, Google Gemini Enterprise, IBM watsonx Orchestrate** | Vendor platforms that build, deploy and govern agents tied to the vendor's cloud; building blocks with governance, no open organizational model per BlackOak. | **Bus Factor Radar: None–Weak** (vendor agent platforms). | Portability matters; the hackathon's Amplify/Bedrock stack is a vendor platform, not a bus-factor competitor. | [104] |
| **Relevance AI, Lindy, Sema4.ai** | No-code "AI workforce" SaaS: visual builder and integrations (Relevance), plain-language AI employees (Lindy), document-heavy back-office (Sema4.ai). | **Bus Factor Radar: Weak** (AI employees for sales/ops; no human bus factor). | Plain-language onboarding and vertical focus; none targets a team's single points of failure. | [104] |

**Table C — Coding-agent managers, frameworks, runtimes and personal agents.**

| Group | Products | What it does | Overlap with Bus Factor Radar / ranked concepts | What to learn or reuse | Source |
|---|---|---|---|---|---|
| **Coding-agent desktop managers** | Orca (Stably AI), Paradev (formerly Superset), Orchestrator.inc, Omnigent (Databricks/Neon), Herdr, T3 Code | Run many coding agents in parallel for one developer: worktree per task, diff review, terminals, mobile, remote machines; Omnigent is a meta-harness over Claude Code, Codex, Pi and custom agents with policies, spend caps and shared live sessions; Herdr lets an agent hand a review to another agent; Orchestrator runs local or cloud and opens PRs. | **Bus Factor Radar: None–Weak** (single-developer coding workflows; no human team risk). **Baton: Weak** (worktree/task handoff). | Worktree per task, diff review, agent-to-agent handoff with a report back, shared live sessions for review. | [98][102][105][132][133][134][135] |
| **Frameworks and SDKs** | CrewAI, LangGraph, OpenAI Agents SDK, Microsoft Agent Framework, Google ADK, AgentScope, Claude Agent SDK, n8n | Build agents and workflows in code or visual editors: CrewAI role-based crews (62,390 stars, MIT; AMP platform paid), LangGraph state machines with checkpointing (46,983 stars, MIT), vendor SDKs, n8n workflow automation (215,975 stars, fair-code). | **Bus Factor Radar: None–Weak** (a toolkit, not a control plane; you build org chart, budgets and approvals yourself per BlackOak). | Role/goal/task abstraction; checkpointing; do not build a framework — Bus Factor Radar is one app, not a platform. | [98][102][104][130][141] |
| **Runtimes and employees** | OpenClaw, Hermes Agent, Claude Code (including experimental agent teams and Agent View), Codex, Cursor, Gemini CLI, OpenCode, Pi | The agents that do the work: OpenClaw is a personal assistant in chat apps (397,051 stars, MIT); Hermes is a self-improving agent with persistent memory and model routing (277,516 stars); Claude Code agent teams are an experimental single-session mode (one session = one team, local state, no cross-repo fleet management); Codex is a coding agent. | **Bus Factor Radar: None** (runtimes; not team management). **Baton: None–Weak.** | Claude Code agent teams show the boundary: a team scoped to one session and one person is not a persistent multi-user team. Bus Factor Radar's team persists via join code and RLS. | [86][96][106][107][128][129] |
| **Personal agents** | Meta Muse, Claude Duet, OpenAI dots, Grok Bot | One person's agent on its own cloud computer with memory and app access; works after the app closes, asks before irreversible actions; Grok Bot can be given a small crew of named bots. | **Bus Factor Radar: None–Weak** (single-person agents; a control plane may connect to them, as Demarly does). | The "asks before irreversible actions" pattern; not a team bus-factor product. | [120][147][148][149][150] |

**Table D — Adjacent human key-person risk and continuity products (not agent-team managers).**

| Product / source | What it does | Overlap with Bus Factor Radar / ranked concepts | What to learn or reuse | Source |
|---|---|---|---|---|
| **FigmentIQ** | Early-access AI continuity product: Shadow AI Discovery, AI Agent Registry, Continuity Runbooks; blog post argues key-person risk now covers AI workflow builders and gives a five-question test scored 0–5 (three or more = fix first) plus "test the handoff: have someone who didn't build it run it from the runbook." | **Bus Factor Radar: Strong on the problem, Weak–Medium on product.** Same key-person risk and handover test, but aimed at AI workflows in a department, sold as an assessment/runbooks; no peer-verified score per human task found. **Baton: Medium** (handover/runbook). | The five questions (whose login; who besides the builder can edit; where instructions live; what breaks for a week; when someone else last ran it) are a ready-made seeded self-assessment. "Test without the builder" is the shadow check in one sentence. | [142] |
| **Connectory** | Institutional memory for agentic infrastructure; "free to start"; blog post redefines bus factor as "who can judge a change to it" and lists four layers of context lost when a senior engineer leaves: decisions/rejected alternatives, constraints/incident guardrails, ownership/escalation, objectives/architectural intent. | **Bus Factor Radar: Strong on the problem, Weak on product** (memory/context product for engineering teams, not a peer-verified risk score). **Baton: Medium.** | Shadow-check questions should test judgment and constraints ("why is it done this way?", "what would you not change?"), not just recall. Four context layers map to question categories. | [143] |
| **Accelate** | Services firm blog: documenting an AI agent so it does not depend on one person's memory; decision log (why, rejected alternatives), integration map with failure behavior, eval history, incident log; write the decision log at pull-request time. | **Bus Factor Radar: Medium** (same bus-factor documentation problem; content, not a product). | Each verified task can capture a decision and its reason, not only a pass/fail; the cross-training plan should include the "why." | [144] |
| **Zylos Research** | Research note on agent succession and duty handover: replacing long-lived stateful agents; bus factor is the closest named analog to one agent holding fifty in-flight duties; says no purpose-built tool automating agent-duty inventory was found; recommends cross-training, documentation, succession grooming, peer-verified inventory before a validated direct cutover. | **Bus Factor Radar: Strong on the problem, Weak on product** (research, not a product). **Baton: Medium.** | Duty inventory + peer verification before handover; export a "who can take over which duty" list; do not assume self-reported duty lists are ground truth. | [145] |
| **Balázs Csorba** | Analysis of coding agents vs a team: one senior is a bus factor of one, and agents deepen dependency because know-how sits in prompts, skills and configuration; keep configuration, specs and review rules in the repository; name a second person who can review and ship. | **Bus Factor Radar: Medium** (argument for the problem; content, not a product). | "Name a second person who can review and ship" is the shadow-check rule; include AI prompts/configuration as critical duties. | [146] |
| **Vact** (existing source [70]) | Knowledge-sharing practices that eliminate single points of failure. | **Bus Factor Radar: Strong** prior art for human team knowledge sharing; no peer-verified score found. | Already the closest human-team prior art; the agent-management review does not displace it. | [70] |

### Overlap with the ranked concepts

Ratings: **Strong** = same problem and similar product; **Medium** = shared primitives or problem, different user; **Weak** = one borrowed pattern; **None** = no material overlap.

| Product group | Bus Factor Radar | Baton | ShiftGuard | Sibling Rota | SteadyHome | TalkBridge | Curio | Tree Tender | Waitlist Autopilot | Pantry Relay |
|---|---|---|---|---|---|---|---|---|---|---|
| Paperclip | Medium | Medium | Weak | Weak | Weak | None | None | None | None | None |
| Other control planes and boards (Multica, ByteDesk, ThinkingMach, Demarly, AgentArea, AionUi, Squad, Munder, LobeHub) | Weak–Medium | Weak–Medium | Weak | Weak | Weak | None | None | None | None | None |
| Coding-agent managers and coding-agent control planes (OpenHands, AgentTeams, Gas Town, Symphony, Optio, Orca, Paradev, Orchestrator, Omnigent, Herdr) | Weak | Weak | None | None | None | None | None | None | None | None |
| Hosted company-of-agents and enterprise governance (Cofounder, Frontier, Agent 365, Managed Agents, Agentforce, AgentCore, Gemini Enterprise, watsonx, Relevance, Lindy, Sema4) | Weak | Weak | Weak | Weak | Weak | None | None | None | None | None |
| Frameworks and SDKs (CrewAI, LangGraph, OpenAI Agents SDK, Microsoft Agent Framework, Google ADK, AgentScope, Claude Agent SDK) | None–Weak | None–Weak | None | None | None | None | None | None | None | None |
| Runtimes and personal agents (OpenClaw, Hermes, Claude Code teams, Codex, Cursor, Gemini CLI, OpenCode, Pi, Muse, Duet, dots, Grok Bot) | None | None–Weak | None | None | None | None | None | None | None | None |
| Adjacent key-person risk and continuity (FigmentIQ, Connectory, Accelate, Zylos, Balázs Csorba) | **Strong (problem) / Weak–Medium (product)** | Medium | Weak | Weak | Weak | None | None | None | None | None |

**The closest overlap, stated plainly.** Bus Factor Radar and Paperclip share the scaffolding: roles and reporting, one owner per task, a second person reviewing before completion, a library of skills, and an audit trail. They differ on the object and the output. Paperclip's employees are AI agents and its reviews check agent work; Bus Factor Radar's team is people and its shadow check tests whether a second person can actually do a critical duty. Paperclip has no bus-factor number, risk heatmap, cross-training plan or peer-verified "only I can do this" claim. The adjacent continuity products share the *problem* (key-person risk, bus factor, handover) but are early or content-led and none reviewed computes a live score from peer attempts. On the other side, Baton overlaps with Paperclip's delegation/skills and with Zylos's agent succession; ShiftGuard, Sibling Rota and SteadyHome share at most a claim/checkout pattern; the remaining concepts have no material overlap.

### Does it change the ranking or the recommendation?

**No.** Every rank and score in the December 29 table stays as it was.

- **Bus Factor Radar stays #1** in `#workplace-efficiency` (originality 4, craft 4, impact 5, story 5, feasibility 4). The review found no direct competitor and no prior art for peer-verified shadow checks plus a deterministic bus-factor score. It sharpens two things: (a) the "org chart + roles + tasks" shape is crowded in the agent world, so lead with the score and verification, not the org chart; (b) the AI-workflow key-person angle is timely and gives a second story ("the person who built the automation is the bus factor").
- **Curio #2, SteadyHome #3, TalkBridge #4, Sibling Rota #5, ShiftGuard #6, Baton #7, Tree Tender #8, Waitlist Autopilot #9, Pantry Relay #10: unchanged.** No concept's overlap is strong enough to move a rank. Baton's overlap with handover, delegation and succession reinforces its low originality (already 2/5) but does not change its order relative to Tree Tender.
- **A pivot into agent orchestration or "agent bus factor" is not recommended as the main product.** The space has 100k-star incumbents (Paperclip 125,290; OpenClaw 397,051; Hermes 277,516), big-lab platforms (OpenAI Frontier, Microsoft Agent 365, Claude Managed Agents), vendor platforms and dozens of clones [86][104][125][126][127][128][129]. The hackathon rubric rewards a named overlooked user and a concrete workflow; another agent orchestrator would compete on the incumbents' terms. The human-operator wedge is still the whitespace.
- **Recommendation stays:** `#workplace-efficiency` with Bus Factor Radar, one polished entry, one tag. Agent-management tools are developer/enterprise tools and confirm the dev-tool crowding the December 29 research already flagged [43][45]; they do not fill the non-software operator whitespace.
- **What would change this verdict:** a reviewed product that scores a human team's bus factor from peer-verified checks (none found), or evidence that judges reward agent-orchestration entries (not established; the public sample is not a census and the Projects tab is client-rendered [43][44]).

### What the captain could learn or reuse

1. **Exclude the original executor from review.** Paperclip's execution policy picks the first eligible reviewer and excludes the original executor [92]. Make it a hard rule in SQL and RLS: the claimant cannot submit or pass their own shadow check; a different team member must attempt it. This is the strongest single reuse.
2. **Single assignee and atomic checkout.** One owner per task and a 409 on a second claim prevent double work [88][91]. For Bus Factor Radar, each critical task has one claimant; a shadow attempt is claimed by a peer; allow one live attempt per peer per task.
3. **Review → changes requested → completed.** A review stage can return work with "changes requested" and a named reviewer [92]. Map the shadow check to the same states: pending → changes_requested (with a short SOP or hint) → completed; the task stays red until completed.
4. **Role and capability profile, not a job title.** Paperclip agents have a role, reporting line and a capabilities paragraph so others can find who can help [88][95]. Bus Factor Radar can store a short "who can do what" profile per member, while keeping the unit of risk a critical duty.
5. **Skills library with versions and trust levels.** Paperclip's Skills Store versions skills, recommends them by role and derives trust level from files, not self-declaration [97]. The cross-training plan can link each verified task to an SOP version and show which peers verified which version.
6. **Audit trail and provenance.** Paperclip records activity, costs and work products so an operator can audit who did what and why [86]; Demarly traces a knowledge answer to its source [120]. Bus Factor Radar's export should show who verified each task, when, against which SOP version, and the score before and after.
7. **Seed the empty state.** Paperclip's org chart starts empty, and hosted competitors differentiate by interviewing the user to design the team [103][123]. Bus Factor Radar's demo should start with a seeded team and a short "what breaks if you're out?" prompt; FigmentIQ's five-question test is a ready-made seed [142].
8. **Positioning: say what it is not.** Paperclip's README has a "What Paperclip is not" table and a one-sentence frame ("If OpenClaw is an employee, Paperclip is the company") [86]. Bus Factor Radar's README and article should say plainly: not a skills matrix, not an org chart, not an agent orchestrator; a verified risk score. Suggested line: "A skills matrix is a map; Bus Factor Radar is the proof."
9. **Demo craft.** Paperclip's one-command quickstart, docs, comparison pages and explicit limits make it legible [86][98][99]. The submission pack can copy the clarity: a runnable README, a "what it does not do yet" section and a three-step walkthrough (already in the plan).
10. **Pitfalls to avoid.** (a) Heartbeats that wake a model on every tick burn tokens [103][86 #3401]; stay polling and call Bedrock only on demand. (b) Budgets that count only dollars miss subscription usage [94][103 #339]; do not claim enforcement you cannot measure — compute the bus factor in SQL from verified rows, never by the model. (c) A control plane that can run commands is a high-value target [112][113][114]; keep RLS, no `anon`, no `USING (true)`, test non-member access, never put secrets in prompts. (d) Fast growth brings governance bugs; test the two-user RLS path and the non-member path adversarially.
11. **Timely angle: AI workflows as critical duties.** FigmentIQ's five questions (whose login; who besides the builder can edit; where instructions live; what breaks for a week; when someone else last ran it; score 3+ = key-person risk) and "test the handoff with someone who didn't build it" extend Bus Factor Radar naturally [142]. Connectory's "who can judge a change" and four context layers can shape shadow-check questions (decision, constraint, owner, intent) [143]. Keep the named non-software operator as the main story; add "AI workflow/prompt ownership" as an optional task category, not a pivot. Do not claim a new market: the reviewed continuity products are early or content-led, and no peer-verified score product was found [142][143][144][145].

### What is not established

- **No direct competitor found, not proof none exists.** This is desk research across vendor pages, docs, GitHub and third-party comparisons; no product's full feature set was audited hands-on. "No bus-factor score or peer-verified shadow check" means not found in the reviewed sources.
- **Star counts are attention, not usage.** 125,290 stars for Paperclip and counts for others are GitHub API snapshots on December 30, 2026; Ry Walker warns stars overstate verified production usage [108], and Plenarly says stars show attention, not quality [102].
- **Vendor and competitor bias.** Paperclip, Squad, Munder Difflin, Plenarly and BlackOak publish comparisons and have stakes; facts were cross-checked where possible but not benchmarked. Several pages are marketing.
- **Paperclip security version conflict.** The GitHub advisory says patched in 2026.410.0; The Hacker News, CSO and Squad say 2026.416.0 [103][112][113][115]. Exploitation status and full impact were not independently verified; Squad's page says no exploitation in the wild was reported [103].
- **Paperclip bus-factor numbers are historical snapshots.** Ry Walker's June 11, 2026 snapshot (4,953 issues, 105 contributors, one lead) and The Terminal's September 28, 2026 snapshot (2,496 issues, 202 contributors) were not re-measured; The Terminal's article carries an AI byline. Current open issues (6,686) and forks (20,879) are GitHub API snapshots that include pull requests and move daily [86][108][109].
- **Issue statuses change.** #49 is closed on December 30, 2026 although Squad's page lists it as open [86][103]; #3401, #339 and #1858 are open; #14298 and #14294 are closed; #14313 is open.
- **Pricing and availability vary.** Paperclip Cloud has no published price (invitation-only beta/waitlist) [86][98]; Squad's $99/month, Cofounder's $120/month, OpenHands Teams $500/month, Agent 365 $15/user/month, Managed Agents $0.08/session-hour and ByteDesk's $99–$499/month are as listed by their pages or third-party comparisons on the cited dates [102][103][104][118][123][124][126][127].
- **Some pages were blocked or empty via fetch.** Microsoft's Agent 365 product page and OpenAI's Frontier page returned empty or blocked HTML; facts come from search excerpts, Microsoft Learn, OpenAI's indexed text and third-party coverage [125][126][151][152]. Orca's official site was not fetched; facts come from Paperclip's and Plenarly's comparisons [98][102]. No hands-on testing of any product.
- **Whether any of these products is an Amplify Your Ideas entrant is unknown.** GitHub searches for "Amplify Your Ideas" combined with paperclip, multica, "bus factor" or "agent orchestration" returned 0 repositories on December 30, 2026; the Projects tab is client-rendered and not searchable, and the field is sampled, not censused [43][44].
- **The AI-workflow extension is a judgment.** No evidence measures whether judges would reward adding AI workflow/prompt ownership to Bus Factor Radar; it is a hypothesis from the continuity coverage [142][143][144][145]. The five-question test and "test without the builder" are FigmentIQ's content, not an established standard.
- **Counts of products and adapters vary by source and date.** Paperclip's docs list 13 adapter types; its blog says 13 built-in plus Process and HTTP; Squad says 21 adapters; Multica is described as supporting 29, 31 or 26 CLIs by different pages [98][100][103][104][117]. Treat counts as approximate.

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

**Agent-management, agent-orchestration and AI-workflow continuity (added December 30, 2026)**

All sources 86–154 accessed December 30, 2026 (Pacific Time) unless a publication date is given.

86. paperclipai/paperclip — https://github.com/paperclipai/paperclip — GitHub (Paperclip Labs, Inc.), MIT, created 2026-03-02; README and repository metadata read 2026-12-30.
87. What is Paperclip? — https://docs.paperclip.ing/start/what-is-paperclip — Paperclip docs.
88. Core Concepts — https://docs.paperclip.ing/start/core-concepts — Paperclip docs.
89. Architecture — https://docs.paperclip.ing/start/architecture — Paperclip docs.
90. Heartbeat Protocol — https://docs.paperclip.ing/guides/agent-developer/heartbeat-protocol — Paperclip docs.
91. Task Workflow — https://docs.paperclip.ing/guides/agent-developer/task-workflow — Paperclip docs.
92. Execution Policy: Review & Approval Workflows — https://docs.paperclip.ing/guides/execution-policy — Paperclip docs.
93. Approvals — https://docs.paperclip.ing/guides/board-operator/approvals — Paperclip docs.
94. Costs and Budgets — https://docs.paperclip.ing/guides/board-operator/costs-and-budgets — Paperclip docs.
95. Org Structure — https://docs.paperclip.ing/guides/board-operator/org-structure — Paperclip docs.
96. Adapters Overview — https://docs.paperclip.ing/reference/adapters/overview — Paperclip docs.
97. The Skills Store — https://docs.paperclip.ing/guides/agent-developer/skills-store — Paperclip docs.
98. Paperclip AI alternatives in 2026: 7 tools compared — https://paperclip.ing/blog/paperclip-alternatives/ — Paperclip, 2026-11-11.
99. Paperclip, compared (comparisons index) — https://paperclip.ing/vs/ — Paperclip.
100. Paperclip vs Multica: two task boards for agent teams — https://paperclip.ing/vs/multica/ — Paperclip, facts checked 2026-11-10.
101. Paperclip vs Claude Code: agent teams or a task queue — https://paperclip.ing/vs/claude-code/ — Paperclip, facts checked 2026-11-10.
102. Paperclip alternatives in 2026: how 7 tools compare — https://www.plenarly.com/guides/paperclip-alternatives/ — Plenarly, 2026-11-27.
103. Paperclip AI Alternatives: 7 Agent Orchestrators Compared — https://squad.so/resources/paperclip-alternatives — Squad, Bhanu Teja Pachipulusu, 2026-09-08, updated 2026-10-30.
104. The agent-platform landscape: Paperclip, Multica, Cofounder, Agent 365 and the rest — https://blackoak.agency/agentic/speelveld?lang=en — BlackOak Agency, updated 2026-09-11.
105. Paperclip Alternatives: 6 Tools for Running a Team of AI Agents (Nov 2026) — https://munderdiffl.in/blog/paperclip-alternatives/ — Munder Difflin, Chaitanya Giri, 2026-11-09.
106. Fleet of agents: a survey of orchestration tools (WIP) — https://wayintoai.com/posts/2026-08-10-fleet-of-agents-survey — Way Into AI, 2026-08-10, updated 2026-10-31.
107. Claude Code agent teams: what they do, and when to add Paperclip — https://www.dreamhost.com/guides/paperclip/several-claude-code-agents/ — DreamHost, updated 2026-10-22.
108. Paperclip: Open-Source Orchestration for Zero-Human Companies — https://rywalker.com/research/paperclip — Ry Walker Research, 2026-04-14, updated 2026-06-11.
109. Paperclip's 90,000 GitHub Stars Rest on One Developer — https://theterminal.space/software/paperclip-bus-factor-risk — The Terminal, Rosa Vasquez (AI byline), 2026-09-28.
110. Paperclip (tooling note) — https://www.esegal.me/tooling/Paperclip — Etienne Segal, snapshot 2026-04-05.
111. Paperclip: multi-agent coordination as a management problem — https://rainvent.ai/paperclip-reframes-multi-agent-coordination-as-a-management-problem/ — rAI.nvent, Falk Brauer, 2026-04-19.
112. Paperclip AI Flaws Let Attackers Run Host Commands via Malicious Agent Imports — https://thehackernews.com/2026/08/paperclip-ai-flaws-let-attackers-run.html — The Hacker News, Swati Khandelwal, 2026-08-05.
113. paperclip Vulnerable to Unauthenticated Remote Code Execution via Import Authorization Bypass (CVE-2026-41679) — https://github.com/advisories/GHSA-68qg-g8mg-6pr7 — GitHub Advisory Database, published 2026-04-10, updated 2026-04-27.
114. Paperclip agent vulnerabilities technical report — https://pages.oasis.security/rs/106-PZV-596/images/paperclip-agent-vulnerabilities-technical-report.pdf — Oasis Security.
115. Critical Paperclip bugs expose AI agent trust failures — https://www.csoonline.com/article/4205630/critical-paperclip-bugs-expose-ai-agent-trust-failures.html — CSO Online, 2026-08.
116. Critical Paperclip Flaw Allowed Admin Access, Code Execution — https://www.securityweek.com/critical-paperclip-flaw-allowed-admin-access-code-execution/ — SecurityWeek, 2026-08.
117. Multica — https://multica.ai/ ; multica-ai/multica — https://github.com/multica-ai/multica — GitHub (Multica), created 2026-01-13.
118. ByteDesk Workforce — https://www.bytedesk.ai/products/workforce — ByteDesk.
119. ThinkingMach — https://thinkingmach.com/ — ThinkingMach.
120. Demarly — https://www.demarly.ai/ — Demarly.
121. AgentArea — https://agentarea.ai/ — AgentArea.
122. AionUi — https://github.com/iOfficeAI/AionUi — GitHub (iOfficeAI), Apache-2.0, created 2025-08-07.
123. Squad — https://squad.so/ — Squad.
124. Cofounder — https://www.cofounder.co/ — Cofounder.
125. Introducing OpenAI Frontier — https://openai.com/index/introducing-openai-frontier/ — OpenAI, 2026-02-05.
126. Microsoft Agent 365 — https://www.microsoft.com/en-us/microsoft-agent-365 ; overview — https://learn.microsoft.com/en-us/microsoft-agent-365/overview ; generally available — https://www.microsoft.com/en-us/security/blog/2026/05/01/microsoft-agent-365-now-generally-available-expands-capabilities-and-integrations/ — Microsoft, 2026-05-01.
127. Scaling Managed Agents: Decoupling the brain from the hands — https://www.anthropic.com/news/managed-agents — Anthropic, 2026-04-08.
128. openclaw/openclaw — https://github.com/openclaw/openclaw — GitHub (OpenClaw), MIT, created 2025-11-24.
129. NousResearch/hermes-agent — https://github.com/NousResearch/hermes-agent — GitHub (Nous Research), created 2025-07-22.
130. CrewAI agent management platform — https://crewai.com/agent-management-platform ; crewAIInc/crewAI — https://github.com/crewAIInc/crewAI — GitHub (CrewAI), MIT, created 2023-10-27.
131. OpenHands — https://openhands.dev/ ; OpenHands/OpenHands — https://github.com/OpenHands/OpenHands — GitHub (OpenHands), MIT, created 2024-03-13.
132. Paradev (formerly Superset) — https://paradev.dev/ — Paradev.
133. Orchestrator — https://orchestrator.inc/ — Orchestrator.
134. Omnigent — https://omnigent.ai/ — Omnigent (Databricks AI team, Neon and contributors), Apache-2.0.
135. Herdr — https://herdr.dev/ — Herdr, Apache-2.0.
136. LobeHub — https://www.lobehub.com/ ; lobehub/lobehub — https://github.com/lobehub/lobehub — GitHub (LobeHub), created 2023-05-21.
137. Munder Difflin — https://munderdiffl.in/ — Munder Difflin.
138. gastownhall/gastown — https://github.com/gastownhall/gastown — GitHub (Gas Town), MIT, created 2025-12-16.
139. agentscope-ai/AgentTeams — https://github.com/agentscope-ai/AgentTeams — GitHub (AgentScope), Apache-2.0, created 2026-02-21.
140. openai/symphony — https://github.com/openai/symphony — GitHub (OpenAI), Apache-2.0, created 2026-02-26.
141. langchain-ai/langgraph — https://github.com/langchain-ai/langgraph — GitHub (LangChain), MIT, created 2023-08-09.
142. Key person risk now covers AI workflow builders — https://figmentiq.ai/blog/key-person-risk/ — FigmentIQ, Dustin Puryear, 2026-11-09.
143. When Your Best Engineer Leaves, What Does Your AI Agent Forget? — https://www.connectory.ai/blog/bus-factor-ai-context-loss/ — Connectory, 2026-09-07, updated 2026-10-04.
144. Documenting an AI Agent So It Doesn't Depend on One Person's Memory — https://accelate.ai/blog/ai-agent-knowledge-continuity-bus-factor — Accelate, Pratik Chothani, 2026-07-25.
145. Agent Succession and Duty Handover: Replacing Long-Lived Stateful AI Agents — https://zylos.ai/research/2026-07-06-agent-succession-duty-handover/ — Zylos Research, 2026-07-06.
146. Coding agents vs a team: the evidence — https://balazscsorba.com/blog/ai-assisted-development-economics — Balázs Csorba, 2026-10-01.
147. Personal AI agents compared: Muse, dots, Claude Duet, Grok Bot, Gemini — https://cloudbot.com/compare/ — CloudBot.
148. Personal AI Agents Compared: dots, Duet, Muse, Grok Bot — https://aiadoption.org/personal-ai-agents/ — AI Adoption.
149. Personal agents explained: Muse vs Grok Bot vs Duet vs dots — https://theforloops.com/posts/personal-agents-muse-grok-bot-claude-duet-openai-dots — The Forloops.
150. Claude Duet vs Meta Muse vs OpenAI dots vs Grok Bot: personal AI agents compared — https://nexteverything.io/guides/claude-duet-vs-meta-muse-vs-openai-dots/ — NextEverything.
151. OpenAI Frontier is a single platform to control your AI agents — https://www.theverge.com/ai-artificial-intelligence/874258/openai-frontier-ai-agent-platform-management — The Verge, 2026-02-05.
152. OpenAI launches a way for enterprises to build and manage AI agents — https://techcrunch.com/2026/02/05/openai-launches-a-way-for-enterprises-to-build-and-manage-ai-agents/ — TechCrunch, 2026-02-05.
153. Agent 365 licensing FAQ — https://www.microsoft.com/licensing/faqs/122 — Microsoft Licensing.
154. OpenAI launches platform to manage AI agents — https://www.axios.com/2026/02/05/openai-platform-ai-agents — Axios, 2026-02-05.
