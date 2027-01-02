// Checks the jq filter that picks a closed pull request's preview backend
// branches, against a ListBranches answer shaped like the real one.
// Run with `node scripts/check-preview-cleanup.mjs`.

import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const filter = fileURLToPath(new URL("./preview-backend-to-delete.jq", import.meta.url));
const answer = {
  branches: [
    { BranchName: "source-upload", BranchArn: "arn:aws:amplifygen3:us-east-2:000000000000:app/a/environment/preview/branch/source-upload", CreatedAt: "2026-12-29T17:23:29-08:00" },
    { BranchName: "inf-keep-the-public-demo-team-usable-for-every-b04c", GitBranchName: "inf/keep-the-public-demo-team-usable-for-every-b04c" },
    { BranchName: "inf-stop-visitors-from-locking-everyone-out-of-the-d9c9", GitBranchName: "inf/stop-visitors-from-locking-everyone-out-of-the-d9c9" },
  ],
};

function pick(ref) {
  return execFileSync("jq", ["-r", "--arg", "ref", ref, "-f", filter], { input: JSON.stringify(answer), encoding: "utf8" })
    .split("\n").filter(Boolean);
}

const cases = [
  ["inf/keep-the-public-demo-team-usable-for-every-b04c", ["inf-keep-the-public-demo-team-usable-for-every-b04c"]],
  ["inf/stop-visitors-from-locking-everyone-out-of-the-d9c9", ["inf-stop-visitors-from-locking-everyone-out-of-the-d9c9"]],
  ["inf/never-deployed", []],
  ["", []],
  ["source-upload", []],
];

let failed = 0;
for (const [ref, want] of cases) {
  const got = pick(ref);
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? "ok  " : "FAIL"} ${JSON.stringify(ref)} -> ${JSON.stringify(got)}`);
  if (!ok) failed++;
}
process.exit(failed ? 1 : 0);
