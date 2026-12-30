# Bus Factor Radar — demo video script

Length: **31.0 seconds** (under the 3-minute limit). The recording is the preview app's two-person demo flow; the narration is timed so each line lands on its screen.

Host on **YouTube** (public). The description must **start with `#AWSAmplifyCompetition`** and include a **spoken mention of the Amplify Your Ideas competition** — that spoken line is shot 1.

Recording notes: the capture in `media/demo-capture.mp4` is a 1280x720, 24 fps screen recording of the deployed preview app in the dark theme, signed in as the team owner **Avery Owner** (who starts the team *Riverside Property Management*) and the teammate **Blake Member** (who joins with the team's join code). The narration in `media/voiceover.m4a` was generated with the ElevenLabs CLI (voice Chris) as one clip per line and placed at the times below; `media/demo-video.mp4` is that capture with the narration muxed in. If the backend is paused (idle 7 days), run `aws amplifygen3 backend resume --app amplify-your-ideas --region us-east-2` first and wait for it to be `READY`.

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
| 1 | 0:00–0:04 | Sign-in screen: **Bus Factor Radar**, "Sign in to your radar". | "This is Bus Factor Radar, my entry for the Amplify Your Ideas competition." |
| 2 | 0:04–0:06 | Avery Owner signs in; on **Avery's radar** the Start a team form is filled with *Riverside Property Management*, then the team view opens. | "Avery Owner starts Riverside Property Management." |
| 3 | 0:07–0:09 | Blake Member signs in and fills Join a team with the team code. | "Blake Member joins with the code." |
| 4 | 0:11–0:16 | Back as Avery Owner, the Claim a critical duty form gets **Run month-end owner statements** and its notes; the duty is added at **Bus factor 1 of 2 · Single point of failure** and the shadow check's three questions are typed and saved. | "Avery claims the duty Run month-end owner statements and writes three shadow-check questions." |
| 5 | 0:19–0:21 | Blake Member's view: the duty shows Bus factor 1 of 2; he types answers to the three questions and submits, and the attempt shows **waiting for review**. | "Blake answers them and submits the attempt." |
| 6 | 0:21–0:26 | Avery Owner signs back in, opens the team, and marks Blake's attempt **Passed**: Team bus factor **2**, coverage toward the target **100%**, single points of failure **0**, covered **1**. | "Avery passes the attempt, so bus factor 1 of 2 becomes 2 of 2 and coverage hits 100 percent." |
| 7 | 0:26–0:31 | The risk heatmap shows Blake Member **Passed**; the cross-training plan exports as `cross-training-plan.md` ("Every duty has reached 2 verified people. Nothing to cross-train right now."); the video holds on the sign-in screen while the narration closes. | "The cross-training plan exports as Markdown. Zero dollars a month on the Amplify Basic plan." |

## Recording checklist

- [x] Backend answering before the recording (`aws amplifygen3 app get ... --output json` shows `READY`).
- [x] Demo team shown in the recording: Riverside Property Management with owner Avery Owner and member Blake Member; the one duty Run month-end owner statements goes from bus factor 1 of 2 to bus factor 2 of 2 as Blake Member's attempt is passed, and coverage goes from 0% to 100%.
- [x] Spoken mention of "the Amplify Your Ideas competition" is audible in shot 1.
- [x] Total under 3:00 — 31.0 seconds.
- [x] Description starts with `#AWSAmplifyCompetition` and carries the live app and public repo links above.
- [x] Video set to public on YouTube before submission — https://youtu.be/iKF5J20KW4A.
