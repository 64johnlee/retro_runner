import { useState, useCallback, useEffect, useRef } from "react";
import type { Retro, Participant, Category, RetroPhase } from "./types";
import * as api from "./api";

// Coalesce bursts of rapid mutations (drag-drop, vote stacking, typing) into
// a single PUT. Trade-off: other clients see changes up to ~SYNC_DEBOUNCE_MS
// later than they otherwise would, on top of the 2s poll interval.
const SYNC_DEBOUNCE_MS = 500;

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function makeInviteToken() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

type Updater = (r: Retro) => Retro;

export function useRetros() {
  const [retros, setRetros] = useState<Retro[]>([]);
  const [loading, setLoading] = useState(true);

  // Per-retro queue of pending updaters. While anything is queued or in-flight,
  // refreshRetro will skip — and if a refresh races with a new mutation, the
  // queued updaters are replayed on top of the server snapshot before applying.
  const pendingRef = useRef<Map<string, Updater[]>>(new Map());
  const inFlightRef = useRef<Set<string>>(new Set());
  const latestRef = useRef<Map<string, Retro>>(new Map());
  // Bumped on every local mutation. Polling captures the value at GET start
  // and discards the response if the generation changed before it returned —
  // catches the race where a GET fired pre-mutation finishes post-mutation.
  const mutationGenRef = useRef<Map<string, number>>(new Map());
  // Per-retro debounce timer so rapid mutations coalesce into one PUT.
  const debounceRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  function setRetro(id: string, next: Retro) {
    latestRef.current.set(id, next);
    setRetros((prev) =>
      prev.some((r) => r.id === id)
        ? prev.map((r) => (r.id === id ? next : r))
        : [next, ...prev]
    );
  }

  const flushQueue = useCallback(async (id: string) => {
    if (inFlightRef.current.has(id)) return;
    if ((pendingRef.current.get(id)?.length ?? 0) === 0) return;
    inFlightRef.current.add(id);
    try {
      while ((pendingRef.current.get(id)?.length ?? 0) > 0) {
        const snapshot = latestRef.current.get(id);
        if (!snapshot) {
          pendingRef.current.set(id, []);
          break;
        }
        // Coalesce: one PUT carries the latest snapshot, which already reflects
        // every queued updater. Clear the queue for what we're about to send,
        // but anything appended during the await will trigger another loop.
        pendingRef.current.set(id, []);
        try {
          await api.updateRetroOnServer(snapshot);
        } catch (e) {
          console.log("Failed to sync retro to server:", e);
        }
      }
    } finally {
      inFlightRef.current.delete(id);
    }
  }, []);

  const scheduleFlush = useCallback(
    (id: string, immediate = false) => {
      const existing = debounceRef.current.get(id);
      if (existing) clearTimeout(existing);
      if (immediate) {
        debounceRef.current.delete(id);
        void flushQueue(id);
        return;
      }
      const timer = setTimeout(() => {
        debounceRef.current.delete(id);
        void flushQueue(id);
      }, SYNC_DEBOUNCE_MS);
      debounceRef.current.set(id, timer);
    },
    [flushQueue]
  );

  // Force-flush any debounced mutations before the tab is hidden/closed so
  // pending edits aren't lost.
  useEffect(() => {
    const flushAll = () => {
      debounceRef.current.forEach((timer, id) => {
        clearTimeout(timer);
        debounceRef.current.delete(id);
        void flushQueue(id);
      });
    };
    const onVis = () => {
      if (document.visibilityState === "hidden") flushAll();
    };
    window.addEventListener("pagehide", flushAll);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", flushAll);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [flushQueue]);

  const loadAll = useCallback(async () => {
    try {
      const all = await api.listRetros();
      all.forEach((r) => latestRef.current.set(r.id, r));
      setRetros(all);
    } catch (e) {
      console.log("Failed to load retros:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  // Optimistically update local state and queue a server sync. Every mutation
  // bumps `version` on the retro so polling can detect stale GET responses
  // (e.g. caused by replica lag between PUT and the next GET).
  const updateRetro = useCallback(
    (id: string, updater: Updater) => {
      setRetros((prev) => {
        const current = prev.find((r) => r.id === id);
        if (!current) return prev;
        const applied = updater(current);
        const next = { ...applied, version: (current.version ?? 0) + 1 };
        latestRef.current.set(id, next);
        return prev.map((r) => (r.id === id ? next : r));
      });
      const queue = pendingRef.current.get(id) ?? [];
      queue.push(updater);
      pendingRef.current.set(id, queue);
      mutationGenRef.current.set(id, (mutationGenRef.current.get(id) ?? 0) + 1);
      scheduleFlush(id);
    },
    [scheduleFlush]
  );

  const refreshRetro = useCallback(async (id: string) => {
    // Skip polling while local mutations are unflushed.
    if (inFlightRef.current.has(id) || (pendingRef.current.get(id)?.length ?? 0) > 0) {
      return;
    }
    const genAtStart = mutationGenRef.current.get(id) ?? 0;
    const fresh = await api.getRetro(id);
    if (!fresh) return;
    // Discard if a mutation happened during the fetch (would clobber pending state).
    if (
      inFlightRef.current.has(id) ||
      (pendingRef.current.get(id)?.length ?? 0) > 0 ||
      (mutationGenRef.current.get(id) ?? 0) !== genAtStart
    ) {
      return;
    }
    // Discard if the server response is older than what we already have locally.
    // This catches replica lag where a GET issued after a successful PUT can
    // briefly read pre-write state from a stale replica — the prior symptom of
    // actions visibly reverting a moment after taking them.
    const localVersion = latestRef.current.get(id)?.version ?? 0;
    const freshVersion = fresh.version ?? 0;
    if (freshVersion < localVersion) return;
    setRetro(id, fresh);
  }, []);

  const createRetro = useCallback(
    async (name: string, hostName: string): Promise<Retro> => {
      const hostId = uid();
      const retro: Retro = {
        id: uid(),
        name,
        inviteToken: makeInviteToken(),
        createdAt: new Date().toISOString(),
        phase: "notes",
        participants: [{ id: hostId, name: hostName, isHost: true }],
        notes: [],
        groups: [],
        votes: [],
        actionItems: [],
        discussionGroupIndex: 0,
        timer: null,
        doneParticipantIds: [],
      };
      latestRef.current.set(retro.id, retro);
      setRetros((prev) => [retro, ...prev]);
      await api.createRetroOnServer(retro);
      return retro;
    },
    []
  );

  const deleteRetro = useCallback((id: string) => {
    latestRef.current.delete(id);
    pendingRef.current.delete(id);
    setRetros((prev) => prev.filter((r) => r.id !== id));
    api.deleteRetroOnServer(id).catch((e) => console.log("Failed to delete retro:", e));
  }, []);

  const joinRetro = useCallback(
    async (retroId: string, name: string): Promise<Participant | null> => {
      const fresh = await api.getRetro(retroId);
      if (!fresh) return null;
      const participant: Participant = { id: uid(), name: name.trim(), isHost: false };
      const updated = {
        ...fresh,
        participants: [...fresh.participants, participant],
        version: (fresh.version ?? 0) + 1,
      };
      await api.updateRetroOnServer(updated);
      setRetro(retroId, updated);
      return participant;
    },
    []
  );

  const getRetro = useCallback(
    (id: string) => retros.find((r) => r.id === id),
    [retros]
  );

  // --- Note operations ---
  const addNote = useCallback(
    (
      retroId: string,
      text: string,
      category: Category,
      authorId: string,
      anonymize?: boolean
    ) => {
      updateRetro(retroId, (r) => ({
        ...r,
        notes: [...r.notes, { id: uid(), text, category, authorId, anonymize: !!anonymize }],
      }));
    },
    [updateRetro]
  );

  const updateNote = useCallback(
    (retroId: string, noteId: string, patch: { text?: string; anonymize?: boolean }) => {
      updateRetro(retroId, (r) => ({
        ...r,
        notes: r.notes.map((n) => (n.id === noteId ? { ...n, ...patch } : n)),
      }));
    },
    [updateRetro]
  );

  const deleteNote = useCallback(
    (retroId: string, noteId: string) => {
      updateRetro(retroId, (r) => ({ ...r, notes: r.notes.filter((n) => n.id !== noteId) }));
    },
    [updateRetro]
  );

  // --- Group operations ---
  const createGroup = useCallback(
    (retroId: string, title: string) => {
      const id = uid();
      updateRetro(retroId, (r) => ({ ...r, groups: [...r.groups, { id, title }] }));
      return id;
    },
    [updateRetro]
  );

  const createGroupsBatch = useCallback(
    (retroId: string, titles: string[]) => {
      updateRetro(retroId, (r) => ({
        ...r,
        groups: [...r.groups, ...titles.map((title) => ({ id: uid(), title }))],
      }));
    },
    [updateRetro]
  );

  const renameGroup = useCallback(
    (retroId: string, groupId: string, title: string) => {
      updateRetro(retroId, (r) => ({
        ...r,
        groups: r.groups.map((g) => (g.id === groupId ? { ...g, title } : g)),
      }));
    },
    [updateRetro]
  );

  const deleteGroup = useCallback(
    (retroId: string, groupId: string) => {
      updateRetro(retroId, (r) => ({
        ...r,
        groups: r.groups.filter((g) => g.id !== groupId),
        notes: r.notes.map((n) => (n.groupId === groupId ? { ...n, groupId: undefined } : n)),
        votes: r.votes.filter((v) => v.groupId !== groupId),
        actionItems: r.actionItems.filter((a) => a.groupId !== groupId),
      }));
    },
    [updateRetro]
  );

  const assignNoteToGroup = useCallback(
    (retroId: string, noteId: string, groupId: string | undefined) => {
      updateRetro(retroId, (r) => ({
        ...r,
        notes: r.notes.map((n) => (n.id === noteId ? { ...n, groupId } : n)),
      }));
    },
    [updateRetro]
  );

  // --- Vote operations ---
  const addVote = useCallback(
    (retroId: string, userId: string, groupId: string) => {
      updateRetro(retroId, (r) => {
        if (r.votes.filter((v) => v.userId === userId).length >= 5) return r;
        return { ...r, votes: [...r.votes, { userId, groupId }] };
      });
    },
    [updateRetro]
  );

  const removeVote = useCallback(
    (retroId: string, userId: string, groupId: string) => {
      updateRetro(retroId, (r) => {
        const idx = r.votes.findLastIndex((v) => v.userId === userId && v.groupId === groupId);
        if (idx === -1) return r;
        const next = [...r.votes];
        next.splice(idx, 1);
        return { ...r, votes: next };
      });
    },
    [updateRetro]
  );

  // --- Action item operations ---
  const addActionItem = useCallback(
    (retroId: string, groupId: string, text: string) => {
      updateRetro(retroId, (r) => ({
        ...r,
        actionItems: [...r.actionItems, { id: uid(), text, groupId, done: false }],
      }));
    },
    [updateRetro]
  );

  const toggleActionItem = useCallback(
    (retroId: string, actionItemId: string) => {
      updateRetro(retroId, (r) => ({
        ...r,
        actionItems: r.actionItems.map((a) =>
          a.id === actionItemId ? { ...a, done: !a.done } : a
        ),
      }));
    },
    [updateRetro]
  );

  const deleteActionItem = useCallback(
    (retroId: string, actionItemId: string) => {
      updateRetro(retroId, (r) => ({
        ...r,
        actionItems: r.actionItems.filter((a) => a.id !== actionItemId),
      }));
    },
    [updateRetro]
  );

  // --- Phase ---
  const advancePhase = useCallback(
    (retroId: string) => {
      const phaseOrder: RetroPhase[] = ["notes", "grouping", "voting", "discussion", "complete"];
      updateRetro(retroId, (r) => {
        const idx = phaseOrder.indexOf(r.phase);
        return {
          ...r,
          phase: phaseOrder[Math.min(idx + 1, phaseOrder.length - 1)],
          timer: null,
          doneParticipantIds: [],
        };
      });
    },
    [updateRetro]
  );

  const setDiscussionGroupIndex = useCallback(
    (retroId: string, index: number) => {
      updateRetro(retroId, (r) => ({ ...r, discussionGroupIndex: index }));
    },
    [updateRetro]
  );

  // --- Timer ---
  const startTimer = useCallback(
    (retroId: string, durationSeconds: number) => {
      updateRetro(retroId, (r) => ({
        ...r,
        timer: { durationSeconds, startedAt: Date.now(), elapsedBeforePause: 0, status: "running" },
      }));
    },
    [updateRetro]
  );

  const pauseTimer = useCallback(
    (retroId: string) => {
      updateRetro(retroId, (r) => {
        if (!r.timer || r.timer.status !== "running") return r;
        const elapsed =
          r.timer.elapsedBeforePause + (Date.now() - (r.timer.startedAt ?? Date.now())) / 1000;
        return { ...r, timer: { ...r.timer, elapsedBeforePause: elapsed, startedAt: null, status: "paused" } };
      });
    },
    [updateRetro]
  );

  const resumeTimer = useCallback(
    (retroId: string) => {
      updateRetro(retroId, (r) => {
        if (!r.timer || r.timer.status !== "paused") return r;
        return { ...r, timer: { ...r.timer, startedAt: Date.now(), status: "running" } };
      });
    },
    [updateRetro]
  );

  const stopTimer = useCallback(
    (retroId: string) => {
      updateRetro(retroId, (r) => ({ ...r, timer: null, doneParticipantIds: [] }));
    },
    [updateRetro]
  );

  const markTimerDone = useCallback(
    (retroId: string) => {
      updateRetro(retroId, (r) => {
        if (!r.timer) return r;
        return { ...r, timer: { ...r.timer, status: "done" } };
      });
    },
    [updateRetro]
  );

  // --- Done participants ---
  const markParticipantDone = useCallback(
    (retroId: string, userId: string) => {
      updateRetro(retroId, (r) => {
        if (r.doneParticipantIds.includes(userId)) return r;
        return { ...r, doneParticipantIds: [...r.doneParticipantIds, userId] };
      });
    },
    [updateRetro]
  );

  const unmarkParticipantDone = useCallback(
    (retroId: string, userId: string) => {
      updateRetro(retroId, (r) => ({
        ...r,
        doneParticipantIds: r.doneParticipantIds.filter((id) => id !== userId),
      }));
    },
    [updateRetro]
  );

  return {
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
  };
}
