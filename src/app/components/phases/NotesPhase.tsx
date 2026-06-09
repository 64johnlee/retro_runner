import { useState } from "react";
import { Plus, Trash2, Send, Pencil, EyeOff, Eye, Check, X } from "lucide-react";
import type { Retro, Category, Participant } from "../../types";
import { CATEGORY_META } from "../../types";

interface Props {
  retro: Retro;
  currentUser: Participant;
  isHost: boolean;
  onAddNote: (text: string, category: Category, anonymize: boolean) => void;
  onUpdateNote: (noteId: string, patch: { text?: string; anonymize?: boolean }) => void;
  onDeleteNote: (noteId: string) => void;
  onAdvance: () => void;
}

const CATEGORIES: Category[] = ["like", "wish", "wonder"];

interface DraftState {
  text: string;
  anonymize: boolean;
}

const EMPTY_DRAFT: DraftState = { text: "", anonymize: false };

function AnonymizeSwitch({
  value,
  onChange,
  accentClass,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  accentClass: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className="flex items-center gap-1.5 text-slate-500 hover:text-slate-700 transition-colors"
      style={{ fontSize: 11 }}
    >
      <span
        className={`relative inline-block w-7 h-4 rounded-full transition-colors ${
          value ? accentClass : "bg-slate-200"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full shadow transition-transform ${
            value ? "translate-x-3" : ""
          }`}
        />
      </span>
      {value ? <EyeOff size={11} /> : <Eye size={11} />}
      Anonymize
    </button>
  );
}

