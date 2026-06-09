import { useMemo } from "react";
import { Plus, Minus } from "lucide-react";
import type { Retro, Participant, Group } from "../../types";
import { CATEGORY_META } from "../../types";
import { getDisplayGroups, getNotesForGroup, OTHER_GROUP_ID } from "../../displayGroups";

const MAX_VOTES = 5;

interface Props {
  retro: Retro;
  currentUser: Participant;
  isHost: boolean;
  onAddVote: (groupId: string) => void;
  onRemoveVote: (groupId: string) => void;
  onAdvance: () => void;
}

export function VotingPhase({
  retro,
  currentUser,
  isHost,
  onAddVote,
  onRemoveVote,
  onAdvance,
}: Props) {
  const userVotes = retro.votes.filter((v) => v.userId === currentUser.id);
  const votesUsed = userVotes.length;
  const votesLeft = MAX_VOTES - votesUsed;

  function getGroupVoteCount(groupId: string) {
    return retro.votes.filter((v) => v.groupId === groupId).length;
  }

  function getUserVotesOnGroup(groupId: string) {
    return retro.votes.filter((v) => v.userId === currentUser.id && v.groupId === groupId).length;
  }

  function getTotalVotesByUser(userId: string) {
    return retro.votes.filter((v) => v.userId === userId).length;
  }

  const displayGroups = useMemo<Group[]>(() => getDisplayGroups(retro), [retro.groups, retro.notes]);

  const allParticipantsVoted = retro.participants.every(
    (p) => getTotalVotesByUser(p.id) > 0
  );

  function notesForGroup(groupId: string) {
    return getNotesForGroup(retro, groupId);
  }

  return (
    <div className="flex-1 overflow-auto p-6">
      <div className="max-w-5xl mx-auto">
        {/* Votes remaining indicator */}
        <div className="mb-6 bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-slate-700" style={{ fontSize: 14, fontWeight: 600 }}>
              Your votes
            </p>
            <p className="text-slate-400 mt-0.5" style={{ fontSize: 12 }}>
              You have {MAX_VOTES} votes total. You can put multiple votes on one group.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {Array.from({ length: MAX_VOTES }).map((_, i) => (
              <div
                key={i}
                className={`w-7 h-7 rounded-full border-2 transition-all ${
                  i < votesUsed
                    ? "bg-slate-800 border-slate-800"
                    : "bg-white border-slate-200"
                }`}
              />
            ))}
            <span className="ml-2 text-slate-600" style={{ fontSize: 13, fontWeight: 500 }}>
              {votesLeft} left
            </span>
          </div>
        </div>

        {/* Participant vote status — host only sees per-person counts */}
        {isHost && (
          <div className="mb-5 flex items-center gap-2 flex-wrap">
            {retro.participants.map((p) => {
              const count = getTotalVotesByUser(p.id);
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
                    count > 0
                      ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                      : "bg-white border-slate-200 text-slate-500"
                  }`}
                  style={{ fontSize: 12 }}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      count > 0 ? "bg-emerald-400" : "bg-slate-300"
                    }`}
                  />
                  {p.name}
                  {count > 0 && (
                    <span style={{ fontWeight: 600 }}>
                      {count}/{MAX_VOTES}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Groups */}
        <div className="space-y-3">
          {displayGroups.map((group) => {
            const myVotes = getUserVotesOnGroup(group.id);
            const groupNotes = notesForGroup(group.id);
            const isOther = group.id === OTHER_GROUP_ID;

            return (
              <div
                key={group.id}
                className={`bg-white border rounded-xl overflow-hidden hover:border-slate-300 transition-colors ${
                  isOther ? "border-dashed border-slate-300" : "border-slate-200"
                }`}
              >
                <div className="p-4 flex items-center gap-4">
                  {/* Group info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={`truncate ${isOther ? "text-slate-500 italic" : "text-slate-800"}`}
                        style={{ fontSize: 15, fontWeight: 600 }}
                      >
                        {group.title}
                      </span>
                      <span className="text-slate-400 shrink-0" style={{ fontSize: 12 }}>
                        {groupNotes.length} note{groupNotes.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                    {/* Notes preview */}
                    <div className="flex flex-wrap gap-1.5">
                      {groupNotes.slice(0, 4).map((n) => {
                        const meta = CATEGORY_META[n.category];
                        return (
                          <span
                            key={n.id}
                            className={`px-2 py-0.5 rounded-md border ${meta.bg} ${meta.border} ${meta.color} truncate max-w-[200px]`}
                            style={{ fontSize: 11 }}
                          >
                            {n.text}
                          </span>
                        );
                      })}
                      {groupNotes.length > 4 && (
                        <span
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500"
                          style={{ fontSize: 11 }}
                        >
                          +{groupNotes.length - 4} more
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Vote controls */}
                  <div className="shrink-0 flex flex-col items-center gap-2">
                    {myVotes > 0 && (
                      <span className="text-slate-600" style={{ fontSize: 11, fontWeight: 600 }}>
                        Your votes: {myVotes}
                      </span>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onRemoveVote(group.id)}
                        disabled={myVotes === 0}
                        className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <Minus size={14} />
                      </button>
                      <div
                        className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-100 text-slate-700"
                        style={{ fontSize: 14, fontWeight: 700 }}
                      >
                        {myVotes}
                      </div>
                      <button
                        onClick={() => onAddVote(group.id)}
                        disabled={votesLeft === 0}
                        className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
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
                  Ready to discuss?
                </p>
                <p className="text-slate-400 mt-0.5" style={{ fontSize: 12 }}>
                  {allParticipantsVoted
                    ? "All participants have voted."
                    : "Not everyone has voted yet."}{" "}
                  Groups will be discussed highest-voted first.
                </p>
              </div>
              <button
                onClick={onAdvance}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
                style={{ fontSize: 14, fontWeight: 500 }}
              >
                Start Discussion →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
