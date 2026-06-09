import { useState } from "react";
import type { Retro, Participant } from "../types";

interface Props {
  retro: Retro;
  onJoin: (name: string) => Promise<Participant | null>;
  onCancel: () => void;
}

export function JoinRetro({ retro, onJoin, onCancel }: Props) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);

  async function handleJoin() {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please enter your name.");
      return;
    }
    const taken = retro.participants.some(
      (p) => p.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (taken) {
      setError("That name is already taken. Try a different one.");
      return;
    }
    setJoining(true);
    try {
      await onJoin(trimmed);
    } catch {
      setError("Failed to join. Please try again.");
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="text-4xl mb-3">🔄</div>
          <h1 className="text-slate-900 mb-1" style={{ fontSize: 20, fontWeight: 700 }}>
            You're invited!
          </h1>
          <p className="text-slate-500" style={{ fontSize: 14 }}>
            Join <span className="text-slate-800 font-semibold">{retro.name}</span>
          </p>
        </div>

        <div className="mb-1">
          <label className="block text-slate-700 mb-1.5" style={{ fontSize: 13, fontWeight: 500 }}>
            Your name
          </label>
          <input
            autoFocus
            className={`w-full border rounded-lg px-3 py-2.5 text-slate-900 outline-none transition-colors bg-white ${
              error ? "border-red-300 focus:border-red-400" : "border-slate-200 focus:border-slate-400"
            }`}
            style={{ fontSize: 14 }}
            placeholder="Enter your name..."
            value={name}
            onChange={(e) => { setName(e.target.value); setError(""); }}
            onKeyDown={(e) => e.key === "Enter" && handleJoin()}
          />
          {error && (
            <p className="text-red-500 mt-1.5" style={{ fontSize: 12 }}>{error}</p>
          )}
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            onClick={handleJoin}
            disabled={!name.trim() || joining}
            className="w-full py-2.5 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            style={{ fontSize: 14, fontWeight: 500 }}
          >
            {joining && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            {joining ? "Joining…" : "Join Retro"}
          </button>
          <button
            onClick={onCancel}
            className="w-full py-2.5 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
            style={{ fontSize: 14 }}
          >
            Cancel
          </button>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100">
          <p className="text-slate-400 text-center" style={{ fontSize: 11 }}>
            Current participants: {retro.participants.map((p) => p.name).join(", ")}
          </p>
        </div>
      </div>
    </div>
  );
}