export function NotesPhase({
  retro,
  currentUser,
  isHost,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onAdvance,
}: Props) {
  const [drafts, setDrafts] = useState<Record<Category, DraftState>>({
    like: { ...EMPTY_DRAFT },
    wish: { ...EMPTY_DRAFT },
    wonder: { ...EMPTY_DRAFT },
  });
  const [adding, setAdding] = useState<Category | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<DraftState>(EMPTY_DRAFT);

  function handleAdd(cat: Category) {
    const draft = drafts[cat];
    const text = draft.text.trim();
    if (!text) return;
    onAddNote(text, cat, draft.anonymize);
    setDrafts((d) => ({ ...d, [cat]: { ...EMPTY_DRAFT } }));
    setAdding(null);
  }

  function startEdit(noteId: string, text: string, anonymize: boolean) {
    setEditingId(noteId);
    setEditDraft({ text, anonymize });
  }

  function saveEdit() {
    if (!editingId) return;
    const text = editDraft.text.trim();
    if (!text) return;
    onUpdateNote(editingId, { text, anonymize: editDraft.anonymize });
    setEditingId(null);
    setEditDraft(EMPTY_DRAFT);
  }

  function handleKeyDown(e: React.KeyboardEvent, cat: Category) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleAdd(cat);
    }
    if (e.key === "Escape") setAdding(null);
  }

  const participantMap = Object.fromEntries(retro.participants.map((p) => [p.id, p]));

  return (
    <div className="flex-1 overflow-auto p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <p className="text-slate-500" style={{ fontSize: 14 }}>
            Add your thoughts in each category. Only you can see your notes — everyone's notes are revealed during grouping.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const accent =
              cat === "like" ? "bg-emerald-500" : cat === "wish" ? "bg-blue-500" : "bg-purple-500";
            const catNotes = retro.notes.filter(
              (n) => n.category === cat && n.authorId === currentUser.id
            );
            const isAddingThis = adding === cat;
            const draft = drafts[cat];

            return (
              <div
                key={cat}
                className="flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
                  <span className={meta.color} style={{ fontSize: 14, fontWeight: 600 }}>
                    {meta.label}
                  </span>
                  <span className="ml-auto text-slate-400" style={{ fontSize: 12 }}>
                    {catNotes.length}
                  </span>
                </div>

                <div
                  className="flex-1 p-3 space-y-2 overflow-auto"
                  style={{ minHeight: 200, maxHeight: 440 }}
                >
                  {catNotes.map((note) => {
                    const author = participantMap[note.authorId];
                    const isOwn = note.authorId === currentUser.id;
                    const isEditing = editingId === note.id;
                    const displayName = note.anonymize ? "Anonymous" : author?.name ?? "Unknown";

                    if (isEditing) {
                      return (
                        <div
                          key={note.id}
                          className={`p-3 rounded-lg border ${meta.bg} ${meta.border}`}
                        >
                          <textarea
                            autoFocus
                            className={`w-full bg-transparent outline-none resize-none ${meta.color}`}
                            style={{ fontSize: 13, lineHeight: 1.5 }}
                            rows={2}
                            value={editDraft.text}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, text: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                saveEdit();
                              }
                              if (e.key === "Escape") setEditingId(null);
                            }}
                          />
                          <div className="flex items-center justify-between gap-2 mt-2">
                            <AnonymizeSwitch
                              value={editDraft.anonymize}
                              onChange={(v) => setEditDraft((d) => ({ ...d, anonymize: v }))}
                              accentClass={accent}
                            />
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => setEditingId(null)}
                                className="p-1 text-slate-400 hover:text-slate-600 rounded"
                              >
                                <X size={13} />
                              </button>
                              <button
                                onClick={saveEdit}
                                disabled={!editDraft.text.trim()}
                                className="p-1 text-emerald-500 hover:text-emerald-600 disabled:opacity-40 rounded"
                              >
                                <Check size={13} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={note.id}
                        className={`group relative p-3 rounded-lg border ${meta.bg} ${meta.border}`}
                      >
                        <p className={`${meta.color} pr-6`} style={{ fontSize: 13, lineHeight: 1.5 }}>
                          {note.text}
                        </p>
                        <p
                          className={`mt-1.5 flex items-center gap-1 ${
                            note.anonymize ? "text-slate-400 italic" : "text-slate-400"
                          }`}
                          style={{ fontSize: 11 }}
                        >
                          {note.anonymize && <EyeOff size={10} />}
                          {displayName}
                        </p>
                        {isOwn && (
                          <button
                            onClick={() =>
                              startEdit(note.id, note.text, !!note.anonymize)
                            }
                            className="absolute top-2 right-8 opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-slate-700 transition-all rounded"
                          >
                            <Pencil size={12} />
                          </button>
                        )}
                        {(isOwn || isHost) && (
                          <button
                            onClick={() => onDeleteNote(note.id)}
                            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 transition-all rounded"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {isAddingThis && (
                    <div className={`p-3 rounded-lg border ${meta.bg} ${meta.border}`}>
                      <textarea
                        autoFocus
                        className={`w-full bg-transparent outline-none resize-none ${meta.color} placeholder-current/40`}
                        style={{ fontSize: 13, lineHeight: 1.5 }}
                        placeholder={`What did you ${
                          cat === "like"
                            ? "like"
                            : cat === "wish"
                            ? "wish was different"
                            : "wonder about"
                        }?`}
                        rows={2}
                        value={draft.text}
                        onChange={(e) =>
                          setDrafts((d) => ({ ...d, [cat]: { ...d[cat], text: e.target.value } }))
                        }
                        onKeyDown={(e) => handleKeyDown(e, cat)}
                      />
                      <div className="flex items-center justify-between gap-2 mt-2">
                        <AnonymizeSwitch
                          value={draft.anonymize}
                          onChange={(v) =>
                            setDrafts((d) => ({ ...d, [cat]: { ...d[cat], anonymize: v } }))
                          }
                          accentClass={accent}
                        />
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setAdding(null)}
                            className="px-2.5 py-1 text-slate-500 hover:text-slate-700 rounded transition-colors"
                            style={{ fontSize: 12 }}
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleAdd(cat)}
                            disabled={!draft.text.trim()}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-white disabled:opacity-40 transition-colors ${
                              cat === "like"
                                ? "bg-emerald-500 hover:bg-emerald-600"
                                : cat === "wish"
                                ? "bg-blue-500 hover:bg-blue-600"
                                : "bg-purple-500 hover:bg-purple-600"
                            }`}
                            style={{ fontSize: 12, fontWeight: 500 }}
                          >
                            <Send size={12} />
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-3 border-t border-slate-100">
                  <button
                    onClick={() => setAdding(cat)}
                    className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-dashed border-slate-200 text-slate-400 hover:text-slate-600 hover:border-slate-300 hover:bg-slate-50 transition-colors"
                    style={{ fontSize: 13 }}
                  >
                    <Plus size={14} />
                    Add note
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {isHost && (
          <div className="mt-8 flex justify-end">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-4">
              <div>
                <p className="text-slate-700" style={{ fontSize: 14, fontWeight: 500 }}>
                  Ready to group notes?
                </p>
                <p className="text-slate-400 mt-0.5" style={{ fontSize: 12 }}>
                  {retro.notes.length} note{retro.notes.length !== 1 ? "s" : ""} added across all participants
                </p>
              </div>
              <button
                onClick={onAdvance}
                disabled={retro.notes.length === 0}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                style={{ fontSize: 14, fontWeight: 500 }}
              >
                Start Grouping →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
