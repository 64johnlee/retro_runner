export type Category = "like" | "wish" | "wonder";
export type RetroPhase = "notes" | "grouping" | "voting" | "discussion" | "complete";

export interface Participant {
  id: string;
  name: string;
  isHost: boolean;
}

export interface Note {
  id: string;
  text: string;
  category: Category;
  authorId: string;
  groupId?: string;
  anonymize?: boolean;
}

export interface Group {
  id: string;
  title: string;
}

export interface Vote {
  userId: string;
  groupId: string;
}

export interface ActionItem {
  id: string;
  text: string;
  groupId: string;
  done: boolean;
}

export interface RetroTimer {
  durationSeconds: number;
  startedAt: number | null; // Unix ms timestamp when last started/resumed
  elapsedBeforePause: number; // seconds elapsed before the last start/resume
  status: "idle" | "running" | "paused" | "done";
}

export interface Retro {
  id: string;
  name: string;
  inviteToken: string;
  createdAt: string;
  phase: RetroPhase;
  participants: Participant[];
  notes: Note[];
  groups: Group[];
  votes: Vote[];
  actionItems: ActionItem[];
  discussionGroupIndex: number;
  timer: RetroTimer | null;
  doneParticipantIds: string[];
  // Monotonic version bumped on every local mutation. Used to detect and
  // discard stale GET responses (e.g. from replica lag).
  version?: number;
}

export const CATEGORY_META: Record<Category, { label: string; color: string; bg: string; border: string; dot: string }> = {
  like: {
    label: "I Like",
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    dot: "bg-emerald-400",
  },
  wish: {
    label: "I Wish",
    color: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    dot: "bg-blue-400",
  },
  wonder: {
    label: "I Wonder",
    color: "text-purple-700",
    bg: "bg-purple-50",
    border: "border-purple-200",
    dot: "bg-purple-400",
  },
};
