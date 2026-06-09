import { useState, useEffect } from "react";
import { ArrowLeft, Users, Link2, Check, Crown } from "lucide-react";
import type { Retro, Participant } from "../types";
import { NotesPhase } from "./phases/NotesPhase";
import { GroupingPhase } from "./phases/GroupingPhase";
import { VotingPhase } from "./phases/VotingPhase";
import { DiscussionPhase } from "./phases/DiscussionPhase";
import { CompletePhase } from "./phases/CompletePhase";
import { Timer } from "./Timer";

interface RetroActions {
  addNote: (retroId: string, text: string, category: any, authorId: string, anonymize?: boolean) => void;
  updateNote: (retroId: string, noteId: string, patch: { text?: string; anonymize?: boolean }) => void;
  deleteNote: (retroId: string, noteId: string) => void;
  createGroup: (retroId: string, title: string) => void;
  createGroupsBatch: (retroId: string, titles: string[]) => void;
  renameGroup: (retroId: string, groupId: string, title: string) => void;
  deleteGroup: (retroId: string, groupId: string) => void;
  assignNoteToGroup: (retroId: string, noteId: string, groupId: string | undefined) => void;
  addVote: (retroId: string, userId: string, groupId: string) => void;
  removeVote: (retroId: string, userId: string, groupId: string) => void;
  addActionItem: (retroId: string, groupId: string, text: string) => void;
  toggleActionItem: (retroId: string, id: string) => void;
  deleteActionItem: (retroId: string, id: string) => void;
  advancePhase: (retroId: string) => void;
  setDiscussionGroupIndex: (retroId: string, i: number) => void;
  startTimer: (retroId: string, durationSeconds: number) => void;
  pauseTimer: (retroId: string) => void;
  resumeTimer: (retroId: string) => void;
  stopTimer: (retroId: string) => void;
  markTimerDone: (retroId: string) => void;
  markParticipantDone: (retroId: string, userId: string) => void;
  unmarkParticipantDone: (retroId: string, userId: string) => void;
}

const PHASE_LABELS: Record<string, string> = {
  notes: "Notes",
  grouping: "Grouping",
  voting: "Voting",
  discussion: "Discussion",
  complete: "Complete",
};

const PHASE_STEPS = ["notes", "grouping", "voting", "discussion", "complete"];

interface Props {
  retro: Retro;
  currentUser: Participant;
  onBack: () => void;
  actions: RetroActions;
}

