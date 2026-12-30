"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AuthPanel from "./AuthPanel";
import Dashboard from "./Dashboard";
import TeamRadar from "./TeamRadar";
import { getBackend } from "@/lib/backend";
import { claimDutyErrorMessage, describeClaimDutyError, describeDataError } from "@/lib/radar";
import type {
  RadarData,
  RadarTask,
  RadarTeamCard,
  SessionUser,
} from "@/lib/types";

type AuthState = "checking" | "signedOut" | "signedIn";
type MutationResult = { error: string | null; id: number | null };
type QuestionSet = [string, string, string];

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

export default function RadarApp() {
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [teams, setTeams] = useState<RadarTeamCard[] | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [radar, setRadar] = useState<RadarData | null>(null);
  const [radarLoading, setRadarLoading] = useState(false);
  const [boardNotice, setBoardNotice] = useState<string | null>(null);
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

  const refreshTeams = useCallback(async () => {
    const epoch = authEpoch.current;
    try {
      const { data, error } = await getBackend().rpc("my_radar");
      if (epoch !== authEpoch.current) return;
      if (error) {
        setDataError(describeDataError(error, "Couldn't load your teams. Try again."));
        return;
      }
      setDataError(null);
      setTeams(Array.isArray(data) ? (data as RadarTeamCard[]) : []);
    } catch {
      if (epoch !== authEpoch.current) return;
      setDataError(NETWORK_ERROR);
    }
  }, []);

  const refreshRadar = useCallback(async (teamId: number) => {
    const epoch = authEpoch.current;
    // Any radar refresh clears a board notice; a failed board action sets its
    // message after its own refresh, so that message survives until the next one.
    setBoardNotice(null);
    setRadarLoading(true);
    try {
      const { data, error } = await getBackend().rpc("team_radar", { p_team_id: teamId });
      if (epoch !== authEpoch.current) return;
      if (error) {
        setDataError(describeDataError(error, "Couldn't load this team's radar. Try again."));
        return;
      }
      setDataError(null);
      setRadar(data && typeof data === "object" ? (data as RadarData) : null);
    } catch {
      if (epoch !== authEpoch.current) return;
      setDataError(NETWORK_ERROR);
    } finally {
      if (epoch === authEpoch.current) setRadarLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authState !== "signedIn") return;
    void Promise.resolve().then(refreshTeams);
  }, [authState, refreshTeams]);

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
    setTeams(null);
    setRadar(null);
    setSelectedId(null);
    setDataError(null);
    setBoardNotice(null);
    setAuthState("signedOut");
  };

  const openTeam = useCallback(
    (teamId: number) => {
      setSelectedId(teamId);
      setRadar(null);
      void refreshRadar(teamId);
    },
    [refreshRadar],
  );

  const backToTeams = () => {
    setSelectedId(null);
    setRadar(null);
    void refreshTeams();
  };

  const createTeam = async (name: string, description: string): Promise<MutationResult> => {
    try {
      const { data: created, error } = await getBackend().rpc("create_team", {
        name,
        description,
      });
      if (error) {
        return {
          error: describeDataError(error, "Couldn't create the team. Try again."),
          id: null,
        };
      }
      await refreshTeams();
      const id = typeof created === "number" ? created : Number(created);
      return { error: null, id: Number.isFinite(id) ? id : null };
    } catch {
      return { error: NETWORK_ERROR, id: null };
    }
  };

  const joinTeam = async (code: string): Promise<MutationResult> => {
    try {
      const { data: joined, error } = await getBackend().rpc("join_team", { code });
      if (error) {
        return {
          error: describeDataError(error, "Couldn't join that team. Try again."),
          id: null,
        };
      }
      await refreshTeams();
      const id = typeof joined === "number" ? joined : Number(joined);
      return { error: null, id: Number.isFinite(id) ? id : null };
    } catch {
      return { error: NETWORK_ERROR, id: null };
    }
  };

  const addTask = async (title: string, notes: string): Promise<string | null> => {
    if (!radar) return "Open a team first.";
    try {
      const { error } = await getBackend()
        .from("tasks")
        .insert({ team_id: radar.team.id, title, notes })
        .select("id");
      if (error) {
        return describeDataError(error, "Couldn't add the critical duty. Try again.");
      }
      await refreshRadar(radar.team.id);
      void refreshTeams();
      return null;
    } catch {
      return NETWORK_ERROR;
    }
  };

  const saveCheck = async (
    taskId: number,
    questions: QuestionSet,
    source: "manual" | "bedrock",
  ): Promise<string | null> => {
    if (!radar) return "Open a team first.";
    try {
      const { error } = await getBackend()
        .from("shadow_checks")
        .insert({
          task_id: taskId,
          team_id: radar.team.id,
          question_1: questions[0],
          question_2: questions[1],
          question_3: questions[2],
          source,
        })
        .select("id");
      if (error) {
        return describeDataError(error, "Couldn't save the shadow check. Try again.");
      }
      await refreshRadar(radar.team.id);
      return null;
    } catch {
      return NETWORK_ERROR;
    }
  };

  const updateCheck = async (
    checkId: number,
    questions: QuestionSet,
    source: "manual" | "bedrock",
  ): Promise<string | null> => {
    if (!radar) return "Open a team first.";
    try {
      const { data: updated, error } = await getBackend()
        .from("shadow_checks")
        .update({
          question_1: questions[0],
          question_2: questions[1],
          question_3: questions[2],
          source,
          updated_at: new Date().toISOString(),
        })
        .eq("id", checkId)
        .select("id");
      if (error) {
        return describeDataError(error, "Couldn't update the shadow check. Try again.");
      }
      if (!updated || updated.length === 0) {
        return "Only the task's owner can change its shadow check.";
      }
      await refreshRadar(radar.team.id);
      return null;
    } catch {
      return NETWORK_ERROR;
    }
  };

  const submitAttempt = async (task: RadarTask, answers: QuestionSet): Promise<string | null> => {
    if (!radar || !user) return "Open a team first.";
    if (!task.check) return "This task has no shadow check yet.";
    try {
      const backend = getBackend();
      const failed = task.attempts.find(
        (attempt) => attempt.peer_id === user.id && attempt.result === "failed",
      );
      if (failed) {
        // A failed attempt keeps its row and goes back to pending with the new
        // answers, so the team sees one attempt per peer and its history.
        const { data: updated, error } = await backend
          .from("attempts")
          .update({
            answer_1: answers[0],
            answer_2: answers[1],
            answer_3: answers[2],
            result: "pending",
            reviewed_by: null,
            reviewed_at: null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", failed.id)
          .select("id");
        if (error) {
          return describeDataError(error, "Couldn't send your answers. Try again.");
        }
        if (!updated || updated.length === 0) {
          return "That attempt can't be changed now.";
        }
        await refreshRadar(radar.team.id);
        return null;
      }
      const { error } = await backend
        .from("attempts")
        .insert({
          check_id: task.check.id,
          task_id: task.id,
          team_id: radar.team.id,
          answer_1: answers[0],
          answer_2: answers[1],
          answer_3: answers[2],
        })
        .select("id");
      if (error) {
        return describeDataError(error, "Couldn't send your answers. Try again.");
      }
      await refreshRadar(radar.team.id);
      return null;
    } catch {
      return NETWORK_ERROR;
    }
  };

  const reviewAttempt = async (
    attemptId: number,
    result: "passed" | "failed",
  ): Promise<string | null> => {
    if (!radar || !user) return "Open a team first.";
    try {
      const now = new Date().toISOString();
      // The database stamps reviewed_at, so a browser clock cannot move a pass
      // into or out of the sprint baseline.
      const { data: updated, error } = await getBackend()
        .from("attempts")
        .update({
          result,
          reviewed_by: user.id,
          updated_at: now,
        })
        .eq("id", attemptId)
        .select("id");
      if (error) {
        return describeDataError(error, "Couldn't record the review. Try again.");
      }
      if (!updated || updated.length === 0) {
        return "Only the task's owner or the team owner can review this attempt.";
      }
      await refreshRadar(radar.team.id);
      void refreshTeams();
      return null;
    } catch {
      return NETWORK_ERROR;
    }
  };

  const claimDuty = async (taskId: number): Promise<string | null> => {
    if (!radar) return "Open a team first.";
    try {
      const { data, error } = await getBackend().rpc("claim_duty", { p_task_id: taskId });
      if (error) {
        // A deleted duty is gone from the board, so reload it as well.
        if (error.code === "P0002") {
          await refreshRadar(radar.team.id);
        }
        return describeClaimDutyError(error);
      }
      // Refresh whether the insert won or the duty already had a live lock,
      // so a stale board or a second tab shows the holder that is on it now.
      await refreshRadar(radar.team.id);
      return claimDutyErrorMessage(data);
    } catch {
      return NETWORK_ERROR;
    }
  };

  const releaseDuty = async (taskId: number): Promise<string | null> => {
    if (!radar) return "Open a team first.";
    try {
      const { data, error } = await getBackend().rpc("release_duty", { p_task_id: taskId });
      if (error) {
        return describeDataError(error, "Couldn't release that lock. Try again.");
      }
      if (data !== true) {
        // Another tab may have released or passed the duty; reload so the card
        // reflects the lock that is gone.
        await refreshRadar(radar.team.id);
        return "That duty is not locked any more.";
      }
      await refreshRadar(radar.team.id);
      return null;
    } catch {
      return NETWORK_ERROR;
    }
  };

  const startSprint = async (): Promise<string | null> => {
    if (!radar) return "Open a team first.";
    try {
      const { error } = await getBackend().rpc("start_sprint", { p_team_id: radar.team.id });
      if (error) {
        return describeDataError(error, "Couldn't start the sprint. Try again.");
      }
      await refreshRadar(radar.team.id);
      return null;
    } catch {
      return NETWORK_ERROR;
    }
  };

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
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0">
            <p className="text-base font-semibold tracking-tight">Bus Factor Radar</p>
            <p className="truncate text-xs text-muted">
              Find the tasks only one person can do
            </p>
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
        <div className="mx-auto mt-4 w-full max-w-5xl px-4">
          <p
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"
          >
            <span>{dataError}</span>
            <button
              type="button"
              onClick={() => {
                setDataError(null);
                if (selectedId !== null) void refreshRadar(selectedId);
                else void refreshTeams();
              }}
              className="font-medium underline underline-offset-4"
            >
              Try again
            </button>
          </p>
        </div>
      )}

      {selectedId !== null ? (
        radar ? (
          <TeamRadar
            user={user}
            radar={radar}
            onBack={backToTeams}
            onAddTask={addTask}
            onSaveCheck={saveCheck}
            onUpdateCheck={updateCheck}
            onSubmitAttempt={submitAttempt}
            onReview={reviewAttempt}
            onRefresh={async () => {
              if (radar) await refreshRadar(radar.team.id);
            }}
            onClaimDuty={claimDuty}
            onReleaseDuty={releaseDuty}
            onStartSprint={startSprint}
            notice={boardNotice}
            onNotice={setBoardNotice}
          />
        ) : (
          <main className="flex flex-1 items-center justify-center px-4 py-12">
            {radarLoading && <p className="text-sm text-muted">Loading the radar…</p>}
          </main>
        )
      ) : teams === null ? (
        <main className="flex flex-1 items-center justify-center px-4 py-12">
          {!dataError && <p className="text-sm text-muted">Loading your teams…</p>}
        </main>
      ) : (
        <Dashboard
          user={user}
          teams={teams}
          onOpen={openTeam}
          onCreate={createTeam}
          onJoin={joinTeam}
        />
      )}
    </div>
  );
}
