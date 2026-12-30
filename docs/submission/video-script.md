# Bus Factor Radar — demo video script

Length: **2 minutes 25 seconds** (under the 3-minute limit). The video walks the live app as the demo account. It is made to be easy to follow: one idea per shot, a pause between shots, a numbered caption for each of the five steps, and each caption held while its line is spoken.

Public on YouTube: https://youtu.be/K90kJA3J6NU. The description must **start with `#AWSAmplifyCompetition`**, and the voiceover must **mention the Amplify Your Ideas competition** aloud (shot 1).

## Video description (paste as-is)

```
#AWSAmplifyCompetition
Bus Factor Radar — find the tasks only one person can do, and prove who else can do them.
Try the demo: https://amplify-your-ideas.amplify.app
Public repo: https://github.com/jerrison/amplify-your-ideas
Built with Next.js, AWS Amplify Gen 3 and Amazon Bedrock for the Amplify Your Ideas competition on AWS Builder Center.
```

Title: `Bus Factor Radar — find the tasks only one person can do`

## Shot list

| # | Time | On screen | Caption | Voiceover |
|---|------|-----------|---------|-----------|
| 1 | 0:00–0:08 | Title card: **Bus Factor Radar**. | — | "This is Bus Factor Radar, my entry for the Amplify Your Ideas competition." |
| 2 | 0:08–0:19 | Title card: "Some jobs stop when one person is out." | — | "In a small office, some jobs stop when one person is out sick. This app shows which jobs those are, and helps the team fix them." |
| 3 | 0:19–0:32 | Sign-in screen; **Try the demo** is outlined, then pressed. | One click signs in to the demo | "We start with a demo team. One click signs in. No password to type." |
| 4 | 0:32–0:38 | The team page of Riverside Property Management. | A demo team: 12 people, 24 duties | "The team has twelve people, and twenty four important duties." |
| 5 | 0:38–0:49 | Sprint scoreboard outlined: coverage 29% to 75%. | Step 1 of 5 · Coverage went from 29% to 75% | "Step one. The scoreboard. When the sprint started, coverage was twenty nine percent. Today it is seventy five percent." |
| 6 | 0:49–0:57 | Sprint board: **Lock duty** on Submit property tax and insurance renewals. | Step 2 of 5 · Lock a duty | "Step two. Lock a duty. I take property tax and insurance renewals." |
| 7 | 0:57–1:04 | The duty now sits under Locked with "Dana Ruiz (you) is on this". | Everyone can see who is on it | "Now everyone can see that I am on it, so two people never do the same work." |
| 8 | 1:04–1:09 | The duty card with its notes and shadow check. | Step 3 of 5 · Ask the AI deputy | "Step three. Ask the A.I. deputy." |
| 9 | 1:09–1:22 | **Run deputy** is pressed. | It reads only this duty's notes | "It reads only the notes for this duty, and answers the same three questions a teammate would." |
| 10 | 1:22–1:34 | The three answers, waiting for review. | Its three answers | "Here are its three answers. Nothing counts yet. They wait for a person to check them." |
| 11 | 1:34–1:46 | **Mark passed** is pressed. | Step 4 of 5 · A person decides | "Step four. A person decides. I am the team owner. I read the answers, and mark them passed." |
| 12 | 1:46–1:55 | The duty reads Bus factor 2 of 3. | This duty's bus factor: 1 → 2 | "Only now does the score change. This duty goes from one, to two." |
| 13 | 1:55–2:04 | Risk heatmap with teammate names and duty names in view; the duty's row is shaded. | Step 5 of 5 · Each row is a duty | "Step five. The heatmap. Each row is a duty, and each column is a teammate." |
| 14 | 2:04–2:14 | The heatmap scrolls right to the Deputy column, under its heading. | The Deputy column shows Passed | "At the far right is the new Deputy column. It shows Passed for the duty we just checked." |
| 15 | 2:14–2:25 | End card: AWS Amplify Gen 3, Amazon Bedrock and the live app address. | — | "Bus Factor Radar runs on AWS Amplify. The deputy uses Amazon Bedrock. Try the demo yourself. Thank you." |

## Recording notes

- `media/demo-capture.mp4` is a silent 1920x1080, 24 fps capture of the live app in a browser at 150% zoom. Title cards, captions, the highlight and the pointer dot are drawn over the page by the recording script. For step 5 the script also holds the heatmap heading row and the duty names in view, shades the duty's row and hides the pointer. The app keeps those headings and names in view by itself now, but did not when this was recorded.
- `media/voiceover.m4a` holds one ElevenLabs clip per shot (voice Chris, `eleven_multilingual_v2`, speed 0.88), each placed at its shot's start. `media/demo-video.mp4` is the two muxed together.
- Before recording, check the backend is `READY` (resume it if it is paused) and the demo team is in its seeded state.
- The walk changes the demo team's data: it adds a lock, a passed deputy attempt and a model-call record. Delete those three afterwards and run `aws amplifygen3 backend seed --env production --region us-east-2`; the seed alone does not remove them.

## Recording checklist

- [x] Live app answered and the demo button signed in.
- [x] Sprint scoreboard, a lock, the deputy pass and the heatmap Deputy column are all shown.
- [x] "the Amplify Your Ideas competition" is spoken in shot 1.
- [x] Under 3:00.
- [x] Description starts with `#AWSAmplifyCompetition`.
- [x] Public on YouTube.
- [x] Demo team back to its seeded state.
