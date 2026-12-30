# Amplify Your Ideas — submission checklist

Source: the hackathon pages read and recorded in SCR-5 ("That app idea you keep coming back to could win $15,000", the Amplify Your Ideas hackathon page, and the competition's Terms and Conditions). Entry: **Bus Factor Radar**, category tag `#workplace-efficiency`. Submission deadline: **January 15, 2027, 11:59 PM PST**.

## Live links

- **Live app:** https://amplify-your-ideas.amplify.app
- **Public repo:** https://github.com/jerrison/amplify-your-ideas (MIT license)
- **Demo video:** https://youtu.be/iKF5J20KW4A
- **Article:** https://builder.aws.com/content/3OB0rLusoztnzzF4oq9WdCVG1GV/bus-factor-radar-proving-who-can-cover-the-duties-only-one-person-can-do
- **Hackathon project draft (the submission form):** https://builder.aws.com/edit/project/3NyMwvsFNgyIX8LOjOewes5mcXe
- **Agent Toolkit proof:** https://github.com/jerrison/amplify-your-ideas/blob/main/docs/submission/skill-proof.txt

## Eligibility — confirmed by the entrant (December 30, 2026)

The entrant confirmed on December 30, 2026 that they meet the entrant rules:

- [x] Entrant is **18 or older**.
- [x] Entrant has a **Builder Center profile** (joined the Amplify Your Ideas hackathon on builder.aws.com).
- [x] Entrant is **not an Amazon or AWS employee**, and not an immediate family member or household member of one.
- [x] Entrant does **not live in an excluded country or region**: Afghanistan, Argentina, Australia, Brazil, Brunei, Croatia, Hong Kong, Indonesia, Italy, Kuwait, Malta, Philippines, Portugal, Qatar, Thailand, Uruguay, Vietnam, Saudi Arabia, Singapore, Russia, Cuba, Iran, North Korea, Belarus, the Crimea region, the Donetsk and Luhansk regions, or the United Arab Emirates.
- [x] Entering **solo or as a team of up to five**, with **one entry per person or team**.

## The six required submission items

| # | Item | State |
|---|------|-------|
| 1 | **Live app URL** | Done — https://amplify-your-ideas.amplify.app answers HTTP 200. Deployed on AWS Amplify (Basic plan, backend in us-east-2, from `main` at 2897c42). |
| 2 | **Agent Toolkit proof** | Done — `docs/submission/skill-proof.txt` holds the output of `aws agent-toolkit list-installed-skills` showing the `aws-amplify` skill installed; it is in the public repo at https://github.com/jerrison/amplify-your-ideas/blob/main/docs/submission/skill-proof.txt and linked from the project body. |
| 3 | **Public repo link** | Done — https://github.com/jerrison/amplify-your-ideas is public, default branch `main`, MIT license, with the app and a README. |
| 4 | **Video link** | Done — https://youtu.be/iKF5J20KW4A is public on YouTube: 31 seconds, 1280x720, the screen capture of the preview app with the male-voice narration timed to each screen (Avery Owner starts Riverside Property Management; Blake Member joins with the code; Avery claims the duty Run month-end owner statements and writes three shadow-check questions; Blake answers them and submits the attempt; Avery passes the attempt, so bus factor 1 of 2 becomes 2 of 2 and coverage hits 100 percent; the cross-training plan exports as Markdown; zero dollars a month on the Amplify Basic plan); title "Bus Factor Radar — find the tasks only one person can do"; description starts with `#AWSAmplifyCompetition`; the voiceover speaks "This is Bus Factor Radar, my entry for the Amplify Your Ideas competition." |
| 5 | **Article link** | Done — https://builder.aws.com/content/3OB0rLusoztnzzF4oq9WdCVG1GV/bus-factor-radar-proving-who-can-cover-the-duties-only-one-person-can-do is published on AWS Builder Center (845 words), tagged `workplace-efficiency` and `aws-amplify`, with the live app, public repo and video links. |
| 6 | **One category tag** | Done — `#workplace-efficiency` is the article's category tag and one of the hackathon project's tags (`workplace-efficiency`, `aws-amplify`). |

## Ship gate (pass/fail)

- [x] The app **is live on a public URL** — https://amplify-your-ideas.amplify.app answered HTTP 200 on December 30, 2026. The backend pauses after 7 days without traffic; the keep-awake automation pings the app every 48 hours, and the crew's AWS CLI (region us-east-2) reads `Backend.Status` and runs `aws amplifygen3 backend resume --app amplify-your-ideas --region us-east-2` if it is PAUSED, so the crew and the automation own this check. An app that is not live fails the gate regardless of everything else.

## Public repo rules

- [x] Repository is **public** at submission.
- [x] Repository is under an **approved OSI open source license** — MIT is in the repo (`LICENSE`).
- [x] Repository holds the app and a README.

## Original work

- [x] The app is **original and not published before** the hackathon. (Bus Factor Radar was built for this competition on this repo's scaffold.)

## Video rules

- [x] Hosted **publicly on YouTube** — https://youtu.be/iKF5J20KW4A.
- [x] **Under 3 minutes** — 31.0 seconds.
- [x] Includes a **spoken mention of the Amplify Your Ideas competition** — shot 1 of `video-script.md`; a whisper transcript of the voiceover confirms "This is Bus Factor Radar, my entry for the Amplify Your Ideas competition."
- [x] Description **starts with `#AWSAmplifyCompetition`** (paste-ready text at the top of `video-script.md`).

## Article rules (Builder Center project)

- [x] At least **500 words** (the article is 845).
- [x] Covers the **problem**.
- [x] Covers the **"aha" moment**.
- [x] Includes a **tip**.
- [x] Includes **lessons learned**.
- [x] States the **run cost**: $0 a month on the Amplify Basic plan; the backend pauses after 7 days idle (resume with `aws amplifygen3 backend resume`); Bedrock use would be billed separately and is left unconnected.
- [x] Names the **category tag** (`#workplace-efficiency`).
- [x] Links the **live app**, the **public repo** and the **video** (all real URLs).
- [x] Published on **AWS Builder Center** — https://builder.aws.com/content/3OB0rLusoztnzzF4oq9WdCVG1GV/bus-factor-radar-proving-who-can-cover-the-duties-only-one-person-can-do.

## Judging (context, not an action)

- Four criteria, **25% each**. AI and human scoring cut entries to 100, then 50 finalists, then 10 winners scored on the criteria.
- Gates 1–3 and a finalist revision week run on the hackathon page; winners named the week of February 22, 2027.
- Prizes per category: champion $15,000 and runner-up $5,000, each plus $5,000 in AWS credits.

## Steps left before submission

Done by the crew: production deploy and live check; public repo; voiceover, combined demo video and public YouTube upload; Builder Center article published; the hackathon project draft filled with the title, description, body, links, tags and the `#workplace-efficiency` category tag; this checklist. The crew and the keep-awake automation also own the live-app check: the automation pings the app every 48 hours, and the crew's AWS CLI in us-east-2 reads `Backend.Status` and resumes a paused backend with `aws amplifygen3 backend resume --app amplify-your-ideas --region us-east-2` (the README's `--region us-east-1` resume command is stale; the app is in us-east-2).

Left for the captain:

1. **Press Publish on the Builder Center project** (the final Submit): https://builder.aws.com/edit/project/3NyMwvsFNgyIX8LOjOewes5mcXe — the draft is saved with all six items and the category tag; the final Submit is the captain's step and is not pressed by a crewmate. Deadline: January 15, 2027, 11:59 PM PST.
2. Optional cleanup on YouTube: the earlier uploads of the same demo (the previous public uploads `tOy57N_hFfc` and `zQ46Op-MyAo`, and the private duplicate `QNM1dBmzFts`) are still on the channel; the upload scope used here cannot delete or unlist videos, so remove them in YouTube Studio if wanted.
