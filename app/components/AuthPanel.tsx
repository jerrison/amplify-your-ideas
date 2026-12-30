"use client";

import { useState, type FormEvent } from "react";
import { backendConfigured, getBackend } from "@/lib/backend";
import { describeAuthError } from "@/lib/handoffs";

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
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const configured = backendConfigured();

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

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <header className="mb-8">
          <p className="text-sm font-semibold tracking-tight text-accent">Baton</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            {mode === "signIn" ? "Sign in to your handoffs" : "Create your Baton account"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Turn a role change into a shared checklist: list each responsibility, answer the
            questions that come up, and mark items handed over.
          </p>
        </header>

        {!configured && (
          <p className="mb-4 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">
            The backend is not configured for this build. Start the app with{" "}
            <code className="font-mono">aws amplifygen3 local run</code> or deploy it with the
            backend variables set.
          </p>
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
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Password</span>
            <input
              type="password"
              name="password"
              autoComplete={mode === "signIn" ? "current-password" : "new-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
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
            disabled={busy || !configured}
            className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-strong disabled:opacity-60"
          >
            {busy ? "Working…" : mode === "signIn" ? "Sign in" : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-sm text-muted">
          {mode === "signIn" ? "New to Baton? " : "Already have an account? "}
          <button
            type="button"
            onClick={() => switchMode(mode === "signIn" ? "signUp" : "signIn")}
            className="font-medium text-accent underline-offset-4 hover:underline"
          >
            {mode === "signIn" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </div>
    </main>
  );
}
