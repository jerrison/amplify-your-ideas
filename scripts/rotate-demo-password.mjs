// Gives the shared demo account a new password and signs out everyone who holds
// an older session of it. Run it once a deployment with the same DEMO_PASSWORD
// is live (see README, Demo path); the demo is closed until it has run.
//
//   AWS_REGION=<region> AMPLIFY_BACKEND_URL=<url> DEMO_EMAIL=<email> \
//     DEMO_PASSWORD=<new password> node scripts/rotate-demo-password.mjs
//
// It signs its calls with your AWS credentials, which must be in the account
// that owns the app. The local stack needs none.

import { randomBytes } from "node:crypto";
import { createServerAdmin } from "@aws-amplifygen3/auth-js/server";

const { AMPLIFY_BACKEND_URL: url, DEMO_EMAIL: email, DEMO_PASSWORD: newPassword } = process.env;
if (!url || !email || !newPassword) {
  console.error("Set AMPLIFY_BACKEND_URL, DEMO_EMAIL and DEMO_PASSWORD.");
  process.exit(2);
}
// The backend refuses a shorter one, which here would be after the account is
// already closed to the app.
if (newPassword.length < 8) {
  console.error("DEMO_PASSWORD needs at least 8 characters.");
  process.exit(2);
}

const admin = createServerAdmin({ baseUrl: `${url.replace(/\/$/, "")}/auth` });
const must = ({ data, error }) => {
  if (error) throw error;
  return data;
};

const { users } = must(await admin.listUsers({ search: { field: "email", value: email } }));
const user = users.find((candidate) => candidate.email === email);
if (!user) throw new Error(`No user has the email ${email}.`);

// A password nobody knows comes first: with the account closed to everyone, no
// old-password sign-in can slip in after the sign-out, and the sign-out cannot
// end the session the app opens with the new password.
must(await admin.setUserPassword({ userId: user.id, newPassword: randomBytes(32).toString("base64url") }));
must(await admin.revokeUserSessions({ userId: user.id }));
must(await admin.setUserPassword({ userId: user.id, newPassword }));
console.log(`New password set for ${email}, and every older session signed out.`);
