import { CheckCircle2, ChevronUp, CheckSquare, Square, Download } from "lucide-react";
import type { Retro } from "../../types";
import { CATEGORY_META } from "../../types";
import { getDisplayGroups, getNotesForGroup, OTHER_GROUP_ID, OTHER_GROUP_TITLE } from "../../displayGroups";

interface Props {
  retro: Retro;
  onBack: () => void;
}

export function CompletePhase({ retro, onBack }: Props) {
  function getGroupVoteCount(groupId: string) {
    return retro.votes.filter((v) => v.groupId === groupId).length;
  }

  const sortedGroups = [...getDisplayGroups(retro)].sort(
    (a, b) => getGroupVoteCount(b.id) - getGroupVoteCount(a.id)
  );

  const participantMap = Object.fromEntries(retro.participants.map((p) => [p.id, p.name]));

  const totalActionItems = retro.actionItems.length;
  const doneActions = retro.actionItems.filter((a) => a.done).length;

  function exportSummary() {
    const lines: string[] = [];
    lines.push(`# ${retro.name} — Retrospective Summary`);
    lines.push(`Date: ${new Date(retro.createdAt).toLocaleDateString()}`);
    lines.push(`Participants: ${retro.participants.map((p) => p.name).join(", ")}`);
    lines.push("");

    if (retro.actionItems.length > 0) {
      lines.push("## Action Items");
      for (const a of retro.actionItems) {
        const title =
          a.groupId === OTHER_GROUP_ID
            ? OTHER_GROUP_TITLE
            : retro.groups.find((g) => g.id === a.groupId)?.title ?? "??";
        lines.push(`- [${a.done ? "x" : " "}] ${a.text} _(${title})_`);
      }
      lines.push("");
    }

    lines.push("## Discussion Groups");
    for (const g of sortedGroups) {
      const votes = getGroupVoteCount(g.id);
      const notes = getNotesForGroup(retro, g.id);
      const actions = retro.actionItems.filter((a) => a.groupId === g.id);
      lines.push(`\n### ${g.title} (${votes} votes)`);
      for (const n of notes) {
        const meta = CATEGORY_META[n.category];
        lines.push(`- [${meta.label}] ${n.text} — ${n.anonymize ? "Anonymous" : participantMap[n.authorId] ?? "?"}`);
      }
      if (actions.length > 0) {
        lines.push("\n**Action Items:**");
        for (const a of actions) {
          lines.push(`- [${a.done ? "x" : " "}] ${a.text}`);
        }
      }
    }

    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${retro.name.replace(/\s+/g, "-")}-retro.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex-1 overflow-auto p-6">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <CheckCircle2 size={52} className="mx-auto mb-3 text-emerald-500" />
          <h2 className="text-slate-900 mb-1" style={{ fontSize: 24, fontWeight: 700 }}>
            Retro Complete!
          </h2>
          <p className="text-slate-500" style={{ fontSize: 14 }}>
            {retro.name} · {retro.participants.length} participants · {retro.notes.length} notes
          </p>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: "Notes", value: retro.notes.length },
            { label: "Groups", value: retro.groups.length },
            { label: "Action Items", value: `${doneActions}/${totalActionItems}` },
          ].map((stat) => (
            <div key={stat.label} className="bg-white border border-slate-200 rounded-xl p-4 text-center">
              <div className="text-slate-900" style={{ fontSize: 28, fontWeight: 700 }}>{stat.value}</div>
              <div className="text-slate-400 mt-1" style={{ fontSize: 13 }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Combined Action Items */}
        {retro.actionItems.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden mb-6">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-slate-800" style={{ fontSize: 15, fontWeight: 700 }}>
                All Action Items
              </h3>
              <span className="text-slate-400" style={{ fontSize: 13 }}>
                {doneActions}/{totalActionItems} done
              </span>
            </div>
            <div className="p-5 space-y-2">
              {retro.actionItems.map((a) => {
                const group =
                  a.groupId === OTHER_GROUP_ID
                    ? { id: OTHER_GROUP_ID, title: OTHER_GROUP_TITLE }
                    : retro.groups.find((g) => g.id === a.groupId);
                return (
                  <div key={a.id} className="flex items-start gap-3">
                    {a.done ? (
                      <CheckSquare size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <Square size={16} className="text-slate-300 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <span
                        className={a.done ? "text-slate-400 line-through" : "text-slate-700"}
                        style={{ fontSize: 13 }}
                      >
                        {a.text}
                      </span>
                    </div>
                    {group && (
                      <span className="text-slate-400 shrink-0" style={{ fontSize: 11 }}>
                        {group.title}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Groups summary */}
        <h3 className="text-slate-600 mb-3" style={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.05em" }}>
          DISCUSSION GROUPS
        </h3>
        <div className="space-y-4 mb-8">
          {sortedGroups.map((group, i) => {
            const votes = getGroupVoteCount(group.id);
            const notes = getNotesForGroup(retro, group.id);
            const actions = retro.actionItems.filter((a) => a.groupId === group.id);

            return (
              <div key={group.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center shrink-0" style={{ fontSize: 12, fontWeight: 700 }}>
                    {i + 1}
                  </span>
                  <span className="flex-1 text-slate-800" style={{ fontSize: 15, fontWeight: 600 }}>{group.title}</span>
                  <span className="flex items-center gap-1 text-slate-500" style={{ fontSize: 13 }}>
                    <ChevronUp size={14} />
                    {votes} vote{votes !== 1 ? "s" : ""}
                  </span>
                </div>

                <div className="p-5">
                  {/* Notes */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {notes.map((n) => {
                      const meta = CATEGORY_META[n.category];
                      return (
                        <span
                          key={n.id}
                          className={`px-2.5 py-1 rounded-lg border ${meta.bg} ${meta.border} ${meta.color}`}
                          style={{ fontSize: 12 }}
                        >
                          {n.text}
                        </span>
                      );
                    })}
                  </div>

                  {/* Action items for this group */}
                  {actions.length > 0 && (
                    <div className="border-t border-slate-100 pt-4">
                      <p className="text-slate-500 mb-2.5" style={{ fontSize: 12, fontWeight: 600 }}>ACTION ITEMS</p>
                      <div className="space-y-2">
                        {actions.map((a) => (
                          <div key={a.id} className="flex items-center gap-2">
                            {a.done ? (
                              <CheckSquare size={15} className="text-emerald-500 shrink-0" />
                            ) : (
                              <Square size={15} className="text-slate-300 shrink-0" />
                            )}
                            <span
                              className={a.done ? "text-slate-400 line-through" : "text-slate-700"}
                              style={{ fontSize: 13 }}
                            >
                              {a.text}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
            style={{ fontSize: 14 }}
          >
            ← Back to Retros
          </button>
          <button
            onClick={exportSummary}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
            style={{ fontSize: 14, fontWeight: 500 }}
          >
            <Download size={15} />
            Export Summary
          </button>
        </div>
      </div>
    </div>
  );
}
