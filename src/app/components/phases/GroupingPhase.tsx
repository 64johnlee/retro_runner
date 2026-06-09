import { useState, useRef, useEffect } from "react";
import { DndProvider, useDrag, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { Plus, Pencil, Trash2, X, Check, Layers } from "lucide-react";
import type { Retro, Note, Group, Participant } from "../../types";
import { CATEGORY_META } from "../../types";

const DRAG_TYPE = "NOTE";

interface DragItem {
  noteId: string;
  fromGroupId: string | undefined;
}

interface DraggableNoteProps {
  note: Note;
  participantName: string;
  onDrop: (noteId: string, groupId: string | undefined) => void;
}

function DraggableNote({ note, participantName }: DraggableNoteProps) {
  const meta = CATEGORY_META[note.category];
  const [{ isDragging }, dragRef] = useDrag<DragItem, void, { isDragging: boolean }>({
    type: DRAG_TYPE,
    item: { noteId: note.id, fromGroupId: note.groupId },
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  });

  return (
    <div
      ref={dragRef as any}
      className={`p-2.5 rounded-lg border cursor-grab active:cursor-grabbing select-none transition-opacity ${meta.bg} ${meta.border} ${isDragging ? "opacity-40" : "opacity-100"}`}
    >
      <p className={`${meta.color}`} style={{ fontSize: 12, lineHeight: 1.5 }}>
        {note.text}
      </p>
      <div className="flex items-center gap-1.5 mt-1.5">
        <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
        <span className="text-slate-400" style={{ fontSize: 10 }}>{participantName}</span>
      </div>
    </div>
  );
}

interface DroppableGroupProps {
  group: Group;
  notes: Note[];
  participantMap: Record<string, string>;
  onDropNote: (noteId: string, groupId: string | undefined) => void;
  onRename: (title: string) => void;
  onDelete: () => void;
  isHost: boolean;
}

function DroppableGroup({ group, notes, participantMap, onDropNote, onRename, onDelete, isHost }: DroppableGroupProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(group.title);
  const inputRef = useRef<HTMLInputElement>(null);

  const [{ isOver }, dropRef] = useDrop<DragItem, void, { isOver: boolean }>({
    accept: DRAG_TYPE,
    drop: (item) => onDropNote(item.noteId, group.id),
    collect: (monitor) => ({ isOver: monitor.isOver() }),
  });

  function saveRename() {
    if (draft.trim()) onRename(draft.trim());
    setEditing(false);
  }

  return (
    <div
      ref={dropRef as any}
      className={`rounded-xl border-2 transition-colors bg-white ${isOver ? "border-slate-400 bg-slate-50" : "border-slate-200"}`}
      style={{ minHeight: 120 }}
    >
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-slate-100">
        <Layers size={13} className="text-slate-400 shrink-0" />
        {editing ? (
          <input
            ref={inputRef}
            autoFocus
            className="flex-1 outline-none text-slate-800 bg-transparent border-b border-slate-300"
            style={{ fontSize: 13, fontWeight: 600 }}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") saveRename();
              if (e.key === "Escape") { setDraft(group.title); setEditing(false); }
            }}
          />
        ) : (
          <span className="flex-1 text-slate-800 truncate" style={{ fontSize: 13, fontWeight: 600 }}>
            {group.title}
          </span>
        )}
        <span className="text-slate-400 shrink-0" style={{ fontSize: 11 }}>{notes.length}</span>
        {editing ? (
          <>
            <button onClick={saveRename} className="p-0.5 text-emerald-500 hover:text-emerald-600"><Check size={13} /></button>
            <button onClick={() => { setDraft(group.title); setEditing(false); }} className="p-0.5 text-slate-400 hover:text-slate-600"><X size={13} /></button>
          </>
        ) : (
          <>
            <button onClick={() => { setDraft(group.title); setEditing(true); }} className="p-0.5 text-slate-400 hover:text-slate-600 opacity-0 group-hover:opacity-100"><Pencil size={12} /></button>
            {isHost && (
              <button onClick={onDelete} className="p-0.5 text-slate-300 hover:text-red-400"><Trash2 size={12} /></button>
            )}
          </>
        )}
      </div>
      <div className="p-2 space-y-1.5" style={{ minHeight: 80 }}>
        {notes.map((n) => (
          <DraggableNote
            key={n.id}
            note={n}
            participantName={n.anonymize ? "Anonymous" : participantMap[n.authorId] ?? "?"}
            onDrop={onDropNote}
          />
        ))}
        {notes.length === 0 && (
          <div className="h-16 flex items-center justify-center text-slate-300 border-2 border-dashed border-slate-100 rounded-lg">
            <span style={{ fontSize: 11 }}>Drop notes here</span>
          </div>
        )}
      </div>
    </div>
  );
}

interface UngroupedDropProps {
  notes: Note[];
  participantMap: Record<string, string>;
  onDropNote: (noteId: string, groupId: string | undefined) => void;
}

