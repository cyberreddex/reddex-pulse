"use client";

import * as React from "react";
import { useReducedMotion } from "framer-motion";

export function PulseWaveform({
  publishedStories,
  activeSources,
  kevCount,
}: {
  publishedStories: number;
  activeSources: number;
  kevCount: number;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const prefersReduced = useReducedMotion();

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 960;
    const height = 44;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    let rafId = 0;
    let phase = 0;

    // Shape spike amplitude subtly from real telemetry
    const intensity = Math.min(1, 0.35 + (kevCount + publishedStories) / 90);

    const samplePulse = (x: number, shift: number) => {
      const cycle = ((x + shift) % 190 + 190) % 190;
      const mid = height / 2;
      if (cycle > 72 && cycle < 82) {
        return mid - Math.sin(((cycle - 72) / 10) * Math.PI) * 5 * intensity;
      }
      if (cycle >= 86 && cycle < 93) {
        return mid + Math.sin(((cycle - 86) / 7) * Math.PI) * 6 * intensity;
      }
      if (cycle >= 93 && cycle < 103) {
        return mid - Math.sin(((cycle - 93) / 10) * Math.PI) * 18 * intensity;
      }
      if (cycle >= 103 && cycle < 112) {
        return mid + Math.sin(((cycle - 103) / 9) * Math.PI) * 11 * intensity;
      }
      if (cycle >= 124 && cycle < 144) {
        return mid - Math.sin(((cycle - 124) / 20) * Math.PI) * 4.5 * intensity;
      }
      return mid + Math.sin((x + shift) * 0.04) * 1.1;
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Baseline hairline
      ctx.strokeStyle = "rgba(29, 40, 51, 0.85)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      // Secondary cyan echo trace
      ctx.strokeStyle = "rgba(54, 217, 232, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 3) {
        const y = samplePulse(x, phase - 18);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Primary electric-green signal trace
      const grad = ctx.createLinearGradient(0, 0, width, 0);
      grad.addColorStop(0, "rgba(182, 255, 86, 0.12)");
      grad.addColorStop(0.5, "rgba(182, 255, 86, 0.9)");
      grad.addColorStop(1, "rgba(54, 217, 232, 0.55)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 2) {
        const y = samplePulse(x, phase);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (!prefersReduced) {
        phase -= 1.15;
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [publishedStories, activeSources, kevCount, prefersReduced]);

  return (
    <div className="flex items-center gap-4 border-t border-[#1D2833] bg-[#0B1015]/80 px-4 py-2 sm:px-6 lg:px-8">
      <div className="hidden sm:flex shrink-0 items-center gap-2 font-mono text-[10px] tracking-wider text-[#B6FF56] uppercase">
        <span className="h-1.5 w-1.5 rounded-full bg-[#B6FF56]" />
        <span>PULSE SIGNAL</span>
      </div>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="h-8 w-full flex-1"
      />
      <div className="hidden md:flex shrink-0 items-center gap-3 font-mono text-[10px] text-[#6E7B8A]">
        <span>{activeSources} SOURCES</span>
        <span>/</span>
        <span>{publishedStories} LIVE</span>
        <span>/</span>
        <span className="text-[#FF555D]">{kevCount} KEV</span>
      </div>
    </div>
  );
}
