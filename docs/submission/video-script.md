# Bus Factor Radar — demo video script

Total length target: **under 3 minutes** (script below is paced to about 2:40).
Host on **YouTube** (public). The description must **start with `#AWSAmplifyCompetition`** and include a **spoken mention of the Amplify Your Ideas competition** — that spoken line is in shot 1.

Recording notes: record the screen at 1280x800 or wider, in the light theme, using the password-free **Try the demo** path on the deployed preview app with the seeded Riverside Property Management team. If the backend is paused (idle 7 days), run `aws amplifygen3 backend resume` first and wait for it to be `READY`.

## Video description (paste as-is at the start)

```
#AWSAmplifyCompetition
Bus Factor Radar — find the tasks only one person can do, and prove who else can do them.
Live app: https://amplify-your-ideas.amplify.app
Public repo: https://github.com/jerrison/amplify-your-ideas
Built with Next.js and AWS Amplify Gen 3 for the Amplify Your Ideas competition on AWS Builder Center.
```

## Shot list

| # | Time | On screen | Voiceover |
|---|------|-----------|-----------|
| 1 | 0:00–0:15 | Title card: **Bus Factor Radar** over the app's dashboard screenshot, then cut to the sign-in screen. | "If the one person who runs your month-end statements calls in sick tomorrow, what stops? This is Bus Factor Radar, my entry for the Amplify Your Ideas competition." |
| 2 | 0:15–0:35 | Sign-in screen. Click **Try the demo**. Dashboard loads: team *Riverside Property Management* with bus factor 1, coverage 33%, counts "1 single point of failure, 1 thin cover, 1 covered". | "No sign-up needed for the demo — one click opens a seeded twelve-person property-management team. Three critical duties, and the team's bus factor is 1, because every duty so far rests on one person." |
| 3 | 0:35–1:00 | Open the duty **Run month-end owner statements**. Show its notes (the SOP), then the shadow check's three questions written by the claimant. | "Dana claims the duty and writes the three questions only she could answer — the things the wiki never says. An optional Bedrock button can draft them from the notes; here they are hand-written." |
| 4 | 1:00–1:30 | Switch to teammate Maya's view. Open the attempt form, type short answers to the three questions, submit; status shows *waiting for review*. | "Maya wants to prove she can take it over. She answers the three questions and submits. The attempt starts pending — nobody can pass themselves, and the claimant never reviews their own attempt." |
| 5 | 1:30–1:55 | Back as Dana (or the owner): the pending attempt with Maya's answers, click **Passed**. | "Dana reads Maya's answers and marks the attempt passed. That verification is the only thing that moves the score — nothing is typed in by hand." |
| 6 | 1:55–2:20 | Dashboard and radar refresh: that duty's bus factor is now 2 of 3, heatmap cell for Maya turns green, single-points-of-failure list shrinks by one. Then click **Export plan (.md)** and show the downloaded Markdown (no join code in it). | "And there it is: the duty's bus factor moves from 1 to 2, live. The heatmap turns green where Maya passed, and the cross-training plan exports as Markdown — who to ask next, no secrets in the file." |
| 7 | 2:20–2:40 | Closing card: app name, category tag `#workplace-efficiency`, "Built with Next.js and AWS Amplify Gen 3", the three link placeholders. | "Run cost: zero dollars a month on the Amplify Basic plan. Bus Factor Radar — know who can cover the work before the day it breaks. Thanks for watching the Amplify Your Ideas competition entry." |

## Recording checklist

- [x] Backend resumed and app answering (`aws amplifygen3 app get ... --output json` shows `READY`).
- [x] Demo team shown in the recording: Riverside Property Management with owner Avery Owner and member Blake Member; the duty Run month-end owner statements goes from bus factor 1 of 2 to bus factor 2 of 2 as Blake Member's attempt is passed.
- [x] Spoken mention of "the Amplify Your Ideas competition" is audible in shot 1.
- [x] Total under 3:00 after edits — 89.9 seconds.
- [x] Description starts with `#AWSAmplifyCompetition` and carries the live app and public repo links above.
- [x] Video set to public on YouTube before submission — https://youtu.be/tOy57N_hFfc.
