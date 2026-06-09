import { useState } from "react";
import { CheckSquare, Square, Plus, Trash2, ChevronLeft, ChevronRight, ChevronUp, CheckCircle2 } from "lucide-react";
import type { Retro, Participant } from "../../types";
import { CATEGORY_META } from "../../types";
import { getDisplayGroups, getNotesForGroup } from "../../displayGroups";

interface Props {
  retro: Retro;
  currentUser: Participant;
  isHost: boolean;
  onAddActionItem: (groupId: string, text: string) => void;
  onToggleActionItem: (id: string) => void;
  onDeleteActionItem: (id: string) => void;
  onSetGroupIndex: (i: number) => void;
  onAdvance: () => void;
}

export function DiscussionPhase({
  retro,
  currentUser,
  isHost,
  onAddActionItem,
  onToggleActionItem,
  onDeleteActionItem,
  onSetGroupIndex,
  onAdvance,
}: Props) {
  const [newAction, setNewAction] = useState("");

  function getGroupVoteCount(groupId: string) {
    return retro.votes.filter((v) => v.groupId === groupId).length;
  }

  const sortedGroups = [...getDisplayGroups(retro)].sort(
    (a, b) => getGroupVoteCount(b.id) - getGroupVoteCount(a.id)
  );

  const currentIdx = retro.discussionGroupIndex;
  const currentGroup = sortedGroups[currentIdx];

  if (!currentGroup) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="text-center">
          <CheckCircle2 size={48} className="mx-auto mb-4 text-emerald-400" />
          <p className="text-slate-700 mb-2" style={{ fontSize: 18, fontWeight: 600 }}>
            All groups discussed!
          </p>
          <p className="text-slate-400 mb-6" style={{ fontSize: 14 }}>
            Great retro. Ready to wrap up?
          </p>
          {isHost && (
            <button
              onClick={onAdvance}
              className="px-5 py-2.5 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
              style={{ fontSize: 14, fontWeight: 500 }}
            >
              Finish Retro
            </button>
          )}
        </div>
      </div>
    );
  }

  const groupNotes = getNotesForGroup(retro, currentGroup.id);
  const groupActions = retro.actionItems.filter((a) => a.groupId === currentGroup.id);
  const participantMap = Object.fromEntries(retro.participants.map((p) => [p.id, p.name]));
  const totalVotes = getGroupVoteCount(currentGroup.id);

  function handleAddAction() {
    const text = newAction.trim();
    if (!text) return;
    onAddActionItem(currentGroup.id, text);
    setNewAction("");
  }

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Main discussion area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Group navigation bar */}
        <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center gap-4">
          <button
            onClick={() => onSetGroupIndex(currentIdx - 1)}
            disabled={currentIdx === 0}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft size={16} />
          </button>

          <div className="flex items-center gap-2 overflow-x-auto flex-1">
            {sortedGroups.map((g, i) => {
              const votes = getGroupVoteCount(g.id);
              const actions = retro.actionItems.filter((a) => a.groupId === g.id);
              return (
                <button
                  key={g.id}
                  onClick={() => onSetGroupIndex(i)}
                  className={`shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-colors ${
                    i === currentIdx
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                  style={{ fontSize: 12 }}
                >
                  <span className="font-medium truncate max-w-[100px]">{g.title}</span>
                  <span className={`flex items-center gap-0.5 ${i === currentIdx ? "text-slate-300" : "text-slate-400"}`}>
                    <ChevronUp size={10} />
                    {votes}
                  </span>
                  {actions.length > 0 && (
                    <span className={`w-1.5 h-1.5 rounded-full ${i === currentIdx ? "bg-emerald-400" : "bg-emerald-400"}`} />
                  )}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => onSetGroupIndex(currentIdx + 1)}
            disabled={currentIdx >= sortedGroups.length - 1}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Current group content */}
        <div className="flex-1 overflow-auto p-6">
          <div className="max-w-2xl">
            <div className="flex items-start gap-3 mb-6">
              <div>
                <h2 className="text-slate-900" style={{ fontSize: 22, fontWeight: 700 }}>
                  {currentGroup.title}
                </h2>
                <div className="flex items-center gap-3 mt-1">
                  <span className="flex items-center gap-1 text-slate-500" style={{ fontSize: 13 }}>
                    <ChevronUp size={14} />
                    {totalVotes} vote{totalVotes !== 1 ? "s" : ""}
                  </span>
                  <span className="text-slate-400" style={{ fontSize: 13 }}>
                    {currentIdx + 1} of {sortedGroups.length}
                  </span>
                </div>
              </div>
            </div>

            {/* Notes in this group */}
            <div className="space-y-2.5">
              {["like", "wish", "wonder"].map((cat) => {
                const catNotes = groupNotes.filter((n) => n.category === cat);
                if (catNotes.length === 0) return null;
                const meta = CATEGORY_META[cat as keyof typeof CATEGORY_META];
                return (
                  <div key={cat}>
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                      <span className={`${meta.color}`} style={{ fontSize: 12, fontWeight: 600 }}>
                        {meta.label}
                      </span>
                    </div>
                    <div className="space-y-2 pl-4">
                      {catNotes.map((note) => (
                        <div
                          key={note.id}
                          className={`p-3 rounded-lg border ${meta.bg} ${meta.border}`}
                        >
                          <p className={meta.color} style={{ fontSize: 13, lineHeight: 1.6 }}>
                            {note.text}
                          </p>
                          <p className="text-slate-400 mt-1" style={{ fontSize: 11 }}>
                            {note.anonymize ? "Anonymous" : participantMap[note.authorId] ?? "Unknown"}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mobile: action items inline */}
            <div className="mt-6 md:hidden">
              <ActionPanel
                actions={groupActions}
                isHost={isHost}
                newAction={newAction}
                setNewAction={setNewAction}
                onAdd={handleAddAction}
                onToggle={onToggleActionItem}
                onDelete={onDeleteActionItem}
              />
            </div>
          </div>
        </div>

        {/* Bottom nav */}
        {isHost && currentIdx < sortedGroups.length - 1 && (
          <div className="border-t border-slate-200 px-6 py-3 flex justify-end bg-white">
            <button
              onClick={() => onSetGroupIndex(currentIdx + 1)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
              style={{ fontSize: 14, fontWeight: 500 }}
            >
              Next Group
              <ChevronRight size={15} />
            </button>
          </div>
        )}
        {isHost && currentIdx === sortedGroups.length - 1 && (
          <div className="border-t border-slate-200 px-6 py-3 flex justify-end bg-white">
            <button
              onClick={onAdvance}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
              style={{ fontSize: 14, fontWeight: 500 }}
            >
              Finish Retro
              <CheckCircle2 size={15} />
            </button>
          </div>
        )}
      </div>

      {/* Sidebar: Action Items */}
      <div className="hidden md:flex w-72 border-l border-slate-200 bg-white flex-col">
        <div className="px-4 py-3 border-b border-slate-100">
          <p className="text-slate-700" style={{ fontSize: 13, fontWeight: 600 }}>Action Items</p>
          <p className="text-slate-400 mt-0.5" style={{ fontSize: 11 }}>for {currentGroup.title}</p>
        </div>
        <div className="flex-1 overflow-auto p-4">
          <ActionPanel
            actions={groupActions}
            isHost={isHost}
            newAction={newAction}
            setNewAction={setNewAction}
            onAdd={handleAddAction}
            onToggle={onToggleActionItem}
            onDelete={onDeleteActionItem}
          />
        </div>
      </div>
    </div>
  );
}

interface ActionPanelProps {
  actions: { id: string; text: string; done: boolean }[];
  isHost: boolean;
  newAction: string;
  setNewAction: (v: string) => void;
  onAdd: () => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

function ActionPanel({ actions, isHost, newAction, setNewAction, onAdd, onToggle, onDelete }: ActionPanelProps) {
  return (
    <div className="space-y-2">
      {actions.map((a) => (
        <div key={a.id} className="flex items-start gap-2 group">
          <button
            onClick={() => onToggle(a.id)}
            className={`mt-0.5 shrink-0 transition-colors ${a.done ? "text-emerald-500" : "text-slate-300 hover:text-slate-500"}`}
          >
            {a.done ? <CheckSquare size={16} /> : <Square size={16} />}
          </button>
          <span
            className={`flex-1 ${a.done ? "line-through text-slate-400" : "text-slate-700"}`}
            style={{ fontSize: 13, lineHeight: 1.5 }}
          >
            {a.text}
          </span>
          <button
            onClick={() => onDelete(a.id)}
            className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-400 transition-all shrink-0"
          >
            <Trash2 size={13} />
          </button>
        </div>
      ))}

      {actions.length === 0 && (
        <p className="text-slate-400 text-center py-4" style={{ fontSize: 12 }}>
          No action items yet
        </p>
      )}

      {isHost && (
        <div className="pt-3 border-t border-slate-100 mt-3">
          <div className="flex gap-2">
            <input
              className="flex-1 border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-slate-400 bg-white"
              style={{ fontSize: 12 }}
              placeholder="Add action item..."
              value={newAction}
              onChange={(e) => setNewAction(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onAdd();
              }}
            />
            <button
              onClick={onAdd}
              disabled={!newAction.trim()}
              className="p-1.5 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