export function RetroRoom({ retro, currentUser, onBack, actions }: Props) {
  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const isHost = currentUser.isHost;
  const phaseIdx = PHASE_STEPS.indexOf(retro.phase);

  // Auto-mark timer done when it reaches zero
  useEffect(() => {
    if (!retro.timer || retro.timer.status !== "running") return;
    const timer = retro.timer;
    const elapsed =
      timer.elapsedBeforePause +
      (timer.startedAt != null ? (Date.now() - timer.startedAt) / 1000 : 0);
    const remaining = Math.max(0, timer.durationSeconds - elapsed);
    if (remaining <= 0) {
      actions.markTimerDone(retro.id);
      return;
    }
    const timeout = setTimeout(() => actions.markTimerDone(retro.id), remaining * 1000);
    return () => clearTimeout(timeout);
  }, [retro.timer?.status, retro.timer?.startedAt]);

  function copyInviteLink() {
    // Use ?join=TOKEN query param — more reliable than hash in iframe environments
    const base = window.location.href.split("#")[0].split("?")[0];
    const link = `${base}?join=${retro.inviteToken}`;
    try {
      const el = document.createElement("textarea");
      el.value = link;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    } catch {
      // silent — code is still visible in the button label
    }
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  }

  return (
    <div className="h-screen flex flex-col bg-slate-50">
      {/* Top bar */}
      <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center gap-3 shrink-0">
        <button
          onClick={onBack}
          className="p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
        >
          <ArrowLeft size={18} />
        </button>

        <div className="min-w-0 shrink-0">
          <h1 className="text-slate-900 truncate" style={{ fontSize: 14, fontWeight: 600 }}>
            {retro.name}
          </h1>
        </div>

        {/* Invite code / copy link */}
        <button
          onClick={copyInviteLink}
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors shrink-0 ${
            linkCopied
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : "bg-white border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-700"
          }`}
          style={{ fontSize: 11, fontWeight: 500 }}
        >
          {linkCopied ? <Check size={12} /> : <Link2 size={12} />}
          {linkCopied ? "Link copied!" : `Invite: ${retro.inviteToken}`}
        </button>

        {/* Phase progress */}
        <div className="hidden md:flex items-center gap-1 flex-1 justify-center">
          {PHASE_STEPS.filter((p) => p !== "complete").map((phase, i) => {
            const isActive = phase === retro.phase;
            const isDone = i < phaseIdx;
            return (
              <div key={phase} className="flex items-center gap-1">
                <div
                  className={`px-2.5 py-1 rounded-full transition-all ${
                    isActive ? "bg-slate-900 text-white" : isDone ? "bg-slate-200 text-slate-500" : "text-slate-300"
                  }`}
                  style={{ fontSize: 11, fontWeight: isActive ? 600 : 400 }}
                >
                  {PHASE_LABELS[phase]}
                </div>
                {i < 3 && <div className={`w-4 h-px ${isDone ? "bg-slate-300" : "bg-slate-200"}`} />}
              </div>
            );
          })}
        </div>

        {/* Participants panel */}
        <div className="relative ml-auto shrink-0">
          <button
            onClick={() => setParticipantsOpen((o) => !o)}
            className="flex items-center gap-2 px-3 py-1.5 border border-slate-200 rounded-lg bg-white hover:border-slate-300 transition-colors"
            style={{ fontSize: 13 }}
          >
            <Users size={14} className="text-slate-500" />
            <span className="text-slate-700 font-medium">{currentUser.name}</span>
            {currentUser.isHost && (
              <Crown size={11} className="text-amber-500" />
            )}
            <span className="text-slate-400 text-xs">{retro.participants.length}</span>
          </button>

          {participantsOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setParticipantsOpen(false)} />
              <div className="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg py-2 z-20 min-w-[200px]">
                <p className="px-3 pb-1.5 text-slate-400 border-b border-slate-100" style={{ fontSize: 11, fontWeight: 600 }}>
                  PARTICIPANTS
                </p>
                {retro.participants.map((p) => {
                  const isYou = p.id === currentUser.id;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-2.5 px-3 py-2"
                    >
                      <div className={`w-2 h-2 rounded-full shrink-0 ${isYou ? "bg-slate-800" : "bg-slate-300"}`} />
                      <span className={isYou ? "text-slate-900 font-medium" : "text-slate-600"} style={{ fontSize: 13 }}>
                        {p.name}
                      </span>
                      <div className="ml-auto flex items-center gap-1">
                        {p.isHost && <Crown size={11} className="text-amber-500" />}
                        {isYou && (
                          <span className="text-slate-400" style={{ fontSize: 10 }}>you</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Timer bar */}
      {retro.phase !== "complete" && (
        <div className="bg-white border-b border-slate-100 px-4 py-2 shrink-0">
          <Timer
            retro={retro}
            currentUser={currentUser}
            isHost={isHost}
            onStart={(d) => actions.startTimer(retro.id, d)}
            onPause={() => actions.pauseTimer(retro.id)}
            onResume={() => actions.resumeTimer(retro.id)}
            onStop={() => actions.stopTimer(retro.id)}
            onMarkDone={(userId) => actions.markParticipantDone(retro.id, userId)}
            onUnmarkDone={(userId) => actions.unmarkParticipantDone(retro.id, userId)}
          />
        </div>
      )}

      {/* Phase content */}
      {retro.phase === "notes" && (
        <NotesPhase
          retro={retro}
          currentUser={currentUser}
          isHost={isHost}
          onAddNote={(text, category, anonymize) =>
            actions.addNote(retro.id, text, category, currentUser.id, anonymize)
          }
          onUpdateNote={(noteId, patch) => actions.updateNote(retro.id, noteId, patch)}
          onDeleteNote={(noteId) => actions.deleteNote(retro.id, noteId)}
          onAdvance={() => actions.advancePhase(retro.id)}
        />
      )}
      {retro.phase === "grouping" && (
        <GroupingPhase
          retro={retro}
          currentUser={currentUser}
          isHost={isHost}
          onAssignNote={(noteId, groupId) => actions.assignNoteToGroup(retro.id, noteId, groupId)}
          onCreateGroup={(title) => actions.createGroup(retro.id, title)}
          onCreateGroupsBatch={(titles) => actions.createGroupsBatch(retro.id, titles)}
          onRenameGroup={(groupId, title) => actions.renameGroup(retro.id, groupId, title)}
          onDeleteGroup={(groupId) => actions.deleteGroup(retro.id, groupId)}
          onAdvance={() => actions.advancePhase(retro.id)}
        />
      )}
      {retro.phase === "voting" && (
        <VotingPhase
          retro={retro}
          currentUser={currentUser}
          isHost={isHost}
          onAddVote={(groupId) => actions.addVote(retro.id, currentUser.id, groupId)}
          onRemoveVote={(groupId) => actions.removeVote(retro.id, currentUser.id, groupId)}
          onAdvance={() => actions.advancePhase(retro.id)}
        />
      )}
      {retro.phase === "discussion" && (
        <DiscussionPhase
          retro={retro}
          currentUser={currentUser}
          isHost={isHost}
          onAddActionItem={(groupId, text) => actions.addActionItem(retro.id, groupId, text)}
          onToggleActionItem={(id) => actions.toggleActionItem(retro.id, id)}
          onDeleteActionItem={(id) => actions.deleteActionItem(retro.id, id)}
          onSetGroupIndex={(i) => actions.setDiscussionGroupIndex(retro.id, i)}
          onAdvance={() => actions.advancePhase(retro.id)}
        />
      )}
      {retro.phase === "complete" && (
        <CompletePhase retro={retro} onBack={onBack} />
      )}
    </div>
  );
}
