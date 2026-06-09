import { useEffect, useState, useRef } from "react";
import { Play, Pause, Square, Timer as TimerIcon, Check, RotateCcw } from "lucide-react";
import type { Retro, Participant } from "../types";

const PRESETS = [
  { label: "30s", seconds: 30 },
  { label: "1m", seconds: 60 },
  { label: "2m", seconds: 120 },
  { label: "3m", seconds: 180 },
];

function getRemaining(timer: Retro["timer"]): number {
  if (!timer) return 0;
  if (timer.status === "idle") return timer.durationSeconds;
  if (timer.status === "done") return 0;
  const elapsed =
    timer.elapsedBeforePause +
    (timer.status === "running" && timer.startedAt != null
      ? (Date.now() - timer.startedAt) / 1000
      : 0);
  return Math.max(0, timer.durationSeconds - elapsed);
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

interface Props {
  retro: Retro;
  currentUser: Participant;
  isHost: boolean;
  onStart: (durationSeconds: number) => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onMarkDone: (userId: string) => void;
  onUnmarkDone: (userId: string) => void;
}

export function Timer({
  retro,
  currentUser,
  isHost,
  onStart,
  onPause,
  onResume,
  onStop,
  onMarkDone,
  onUnmarkDone,
}: Props) {
  const [, forceUpdate] = useState(0);
  const [customMinutes, setCustomMinutes] = useState("");
  const [showCustom, setShowCustom] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<number>(30);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const timer = retro.timer;
  const isRunning = timer?.status === "running";
  const isPaused = timer?.status === "paused";
  const isDone = timer?.status === "done";
  const hasTimer = timer != null;

  const remaining = getRemaining(timer);
  const progress = timer ? 1 - remaining / timer.durationSeconds : 1;
  const isUrgent = remaining > 0 && remaining <= 30 && isRunning;

  const isDoneParticipant = retro.doneParticipantIds.includes(currentUser.id);

  // Tick every second when running
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => forceUpdate((n) => n + 1), 500);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning]);

  // Auto-mark done when reaches 0
  useEffect(() => {
    if (isRunning && remaining <= 0) {
      // Signal the retro that timer is done — parent calls markTimerDone
    }
  }, [isRunning, remaining]);

  function handleStart() {
    let dur = selectedPreset;
    if (showCustom) {
      const parsed = parseFloat(customMinutes);
      if (!parsed || parsed <= 0) return;
      dur = Math.round(parsed * 60);
    }
    onStart(dur);
  }

  const circumference = 2 * Math.PI * 20; // r=20

  return (
    <div className="flex items-center gap-3">
      {!hasTimer ? (
        /* Setup UI — host only */
        isHost ? (
          <div className="flex items-center gap-2">
            <TimerIcon size={14} className="text-slate-400" />
            <span className="text-slate-400" style={{ fontSize: 12 }}>Timer:</span>
            {PRESETS.map((p) => (
              <button
                key={p.seconds}
                onClick={() => { setSelectedPreset(p.seconds); setShowCustom(false); }}
                className={`px-2 py-1 rounded-md border transition-colors ${
                  selectedPreset === p.seconds && !showCustom
                    ? "bg-slate-800 text-white border-slate-800"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                }`}
                style={{ fontSize: 12 }}
              >
                {p.label}
              </button>
            ))}
            <button
              onClick={() => setShowCustom((v) => !v)}
              className={`px-2 py-1 rounded-md border transition-colors ${
                showCustom
                  ? "bg-slate-800 text-white border-slate-800"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
              style={{ fontSize: 12 }}
            >
              Custom
            </button>
            {showCustom && (
              <div className="flex items-center gap-1">
                <input
                  className="w-14 border border-slate-200 rounded-md px-2 py-1 outline-none focus:border-slate-400 bg-white"
                  style={{ fontSize: 12 }}
                  placeholder="min"
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  type="number"
                  min="0.5"
                  step="0.5"
                />
                <span className="text-slate-400" style={{ fontSize: 12 }}>min</span>
              </div>
            )}
            <button
              onClick={handleStart}
              className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-900 text-white rounded-md hover:bg-slate-800 transition-colors"
              style={{ fontSize: 12, fontWeight: 500 }}
            >
              <Play size={11} />
              Start
            </button>
          </div>
        ) : (
          <span className="text-slate-400 flex items-center gap-1.5" style={{ fontSize: 12 }}>
            <TimerIcon size={13} />
            No timer set
          </span>
        )
      ) : (
        /* Active timer */
        <div className="flex items-center gap-3">
          {/* Circular progress */}
          <div className="relative w-10 h-10 shrink-0">
            <svg className="w-10 h-10 -rotate-90" viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="20" fill="none" stroke="#e2e8f0" strokeWidth="4" />
              <circle
                cx="24"
                cy="24"
                r="20"
                fill="none"
                stroke={isDone ? "#10b981" : isUrgent ? "#ef4444" : "#1e293b"}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * progress}
                style={{ transition: "stroke-dashoffset 0.5s linear, stroke 0.3s" }}
              />
            </svg>
          </div>

          {/* Time display */}
          <span
            className={`tabular-nums ${isDone ? "text-emerald-600" : isUrgent ? "text-red-500" : "text-slate-800"}`}
            style={{ fontSize: 18, fontWeight: 700, minWidth: 44 }}
          >
            {isDone ? "Done" : formatTime(remaining)}
          </span>

          {/* Host controls */}
          {isHost && (
            <div className="flex items-center gap-1">
              {isRunning && (
                <button
                  onClick={onPause}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition-colors"
                  title="Pause"
                >
                  <Pause size={13} />
                </button>
              )}
              {isPaused && (
                <button
                  onClick={onResume}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition-colors"
                  title="Resume"
                >
                  <Play size={13} />
                </button>
              )}
              <button
                onClick={onStop}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-500 hover:bg-red-50 hover:border-red-200 transition-colors"
                title="Stop timer"
              >
                <Square size={13} />
              </button>
            </div>
          )}

          {/* Host: participant done list */}
          {isHost && (
            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
              <span className="text-slate-400" style={{ fontSize: 11 }}>Done:</span>
              {retro.participants.map((p) => {
                const done = retro.doneParticipantIds.includes(p.id);
                return (
                  <span
                    key={p.id}
                    className={`px-1.5 py-0.5 rounded-full border transition-colors ${
                      done
                        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                        : "bg-slate-50 border-slate-200 text-slate-400"
                    }`}
                    style={{ fontSize: 11 }}
                  >
                    {done && <span className="mr-0.5">✓</span>}
                    {p.name}
                  </span>
                );
              })}
              <span className="text-slate-400" style={{ fontSize: 11 }}>
                {retro.doneParticipantIds.length}/{retro.participants.length}
              </span>
            </div>
          )}

          {/* Guest: I'm done button */}
          {!isHost && (isRunning || isPaused) && (
            <button
              onClick={() =>
                isDoneParticipant
                  ? onUnmarkDone(currentUser.id)
                  : onMarkDone(currentUser.id)
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors ${
                isDoneParticipant
                  ? "bg-emerald-500 text-white border-emerald-500 hover:bg-emerald-600"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
              style={{ fontSize: 12, fontWeight: 500 }}
            >
              <Check size={13} />
              {isDoneParticipant ? "Done!" : "I'm done"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
