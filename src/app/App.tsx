import { useState, useEffect } from "react";
import { useRetros } from "./useRetros";
import { RetroList } from "./components/RetroList";
import { RetroRoom } from "./components/RetroRoom";
import { JoinRetro } from "./components/JoinRetro";
import * as api from "./api";
import type { Retro } from "./types";

type View =
  | { kind: "list" }
  | { kind: "join"; token: string }
  | { kind: "retro"; retroId: string; currentUserId: string };

// Check both ?join=TOKEN (query param) and #join=TOKEN (hash) — query params are
// more reliable in iframe environments where hashes can be stripped.
function parseJoinToken(): string | null {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("join");
  if (fromQuery) return fromQuery.toUpperCase();
  const match = window.location.hash.match(/[#&]join=([A-Z0-9]+)/i);
  return match ? match[1].toUpperCase() : null;
}

const LOCAL_USER_KEY = "squad-retro-users";

function loadLocalUserIds(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_USER_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export default function App() {
  const {
    retros,
    loading,
    loadAll,
    getRetro,
    refreshRetro,
    createRetro,
    deleteRetro,
    joinRetro,
    addNote,
    updateNote,
    deleteNote,
    createGroup,
    createGroupsBatch,
    renameGroup,
    deleteGroup,
    assignNoteToGroup,
    addVote,
    removeVote,
    addActionItem,
    toggleActionItem,
    deleteActionItem,
    advancePhase,
    setDiscussionGroupIndex,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    markTimerDone,
    markParticipantDone,
    unmarkParticipantDone,
  } = useRetros();

  // Maps retroId → participantId for this device/browser session
  const [localUserIds, setLocalUserIds] = useState<Record<string, string>>(loadLocalUserIds);

  function saveLocalUserId(retroId: string, userId: string) {
    setLocalUserIds((prev) => {
      const next = { ...prev, [retroId]: userId };
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(next));
      return next;
    });
  }

  const [view, setView] = useState<View>(() => {
    const token = parseJoinToken();
    return token ? { kind: "join", token } : { kind: "list" };
  });

  const [joinRetroData, setJoinRetroData] = useState<Retro | null>(null);
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState("");

  // Load all retros on mount
  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // CMD+A / Ctrl+A fix for iframe environments that intercept it at the parent level
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "a") {
        const el = document.activeElement;
        if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
          e.preventDefault();
          el.select();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Consume and clear the join token from the URL after it's been read
  useEffect(() => {
    if (view.kind === "list") return;
    const url = new URL(window.location.href);
    url.searchParams.delete("join");
    url.hash = "";
    const clean = url.pathname + (url.searchParams.size > 0 ? "?" + url.searchParams.toString() : "");
    history.replaceState(null, "", clean);
  }, [view.kind]);

  // Listen for hash changes in case an invite link is opened in the same tab
  useEffect(() => {
    function onHashChange() {
      const token = parseJoinToken();
      if (token) setView({ kind: "join", token });
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // When entering join view, fetch the retro from the server by token
  useEffect(() => {
    if (view.kind !== "join") {
      setJoinRetroData(null);
      setJoinError("");
      return;
    }
    setJoinLoading(true);
    setJoinError("");
    api.getRetroByToken(view.token)
      .then((retro) => {
        if (retro) {
          setJoinRetroData(retro);
        } else {
          setJoinError("No retro found with that code.");
        }
      })
      .catch(() => setJoinError("Failed to connect. Please try again."))
      .finally(() => setJoinLoading(false));
  }, [view.kind === "join" ? view.token : null]);

  // Poll every 2 seconds when inside a retro room
  useEffect(() => {
    if (view.kind !== "retro") return;
    const { retroId } = view;
    const interval = setInterval(() => refreshRetro(retroId), 2000);
    return () => clearInterval(interval);
  }, [view.kind === "retro" ? view.retroId : null, refreshRetro]);

  // ---- LOADING ----
  if (loading && view.kind === "list") {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-700 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-slate-500" style={{ fontSize: 14 }}>Loading retros…</p>
        </div>
      </div>
    );
  }

  // ---- JOIN VIEW ----
  if (view.kind === "join") {
    if (joinLoading) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-700 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-slate-500" style={{ fontSize: 14 }}>Finding retro…</p>
          </div>
        </div>
      );
    }

    if (joinError || !joinRetroData) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="text-center">
            <div className="text-5xl mb-4">🔍</div>
            <p className="text-slate-700 mb-2" style={{ fontSize: 16, fontWeight: 600 }}>Retro not found</p>
            <p className="text-slate-500 mb-6" style={{ fontSize: 14 }}>
              {joinError || "That invite code didn't match any retro."}
            </p>
            <button
              onClick={() => setView({ kind: "list" })}
              className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
              style={{ fontSize: 14 }}
            >
              Go to Retros
            </button>
          </div>
        </div>
      );
    }

    return (
      <JoinRetro
        retro={joinRetroData}
        onJoin={async (name) => {
          const participant = await joinRetro(joinRetroData.id, name);
          if (participant) {
            saveLocalUserId(joinRetroData.id, participant.id);
            await refreshRetro(joinRetroData.id);
            setView({ kind: "retro", retroId: joinRetroData.id, currentUserId: participant.id });
          }
          return participant;
        }}
        onCancel={() => setView({ kind: "list" })}
      />
    );
  }

  // ---- RETRO ROOM ----
  if (view.kind === "retro") {
    const retro = getRetro(view.retroId);
    if (!retro) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-700 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-slate-500" style={{ fontSize: 14 }}>Loading retro…</p>
          </div>
        </div>
      );
    }

    const currentUser =
      retro.participants.find((p) => p.id === view.currentUserId) ??
      retro.participants[0];

    return (
      <RetroRoom
        retro={retro}
        currentUser={currentUser}
        onBack={() => setView({ kind: "list" })}
        actions={{
          addNote,
          updateNote,
          deleteNote,
          createGroup,
          createGroupsBatch,
          renameGroup,
          deleteGroup,
          assignNoteToGroup,
          addVote,
          removeVote,
          addActionItem,
          toggleActionItem,
          deleteActionItem,
          advancePhase,
          setDiscussionGroupIndex,
          startTimer,
          pauseTimer,
          resumeTimer,
          stopTimer,
          markTimerDone,
          markParticipantDone,
          unmarkParticipantDone,
        }}
      />
    );
  }

  // ---- LIST VIEW ----
  return (
    <RetroList
      retros={retros}
      localUserIds={localUserIds}
      onCreate={async (name, hostName) => {
        const retro = await createRetro(name, hostName);
        saveLocalUserId(retro.id, retro.participants[0].id);
        setView({ kind: "retro", retroId: retro.id, currentUserId: retro.participants[0].id });
      }}
      onOpen={(retroId, userId) => {
        refreshRetro(retroId);
        setView({ kind: "retro", retroId, currentUserId: userId });
      }}
      onJoin={(token) => setView({ kind: "join", token })}
      onDelete={deleteRetro}
    />
  );
}
