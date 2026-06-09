import type { Group, Note, Retro } from "./types";

export const OTHER_GROUP_ID = "__other__";
export const OTHER_GROUP_TITLE = "Other";

// Returns the groups to display in voting/discussion/summary: real groups that
// have at least one note, plus a synthetic "Other" bucket for ungrouped notes
// (appended last, only if any exist).
export function getDisplayGroups(retro: Retro): Group[] {
  const populated = retro.groups.filter((g) => retro.notes.some((n) => n.groupId === g.id));
  if (retro.notes.some((n) => !n.groupId)) {
    populated.push({ id: OTHER_GROUP_ID, title: OTHER_GROUP_TITLE });
  }
  return populated;
}

export function getNotesForGroup(retro: Retro, groupId: string): Note[] {
  if (groupId === OTHER_GROUP_ID) return retro.notes.filter((n) => !n.groupId);
  return retro.notes.filter((n) => n.groupId === groupId);
}
