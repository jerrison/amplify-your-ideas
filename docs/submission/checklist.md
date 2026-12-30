# Amplify Your Ideas — submission checklist

Source: the hackathon pages read and recorded in SCR-5 ("That app idea you keep coming back to could win $15,000", the Amplify Your Ideas hackathon page, and the competition's Terms and Conditions). Entry: **Bus Factor Radar**, category tag `#workplace-efficiency`. Submission deadline: **January 15, 2027, 11:59 PM PST**.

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
| 1 | **Live app URL** | Not yet — production deploy pending. Planned: the URL printed by `aws amplifygen3 deploy -e production --region us-east-1` (an `*.amplify.app` URL). No URL invented here. |
| 2 | **Agent Toolkit proof** | Captured — `docs/submission/skill-proof.txt` holds the output of `aws agent-toolkit list-installed-skills` showing the `aws-amplify` skill installed. |
| 3 | **Public repo link** | Planned — `https://github.com/jerrison/amplify-your-ideas` exists with the merged app, README and MIT license; it goes public before submission (see "Public repo rules"). |
| 4 | **Video link** | Not yet — video to be recorded from `docs/submission/video-script.md` and published on YouTube. |
| 5 | **Article link** | Not yet — the article is written in `docs/submission/article.md` and will be published as a Builder Center project. |
| 6 | **One category tag** | Chosen — `#workplace-efficiency` (Workplace efficiency, matching the built app). |

## Ship gate (pass/fail)

- [ ] The app **is live on a public URL at submission time**. An app that is not live fails the gate regardless of everything else. Pending: production deploy.

## Public repo rules

- [ ] Repository is **public** at submission.
- [ ] Repository is under an **approved OSI open source license** — MIT is in the repo (`LICENSE`).
- [ ] Repository holds the app and a README. (Done on main; the public flip is its own step.)

## Original work

- [ ] The app is **original and not published before** the hackathon. (Bus Factor Radar was built for this competition on this repo's scaffold.)

## Video rules

- [ ] Hosted **publicly on YouTube, Vimeo, Facebook Video or Youku** (plan: YouTube).
- [ ] **Under 3 minutes**.
- [ ] Includes a **spoken mention of the Amplify Your Ideas competition** (shot 1 of `video-script.md`).
- [ ] Description **starts with `#AWSAmplifyCompetition`** (paste-ready text at the top of `video-script.md`).

## Article rules (Builder Center project)

- [ ] At least **500 words** (the draft is 845).
- [ ] Covers the **problem**.
- [ ] Covers the **"aha" moment**.
- [ ] Includes a **tip**.
- [ ] Includes **lessons learned**.
- [ ] States the **run cost**: $0 a month on the Amplify Basic plan; the backend pauses after 7 days idle (resume with `aws amplifygen3 backend resume`); Bedrock use would be billed separately and is left unconnected.
- [ ] Names the **category tag** (`#workplace-efficiency`).
- [ ] Links the **live app**, the **public repo** and the **video** (placeholders in the draft; filled only with real URLs at publish time).
- [ ] Published as a **Builder Center project** before submission.

## Judging (context, not an action)

- Four criteria, **25% each**. AI and human scoring cut entries to 100, then 50 finalists, then 10 winners scored on the criteria.
- Gates 1–3 and a finalist revision week run on the hackathon page; winners named the week of February 22, 2027.
- Prizes per category: champion $15,000 and runner-up $5,000, each plus $5,000 in AWS credits.

## Steps left before submission

1. Merge this submission pack to main.
2. Deploy the preview app and test it live (`aws amplifygen3 deploy --region us-east-1`).
3. Deploy production and confirm the public URL answers (`aws amplifygen3 deploy -e production --region us-east-1`) — clears the ship gate and fills item 1.
4. Make the GitHub repository public — clears item 3.
5. Record the demo voiceover and screen capture, combine, publish on YouTube with the description above — clears item 4.
6. Publish the article as a Builder Center project with the real links — clears item 5.
7. Captain: fill and press the final **Submit** on Builder Center before January 15, 2027, 11:59 PM PST — no crewmate presses Submit.
