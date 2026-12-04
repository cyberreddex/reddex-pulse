"use client";

import * as React from "react";
import { Volume2, Pause, Play, Square } from "lucide-react";

const SPEEDS = [1, 1.25, 1.5] as const;

function cleanForSpeech(input: string): string {
  return input
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/[*_`#>[\]]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const subscribeNoop = () => () => {};
const getSpeechSupported = () =>
  typeof window !== "undefined" && "speechSynthesis" in window;
const getServerSpeechSupported = () => false;

export function AudioBriefingPlayer({
  title,
  text,
  label = "Listen to Briefing",
}: {
  title: string;
  text: string;
  label?: string;
}) {
  const supported = React.useSyncExternalStore(
    subscribeNoop,
    getSpeechSupported,
    getServerSpeechSupported
  );
  const [playback, setPlayback] = React.useState<{
    forText: string;
    status: "idle" | "playing" | "paused";
  }>({ forText: text, status: "idle" });
  const [rateIdx, setRateIdx] = React.useState(0);

  const state = playback.forText === text ? playback.status : "idle";
  const rate = SPEEDS[rateIdx] ?? 1;
  const estMinutes = Math.max(
    1,
    Math.round(text.trim().split(/\s+/).filter(Boolean).length / (155 * rate))
  );

  // Stop speech cleanly on unmount or when text switches (e.g., Simple <-> Technical)
  React.useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [text]);

  const startSpeaking = (chosenRate: number) => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      cleanForSpeech(`${title}. ${text}`)
    );
    utterance.rate = chosenRate;
    utterance.pitch = 1;
    utterance.onend = () => setPlayback({ forText: text, status: "idle" });
    utterance.onerror = () => setPlayback({ forText: text, status: "idle" });
    setPlayback({ forText: text, status: "playing" });
    window.speechSynthesis.speak(utterance);
  };

  const handleTogglePlay = () => {
    if (!supported) return;
    if (state === "idle") {
      startSpeaking(rate);
    } else if (state === "playing") {
      window.speechSynthesis.pause();
      setPlayback({ forText: text, status: "paused" });
    } else {
      window.speechSynthesis.resume();
      setPlayback({ forText: text, status: "playing" });
    }
  };

  const handleStop = () => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setPlayback({ forText: text, status: "idle" });
  };

  const handleCycleSpeed = () => {
    const nextIdx = (rateIdx + 1) % SPEEDS.length;
    setRateIdx(nextIdx);
    if (state === "playing") {
      startSpeaking(SPEEDS[nextIdx] ?? 1);
    }
  };

  if (!supported) return null;

  return (
    <div
      className="inline-flex flex-wrap items-center gap-2 rounded-[3px] border border-[#243240] bg-[#0E1318] px-3 py-1.5"
      aria-label="Audio briefing player"
    >
      <button
        type="button"
        onClick={handleTogglePlay}
        className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#B6FF56] hover:text-[#C8FF7D] cursor-pointer"
      >
        {state === "playing" ? (
          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
        ) : state === "paused" ? (
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>
          {state === "playing"
            ? "Pause Audio"
            : state === "paused"
            ? "Resume Audio"
            : `${label} · ~${estMinutes}m`}
        </span>
      </button>

      {state === "playing" && (
        <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
          <span className="w-0.5 h-2 bg-[#B6FF56] animate-pulse" />
          <span className="w-0.5 h-3 bg-[#36D9E8] animate-pulse" />
          <span className="w-0.5 h-1.5 bg-[#B6FF56] animate-pulse" />
        </span>
      )}

      {state !== "idle" && (
        <button
          type="button"
          onClick={handleStop}
          aria-label="Stop audio playback"
          className="rounded-[2px] p-1 text-[#A6AFBA] hover:bg-[#17212A] hover:text-[#FF555D] cursor-pointer"
        >
          <Square className="h-3 w-3" />
        </button>
      )}

      <button
        type="button"
        onClick={handleCycleSpeed}
        aria-label={`Playback speed ${rate}x`}
        className="rounded-[2px] border border-[#243240] bg-[#111820] px-1.5 py-0.5 font-mono text-[10px] text-[#36D9E8] hover:border-[#36D9E8] cursor-pointer"
      >
        {rate}×
      </button>
    </div>
  );
}