function UngroupedDrop({ notes, participantMap, onDropNote }: UngroupedDropProps) {
  const [{ isOver }, dropRef] = useDrop<DragItem, void, { isOver: boolean }>({
    accept: DRAG_TYPE,
    drop: (item) => onDropNote(item.noteId, undefined),
    collect: (monitor) => ({ isOver: monitor.isOver() }),
  });

  return (
    <div
      ref={dropRef as any}
      className={`rounded-xl border-2 transition-colors ${isOver ? "border-slate-400 bg-slate-50" : "border-slate-200 bg-white"}`}
    >
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <span className="text-slate-600" style={{ fontSize: 13, fontWeight: 600 }}>Ungrouped</span>
        <span className="text-slate-400" style={{ fontSize: 11 }}>{notes.length} notes</span>
      </div>
      <div className="p-3 grid grid-cols-2 gap-2" style={{ minHeight: 80 }}>
        {notes.map((n) => (
          <DraggableNote
            key={n.id}
            note={n}
            participantName={n.anonymize ? "Anonymous" : participantMap[n.authorId] ?? "?"}
            onDrop={onDropNote}
          />
        ))}
        {notes.length === 0 && (
          <div className="col-span-2 h-12 flex items-center justify-center text-slate-300">
            <span style={{ fontSize: 12 }}>All notes are grouped!</span>
          </div>
        )}
      </div>
    </div>
  );
}

interface Props {
  retro: Retro;
  currentUser: Participant;
  isHost: boolean;
  onAssignNote: (noteId: string, groupId: string | undefined) => void;
  onCreateGroup: (title: string) => void;
  onCreateGroupsBatch: (titles: string[]) => void;
  onRenameGroup: (groupId: string, title: string) => void;
  onDeleteGroup: (groupId: string) => void;
  onAdvance: () => void;
}

export function GroupingPhase({
  retro,
  currentUser,
  isHost,
  onAssignNote,
  onCreateGroup,
  onCreateGroupsBatch,
  onRenameGroup,
  onDeleteGroup,
  onAdvance,
}: Props) {
  const [newGroupName, setNewGroupName] = useState("");
  const [showNewGroup, setShowNewGroup] = useState(false);

  // Auto-seed 6 groups for the host when the grouping phase starts empty.
  // Host-only so multiple clients don't each create their own 6.
  const seededRef = useRef(false);
  useEffect(() => {
    if (!isHost) return;
    if (seededRef.current) return;
    if (retro.groups.length > 0) {
      seededRef.current = true;
      return;
    }
    seededRef.current = true;
    onCreateGroupsBatch(["Group 1", "Group 2", "Group 3", "Group 4", "Group 5", "Group 6"]);
  }, [isHost, retro.groups.length, onCreateGroupsBatch]);

  const participantMap = Object.fromEntries(retro.participants.map((p) => [p.id, p.name]));
  const ungrouped = retro.notes.filter((n) => !n.groupId);
  const grouped = retro.notes.filter((n) => n.groupId);
  const groupedCount = grouped.length;
  const totalCount = retro.notes.length;

  function handleCreateGroup() {
    const title = newGroupName.trim() || `Group ${retro.groups.length + 1}`;
    onCreateGroup(title);
    setNewGroupName("");
    setShowNewGroup(false);
  }

  return (
    <DndProvider backend={HTML5Backend}>
    <div className="flex-1 overflow-auto p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <p className="text-slate-500" style={{ fontSize: 14 }}>
            Drag notes into groups. Create groups for themes you see emerging.
          </p>
          <div className="flex items-center gap-3">
            <span className="text-slate-500" style={{ fontSize: 13 }}>
              {groupedCount}/{totalCount} grouped
            </span>
            {showNewGroup ? (
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  className="border border-slate-200 rounded-lg px-3 py-1.5 outline-none focus:border-slate-400 bg-white"
                  style={{ fontSize: 13 }}
                  placeholder="Group name..."
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleCreateGroup();
                    if (e.key === "Escape") setShowNewGroup(false);
                  }}
                />
                <button
                  onClick={handleCreateGroup}
                  className="px-3 py-1.5 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
                  style={{ fontSize: 13 }}
                >
                  Create
                </button>
                <button
                  onClick={() => setShowNewGroup(false)}
                  className="px-3 py-1.5 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
                  style={{ fontSize: 13 }}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowNewGroup(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-colors"
                style={{ fontSize: 13 }}
              >
                <Plus size={14} />
                New Group
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-5">
          {/* Ungrouped panel */}
          <div className="w-72 shrink-0">
            <UngroupedDrop
              notes={ungrouped}
              participantMap={participantMap}
              onDropNote={onAssignNote}
            />
          </div>

          {/* Groups grid */}
          <div className="flex-1 grid grid-cols-2 xl:grid-cols-3 gap-4 content-start">
            {retro.groups.length === 0 && (
              <div className="col-span-full text-center py-12 text-slate-400">
                <Layers size={32} className="mx-auto mb-3 opacity-40" />
                <p style={{ fontSize: 14 }}>No groups yet. Create a group and drag notes into it.</p>
              </div>
            )}
            {retro.groups.map((group) => (
              <div key={group.id} className="group">
                <DroppableGroup
                  group={group}
                  notes={retro.notes.filter((n) => n.groupId === group.id)}
                  participantMap={participantMap}
                  onDropNote={onAssignNote}
                  onRename={(title) => onRenameGroup(group.id, title)}
                  onDelete={() => onDeleteGroup(group.id)}
                  isHost={isHost}
                />
              </div>
            ))}
          </div>
        </div>

        {isHost && (
          <div className="mt-8 flex justify-end">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-4">
              <div>
                <p className="text-slate-700" style={{ fontSize: 14, fontWeight: 500 }}>
                  Ready to vote?
                </p>
                <p className="text-slate-400 mt-0.5" style={{ fontSize: 12 }}>
                  {retro.groups.length} group{retro.groups.length !== 1 ? "s" : ""} created
                </p>
              </div>
              <button
                onClick={onAdvance}
                disabled={retro.groups.length === 0}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                style={{ fontSize: 14, fontWeight: 500 }}
              >
                Start Voting →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
    </DndProvider>
  );
}
