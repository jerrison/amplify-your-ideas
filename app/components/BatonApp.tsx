"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AuthPanel from "./AuthPanel";
import Dashboard from "./Dashboard";
import HandoffDetail from "./HandoffDetail";
import { getBackend } from "@/lib/backend";
import { describeDataError } from "@/lib/handoffs";
import type {
  Handoff,
  HandoffItem,
  HandoffMember,
  HandoffQuestion,
  ItemStatus,
  SessionUser,
  WorkspaceData,
} from "@/lib/types";

type AuthState = "checking" | "signedOut" | "signedIn";
type MutationResult = { error: string | null; id: number | null };

const NETWORK_ERROR = "Can't reach the server. Check your connection and try again.";

function toSessionUser(
  sessionUser: { id: string; name?: string | null; email?: string | null } | null,
): SessionUser | null {
  if (!sessionUser) return null;
  return {
    id: sessionUser.id,
    name: sessionUser.name?.trim() || sessionUser.email || "You",
    email: sessionUser.email ?? "",
  };
}

export default function BatonApp() {
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  // Bumped whenever the signed-in session changes, so a refresh that resolves
  // after sign-out cannot refill the previous user's data.
  const authEpoch = useRef(0);

  const readSession = useCallback(async () => {
    try {
      const { data: sessionData } = await getBackend().auth.getSession();
      const signedIn = toSessionUser(sessionData.session?.user ?? null);
      authEpoch.current += 1;
      setUser(signedIn);
      setAuthState(signedIn ? "signedIn" : "signedOut");
    } catch {
      authEpoch.current += 1;
      setUser(null);
      setAuthState("signedOut");
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => getBackend().auth.getSession())
      .then(({ data: sessionData }) => {
        if (!active) return;
        const signedIn = toSessionUser(sessionData.session?.user ?? null);
        authEpoch.current += 1;
        setUser(signedIn);
        setAuthState(signedIn ? "signedIn" : "signedOut");
      })
      .catch(() => {
        if (!active) return;
        authEpoch.current += 1;
        setUser(null);
        setAuthState("signedOut");
      });
    return () => {
      active = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    const epoch = authEpoch.current;
    try {
      const backend = getBackend();
      const [handoffsRes, membersRes, itemsRes, questionsRes] = await Promise.all([
        backend.from("handoffs").select("*").order("created_at", { ascending: false }),
        backend.from("handoff_members").select("*").order("joined_at", { ascending: true }),
        backend.from("handoff_items").select("*").order("id", { ascending: true }),
        backend.from("handoff_questions").select("*").order("id", { ascending: true }),
      ]);
      if (epoch !== authEpoch.current) return;
      const error =
        handoffsRes.error ?? membersRes.error ?? itemsRes.error ?? questionsRes.error;
      if (error) {
        setDataError(describeDataError(error, "Couldn't load your handoffs. Try again."));
        return;
      }
      setDataError(null);
      setData({
        handoffs: (handoffsRes.data ?? []) as Handoff[],
        members: (membersRes.data ?? []) as HandoffMember[],
        items: (itemsRes.data ?? []) as HandoffItem[],
        questions: (questionsRes.data ?? []) as HandoffQuestion[],
      });
    } catch {
      if (epoch !== authEpoch.current) return;
      setDataError(NETWORK_ERROR);
    }
  }, []);

  useEffect(() => {
    if (authState !== "signedIn") return;
    void Promise.resolve().then(refresh);
  }, [authState, refresh]);

  const signOut = async () => {
    try {
      const { error } = await getBackend().auth.signOut();
      if (error) {
        setDataError(describeDataError(error, "Couldn't sign out. Try again."));
        return;
      }
    } catch {
      setDataError(NETWORK_ERROR);
      return;
    }
    authEpoch.current += 1;
    setUser(null);
    setData(null);
    setDataError(null);
    setSelectedId(null);
    setAuthState("signedOut");
  };

  const createHandoff = async (title: string, description: string): Promise<MutationResult> => {
    try {
      const { data: created, error } = await getBackend().rpc("create_handoff", {
        title,
        description,
      });
      if (error) {
        return {
          error: describeDataError(error, "Couldn't create the handoff. Try again."),
          id: null,
        };
      }
      await refresh();
      const id = typeof created === "number" ? created : Number(created);
      return { error: null, id: Number.isFinite(id) ? id : null };
    } catch {
      return { error: NETWORK_ERROR, id: null };
    }
  };

  const joinHandoff = async (code: string): Promise<MutationResult> => {
    try {
      const { data: joined, error } = await getBackend().rpc("join_handoff", {
        code: code.trim().toUpperCase(),
      });
      if (error) {
        return {
          error: describeDataError(error, "Couldn't join that handoff. Try again."),
          id: null,
        };
      }
      await refresh();
      const id = typeof joined === "number" ? joined : Number(joined);
      return { error: null, id: Number.isFinite(id) ? id : null };
    } catch {
      return { error: NETWORK_ERROR, id: null };
    }
  };

  const assignIncoming = async (
    handoffId: number,
    userId: string | null,
  ): Promise<string | null> => {
    try {
      const { data: updated, error } = await getBackend()
        .from("handoffs")
        .update({ incoming_owner_id: userId })
        .eq("id", handoffId)
        .select("id");
      if (error) {
        return describeDataError(error, "Couldn't assign the incoming owner. Try again.");
      }
      if (!updated || updated.length === 0) {
        return "Only the handoff owner can assign the incoming owner.";
      }
      await refresh();
      return null;
    } catch {
      return NETWORK_ERROR;
    }
  };

  const addItem = async (
    handoffId: number,
    title: string,
    notes: string,
    status: ItemStatus,
  ): Promise<string | null> => {
    try {
      const { error } = await getBackend()
        .from("handoff_items")
        .insert({ handoff_id: handoffId, title, notes, status })
        .select("id");
      if (error) {
        return describeDataError(error, "Couldn't add the responsibility. Try again.");
      }
      await refresh();
      return null;
    } catch {
      return NETWORK_ERROR;
    }
  };

  const updateStatus = async (itemId: number, status: ItemStatus): Promise<string | null> => {
    try {
      const { data: updated, error } = await getBackend()
        .from("handoff_items")
        .update({ status })
        .eq("id", itemId)
        .select("id");
      if (error) {
        return describeDataError(error, "Couldn't update the status. Try again.");
      }
      if (!updated || updated.length === 0) {
        return "You don't have access to this responsibility.";
      }
      await refresh();
      return null;
    } catch {
      return NETWORK_ERROR;
    }
  };

  const askQuestion = async (
    handoffId: number,
    itemId: number,
    body: string,
  ): Promise<string | null> => {
    try {
      const { error } = await getBackend()
        .from("handoff_questions")
        .insert({ handoff_id: handoffId, item_id: itemId, body })
        .select("id");
      if (error) {
        return describeDataError(error, "Couldn't send the question. Try again.");
      }
      await refresh();
      return null;
    } catch {
      return NETWORK_ERROR;
    }
  };

  const answerQuestion = async (
    questionId: number,
    answer: string,
    userId: string,
  ): Promise<string | null> => {
    try {
      const { data: updated, error } = await getBackend()
        .from("handoff_questions")
        .update({
          answer,
          answered_by: userId,
          answered_at: new Date().toISOString(),
        })
        .eq("id", questionId)
        .select("id");
      if (error) {
        return describeDataError(error, "Couldn't send the answer. Try again.");
      }
      if (!updated || updated.length === 0) {
        return "Only the handoff owner can answer questions.";
      }
      await refresh();
      return null;
    } catch {
      return NETWORK_ERROR;
    }
  };

  const selected = useMemo(() => {
    if (!data || selectedId === null) return null;
    return data.handoffs.find((handoff) => handoff.id === selectedId) ?? null;
  }, [data, selectedId]);

  const selectedMembers = useMemo(
    () => (selected && data ? data.members.filter((m) => m.handoff_id === selected.id) : []),
    [selected, data],
  );
  const selectedItems = useMemo(
    () => (selected && data ? data.items.filter((i) => i.handoff_id === selected.id) : []),
    [selected, data],
  );
  const selectedQuestions = useMemo(
    () => (selected && data ? data.questions.filter((q) => q.handoff_id === selected.id) : []),
    [selected, data],
  );

  if (authState === "checking") {
    return (
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <p className="text-sm text-muted">Checking sign-in…</p>
      </main>
    );
  }

  if (authState === "signedOut" || !user) {
    return <AuthPanel onAuthenticated={readSession} />;
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0">
            <p className="text-base font-semibold tracking-tight">Baton</p>
            <p className="truncate text-xs text-muted">Role-change handoff checklist</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden max-w-40 truncate text-sm text-muted sm:inline">
              {user.name}
            </span>
            <button
              type="button"
              onClick={signOut}
              className="rounded-lg bg-surface px-3 py-1.5 text-sm font-medium text-foreground ring-1 ring-border transition-colors hover:bg-surface-muted"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {dataError && (
        <div className="mx-auto mt-4 w-full max-w-4xl px-4">
          <p
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"
          >
            <span>{dataError}</span>
            <button
              type="button"
              onClick={() => {
                setDataError(null);
                void refresh();
              }}
              className="font-medium underline underline-offset-4"
            >
              Try again
            </button>
          </p>
        </div>
      )}

      {!data ? (
        <main className="flex flex-1 items-center justify-center px-4 py-12">
          {!dataError && <p className="text-sm text-muted">Loading your handoffs…</p>}
        </main>
      ) : selected ? (
        <HandoffDetail
          user={user}
          handoff={selected}
          members={selectedMembers}
          items={selectedItems}
          questions={selectedQuestions}
          onBack={() => setSelectedId(null)}
          onAssignIncoming={(userId) => assignIncoming(selected.id, userId)}
          onAddItem={(title, notes, status) => addItem(selected.id, title, notes, status)}
          onUpdateStatus={updateStatus}
          onAsk={(itemId, body) => askQuestion(selected.id, itemId, body)}
          onAnswer={(questionId, answer) => answerQuestion(questionId, answer, user.id)}
        />
      ) : (
        <Dashboard
          user={user}
          data={data}
          onOpen={(id) => setSelectedId(id)}
          onCreate={createHandoff}
          onJoin={joinHandoff}
        />
      )}
    </div>
  );
}
