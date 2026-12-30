"use client";

import { useState, type FormEvent } from "react";
import { backendConfigured, getBackend } from "@/lib/backend";
import {
  DEMO_EMAIL,
  DEMO_PASSWORD,
  demoConfigured,
  describeAuthError,
} from "@/lib/radar";

type Mode = "signIn" | "signUp";

type Props = {
  onAuthenticated: () => Promise<void>;
};

export default function AuthPanel({ onAuthenticated }: Props) {
  const [mode, setMode] = useState<Mode>("signIn");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const configured = backendConfigured();
  const demo = demoConfigured();

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Enter your email and password.");
      return;
    }
    if (mode === "signUp" && !name.trim()) {
      setError("Enter your name.");
      return;
    }
    if (mode === "signUp" && password.length < 8) {
      setError("Use a password of at least 8 characters.");
      return;
    }

    setBusy(true);
    try {
      const backend = getBackend();
      if (mode === "signUp") {
        const { data, error: signUpError } = await backend.auth.signUp.email({
          email: trimmedEmail,
          password,
          name: name.trim(),
        });
        if (signUpError) {
          setError(describeAuthError(signUpError, "Couldn't create your account. Try again."));
          return;
        }
        if (!data.session) {
          setNotice("Check your email to verify your account, then sign in.");
          setMode("signIn");
          return;
        }
        await onAuthenticated();
        return;
      }

      const { error: signInError } = await backend.auth.signIn.email({
        email: trimmedEmail,
        password,
      });
      if (signInError) {
        setError(describeAuthError(signInError, "Couldn't sign you in. Try again."));
        return;
      }
      await onAuthenticated();
    } catch {
      setError("Can't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const tryDemo = async () => {
    if (demoBusy || busy) return;
    setError(null);
    setNotice(null);
    setDemoBusy(true);
    try {
      const { error: signInError } = await getBackend().auth.signIn.email({
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
      });
      if (signInError) {
        setError(
          describeAuthError(
            signInError,
            "The demo account isn't ready yet. Create your own account instead.",
          ),
        );
        return;
      }
      await onAuthenticated();
    } catch {
      setError("Can't reach the server. Check your connection and try again.");
    } finally {
      setDemoBusy(false);
    }
  };

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <header className="mb-8">
          <p className="text-sm font-semibold tracking-tight text-accent">Bus Factor Radar</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            {mode === "signIn" ? "Sign in to your radar" : "Create your Bus Factor Radar account"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            A twelve-person property-management office maps the duties only one person can do.
            If that person is out sick, three tasks stop. A teammate answers a short shadow
            check, the owner marks it passed, and the task&apos;s bus factor rises.
          </p>
        </header>

        {!configured && (
          <p className="mb-4 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">
            The backend is not configured for this build. Start the app with{" "}
            <code className="font-mono">aws amplifygen3 local run</code> or deploy it with the
            backend variables set.
          </p>
        )}

        {demo && configured && (
          <div className="mb-6 rounded-xl border border-border bg-surface p-4">
            <p className="text-sm font-medium">Just looking? Open the demo team.</p>
            <p className="mt-1 text-sm leading-6 text-muted">
              No password to type: it signs in to the public demo account, a seeded team of
              twelve with 24 duties and a coverage sprint in progress.
            </p>
            <button
              type="button"
              onClick={tryDemo}
              disabled={demoBusy || busy}
              className="mt-3 w-full rounded-lg bg-surface px-3 py-2 text-sm font-medium text-foreground ring-1 ring-border transition-colors hover:bg-surface-muted disabled:opacity-60"
            >
              {demoBusy ? "Opening the demo…" : "Try the demo"}
            </button>
          </div>
        )}

        <form onSubmit={submit} className="space-y-4" noValidate>
          {mode === "signUp" && (
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Name</span>
              <input
                type="text"
                name="name"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </label>
          )}
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Email</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={200}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Password</span>
            <input
              type="password"
              name="password"
              autoComplete={mode === "signUp" ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              maxLength={200}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
            {mode === "signUp" && (
              <span className="mt-1 block text-xs text-muted">At least 8 characters.</span>
            )}
          </label>

          {error && (
            <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || demoBusy || !configured}
            className="w-full rounded-lg bg-accent px-3 py-2 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-strong disabled:opacity-60"
          >
            {busy
              ? mode === "signIn"
                ? "Signing in…"
                : "Creating your account…"
              : mode === "signIn"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          {mode === "signIn" ? "New here?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => switchMode(mode === "signIn" ? "signUp" : "signIn")}
            className="font-medium text-accent underline underline-offset-4"
          >
            {mode === "signIn" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </div>
    </main>
  );
}
