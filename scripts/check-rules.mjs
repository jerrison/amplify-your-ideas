// Checks the project's automation rules: the daily demo reset must be a pair
// the app can read, and its prompt must carry the commands the run needs.
//
// The app parses `.infinitary/rules/<key>.json` and `.md` strictly (a name, a
// schedule and a prompt), so a typo leaves the rule missing from Settings →
// Automation with nothing said. This runs it first: `node scripts/check-rules.mjs`.

import { readFileSync, readdirSync } from "node:fs";

const RULES = new URL("../.infinitary/rules/", import.meta.url);
const KEY = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_BYTES = 64 * 1024;

const failures = [];
function check(name, ok, detail = "") {
  if (ok) {
    console.log(`ok   ${name}`);
  } else {
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
    failures.push(name);
  }
}

function zoneKnown(zone) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

// The app's own shape: `every` with minutes, `daily`/`weekly` with times, or
// `once` with a date and an offset.
function whenFault(when) {
  if (!when || typeof when !== "object") return "no when";
  if (when.kind === "every") return Number.isInteger(when.minutes) && when.minutes >= 15 ? "" : "minutes";
  if (when.kind === "daily" || when.kind === "weekly") {
    const times = Array.isArray(when.times) ? when.times : [];
    if (times.length === 0) return "no times";
    const bad = times.find((time) => !CLOCK.test(time));
    if (bad) return `time ${bad}`;
    if (when.timeZone !== undefined && !zoneKnown(when.timeZone)) return `zone ${when.timeZone}`;
    if (when.kind === "weekly" && !Array.isArray(when.days)) return "no days";
    return "";
  }
  if (when.kind === "once") return typeof when.at === "string" && /[+-]\d{2}:\d{2}$/.test(when.at) ? "" : "at";
  return `kind ${when.kind}`;
}

const files = (() => {
  try {
    return readdirSync(RULES).sort();
  } catch {
    return [];
  }
})();
const keys = new Set();
for (const file of files) {
  const key = /^(.*)\.(json|md)$/.exec(file)?.[1];
  if (!key || !KEY.test(key) || key.length > 64) {
    check(`${file} is named like a rule`, false, "a key is lowercase words joined by hyphens, at most 64");
    continue;
  }
  keys.add(key);
}

function read(file) {
  try {
    return readFileSync(new URL(file, RULES), "utf8");
  } catch {
    return undefined;
  }
}

const rules = new Map();
for (const key of [...keys].sort()) {
  const json = read(`${key}.json`);
  const md = read(`${key}.md`);
  if (json === undefined || md === undefined) {
    // A rule is a pair: the app refuses a half that has no partner, and names
    // the missing file, so the check reports it the same way.
    const missing = [json === undefined ? `${key}.json` : "", md === undefined ? `${key}.md` : ""].filter(Boolean);
    check(`${key} is a complete rule pair`, false, `missing ${missing.join(" and ")}`);
    continue;
  }
  check(`${key} files are under 64 KB`, json.length <= MAX_BYTES && md.length <= MAX_BYTES);

  let file;
  try {
    file = JSON.parse(json);
  } catch (error) {
    check(`${key}.json parses`, false, String(error));
    continue;
  }
  const extra = Object.keys(file).filter((name) => !["$schema", "name", "when"].includes(name));
  check(`${key}.json holds only a name and a schedule`, extra.length === 0, extra.join(", "));
  check(
    `${key}.json names the rule`,
    typeof file.name === "string" && file.name.trim().length > 0 && file.name.trim().length <= 80,
  );
  const fault = whenFault(file.when);
  check(`${key}.json has a schedule the app reads`, fault === "", fault);
  check(`${key}.md has a prompt`, md.trim().length > 0);
  rules.set(key, { name: file.name, when: file.when, prompt: md });
}

// The demo reset: the captain's choice is one automatic run a day, so the rule
// asks for a daily time, and the run needs both commands and a retry.
const reset = rules.get("daily-demo-reset");
if (!reset) {
  check("the daily demo reset rule is there", false, "add .infinitary/rules/daily-demo-reset.json and .md");
} else {
  const times = Array.isArray(reset.when?.times) ? reset.when.times : [];
  check("the daily demo reset runs once a day", reset.when?.kind === "daily" && times.length === 1);
  check(
    "the daily demo reset keeps a time zone",
    typeof reset.when?.timeZone === "string" && zoneKnown(reset.when.timeZone),
  );
  check(
    "the daily demo reset runs the production seed",
    reset.prompt.includes("aws amplifygen3 backend seed --env production --region us-east-2"),
  );
  check(
    "the daily demo reset resumes a paused backend first",
    reset.prompt.includes("aws amplifygen3 backend resume --app amplify-your-ideas --region us-east-2"),
  );
  check("the daily demo reset asks for a retry", /retry/i.test(reset.prompt));
  check("the daily demo reset does not run the password rotation", !/rotate-demo-password/.test(reset.prompt));
}

console.log(failures.length === 0 ? "OK: the project's rules read and run as intended." : `FAILED: ${failures.length} check(s): ${failures.join("; ")}`);
process.exitCode = failures.length === 0 ? 0 : 1;
