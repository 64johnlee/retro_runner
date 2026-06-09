import { useState } from "react";
import { Plus, Trash2, ArrowRight, Users, Calendar, ChevronRight, Hash, LogIn } from "lucide-react";
import type { Retro } from "../types";

interface Props {
  retros: Retro[];
  localUserIds: Record<string, string>; // retroId → participantId for this device
  onCreate: (name: string, hostName: string) => void;
  onOpen: (retroId: string, userId: string) => void;
  onJoin: (token: string) => void; // go to join flow by token
  onDelete: (id: string) => void;
}

const PHASE_LABELS: Record<string, string> = {
  notes: "Notes",
  grouping: "Grouping",
  voting: "Voting",
  discussion: "Discussion",
  complete: "Complete",
};

const PHASE_COLORS: Record<string, string> = {
  notes: "bg-amber-100 text-amber-700",
  grouping: "bg-blue-100 text-blue-700",
  voting: "bg-purple-100 text-purple-700",
  discussion: "bg-orange-100 text-orange-700",
  complete: "bg-emerald-100 text-emerald-700",
};

export function RetroList({ retros, localUserIds, onCreate, onOpen, onJoin, onDelete }: Props) {
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [retroName, setRetroName] = useState("");
  const [hostName, setHostName] = useState("");
  const [joinToken, setJoinToken] = useState("");
  const [joinError, setJoinError] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  function handleCreate() {
    if (!retroName.trim() || !hostName.trim()) return;
    onCreate(retroName.trim(), hostName.trim());
    setRetroName("");
    setHostName("");
    setShowCreate(false);
  }

  function handleJoinByCode() {
    const t = joinToken.trim().toUpperCase();
    if (!t) return;
    const exists = retros.find((r) => r.inviteToken === t);
    if (!exists) {
      setJoinError("No retro found with that code. Check the code and try again.");
      return;
    }
    setJoinToken("");
    setJoinError("");
    setShowJoin(false);
    onJoin(t);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-slate-900" style={{ fontSize: 22, fontWeight: 700 }}>
              Squad Retros
            </h1>
            <p className="text-slate-500 mt-0.5" style={{ fontSize: 13 }}>
              I Like · I Wish · I Wonder
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setShowJoin(true); setShowCreate(false); }}
              className="flex items-center gap-2 border border-slate-200 text-slate-600 px-4 py-2 rounded-lg hover:bg-slate-50 transition-colors"
              style={{ fontSize: 14, fontWeight: 500 }}
            >
              <LogIn size={15} />
              Join with code
            </button>
            <button
              onClick={() => { setShowCreate(true); setShowJoin(false); }}
              className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition-colors"
              style={{ fontSize: 14, fontWeight: 500 }}
            >
              <Plus size={16} />
              New Retro
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {retros.length === 0 && !showCreate && !showJoin && (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">🔄</div>
            <p className="text-slate-600 mb-6" style={{ fontSize: 16 }}>No retros yet. Create your first one!</p>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-lg hover:bg-slate-800 transition-colors mx-auto"
              style={{ fontSize: 14, fontWeight: 500 }}
            >
              <Plus size={16} />
              Create Retro
            </button>
          </div>
        )}

        {/* Join by code */}
        {showJoin && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 mb-6">
            <h2 className="text-slate-900 mb-1" style={{ fontSize: 17, fontWeight: 600 }}>Join a Retro</h2>
            <p className="text-slate-500 mb-5" style={{ fontSize: 13 }}>Enter the invite code shared by the host.</p>
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Hash size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  autoFocus
                  className={`w-full border rounded-lg pl-8 pr-3 py-2 text-slate-900 outline-none bg-white tracking-widest ${
                    joinError ? "border-red-300 focus:border-red-400" : "border-slate-200 focus:border-slate-400"
                  }`}
                  style={{ fontSize: 16, fontWeight: 600 }}
                  placeholder="XXXXXX"
                  maxLength={6}
                  value={joinToken}
                  onChange={(e) => { setJoinToken(e.target.value.toUpperCase()); setJoinError(""); }}
                  onKeyDown={(e) => e.key === "Enter" && handleJoinByCode()}
                />
              </div>
              <button
                onClick={handleJoinByCode}
                disabled={!joinToken.trim()}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                style={{ fontSize: 14, fontWeight: 500 }}
              >
                Join
              </button>
              <button
                onClick={() => { setShowJoin(false); setJoinToken(""); setJoinError(""); }}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
                style={{ fontSize: 14 }}
              >
                Cancel
              </button>
            </div>
            {joinError && (
              <p className="text-red-500 mt-2" style={{ fontSize: 12 }}>{joinError}</p>
            )}
          </div>
        )}

        {/* Create Form */}
        {showCreate && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 mb-6">
            <h2 className="text-slate-900 mb-5" style={{ fontSize: 17, fontWeight: 600 }}>New Retro</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-slate-700 mb-1.5" style={{ fontSize: 13, fontWeight: 500 }}>
                  Retro Name
                </label>
                <input
                  autoFocus
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-slate-900 outline-none focus:border-slate-400 bg-white"
                  style={{ fontSize: 14 }}
                  placeholder="Sprint 42 Retro"
                  value={retroName}
                  onChange={(e) => setRetroName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                />
              </div>
              <div>
                <label className="block text-slate-700 mb-1.5" style={{ fontSize: 13, fontWeight: 500 }}>
                  Your name (host)
                </label>
                <input
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-slate-900 outline-none focus:border-slate-400 bg-white"
                  style={{ fontSize: 14 }}
                  placeholder="Alex"
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                />
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <p className="text-slate-500" style={{ fontSize: 12 }}>
                  After creating, you'll get an <strong>invite code</strong> to share. Participants join using that code — no need to add them manually.
                </p>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
                style={{ fontSize: 14 }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={!retroName.trim() || !hostName.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                style={{ fontSize: 14, fontWeight: 500 }}
              >
                Create Retro
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* Retro List */}
        <div className="space-y-3">
          {retros.map((retro) => {
            const myUserId = localUserIds[retro.id];
            const myParticipant = myUserId
              ? retro.participants.find((p) => p.id === myUserId)
              : null;
            const hasJoined = !!myParticipant;

            return (
              <div
                key={retro.id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 hover:border-slate-300 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-slate-900 truncate" style={{ fontSize: 16, fontWeight: 600 }}>
                        {retro.name}
                      </h3>
                      <span className={`px-2 py-0.5 rounded-full shrink-0 ${PHASE_COLORS[retro.phase]}`} style={{ fontSize: 11, fontWeight: 600 }}>
                        {PHASE_LABELS[retro.phase]}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-slate-500" style={{ fontSize: 12 }}>
                      <span className="flex items-center gap-1.5">
                        <Calendar size={12} />
                        {new Date(retro.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Users size={12} />
                        {retro.participants.length} participant{retro.participants.length !== 1 ? "s" : ""}
                      </span>
                      <span>{retro.notes.length} notes</span>
                      <span className="flex items-center gap-1 font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600" style={{ fontSize: 11 }}>
                        <Hash size={10} />
                        {retro.inviteToken}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-3 flex-wrap">
                      {retro.participants.map((p) => (
                        <span
                          key={p.id}
                          className={`px-2 py-0.5 rounded-full border ${
                            p.id === myUserId
                              ? "bg-slate-900 text-white border-slate-900"
                              : p.isHost
                              ? "bg-slate-100 text-slate-700 border-slate-200"
                              : "bg-white text-slate-500 border-slate-200"
                          }`}
                          style={{ fontSize: 11 }}
                        >
                          {p.isHost ? "★ " : ""}{p.name}
                          {p.id === myUserId ? " (you)" : ""}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {deleteConfirm === retro.id ? (
                      <>
                        <button
                          onClick={() => setDeleteConfirm(null)}
                          className="px-3 py-1.5 text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                          style={{ fontSize: 12 }}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => { onDelete(retro.id); setDeleteConfirm(null); }}
                          className="px-3 py-1.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                          style={{ fontSize: 12 }}
                        >
                          Delete
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => setDeleteConfirm(retro.id)}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                        {hasJoined ? (
                          <button
                            onClick={() => onOpen(retro.id, myUserId!)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
                            style={{ fontSize: 13, fontWeight: 500 }}
                          >
                            Open
                            <ChevronRight size={14} />
                          </button>
                        ) : (
                          <button
                            onClick={() => onJoin(retro.inviteToken)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                            style={{ fontSize: 13, fontWeight: 500 }}
                          >
                            <LogIn size={14} />
                            Join
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
