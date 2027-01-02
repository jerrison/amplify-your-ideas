Reset the live demo team of Bus Factor Radar in production, so the next visitor sees the seeded team and its 100 model calls.

Every visitor shares one account, so one visitor's changes and spent calls stay until a reset. A reset deletes data on the live demo, so check that this rule is the one the captain turned on.

1. Make sure the backend is not paused. Run `aws amplifygen3 app get --app amplify-your-ideas --region us-east-2 --query Backend.Status --output text`. If it says PAUSED, run `aws amplifygen3 backend resume --app amplify-your-ideas --region us-east-2` and wait for READY.
2. Run the reset in the repository's folder, the one that holds `seed.sql`: `aws amplifygen3 backend seed --env production --region us-east-2`. It restores the team, members, duties, shadow checks, attempts, locks and model-call records. A visitor's write at the same moment can make it fail with a constraint error and change nothing, so retry a failed run once or twice before reporting it.
3. If it still fails, tell the captain on a card, naming the command and its error.

End with one line saying what the run did: the reset finished, or the reason it did not.
