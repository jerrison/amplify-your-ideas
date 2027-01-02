# Branch names to delete for one git branch, one per line. Matches the git
# branch Amplify recorded, never the backend branch's name: source-upload has
# no GitBranchName and is never printed.
#   jq -r --arg ref "$GIT_BRANCH" -f scripts/preview-backend-to-delete.jq < branches.json
.branches[] | select(.GitBranchName == $ref) | .BranchName
