"use client";

import * as React from "react";
import { useReducedMotion } from "framer-motion";

interface SpherePoint {
  x: number;
  y: number;
  z: number;
  kind: "grid" | "source" | "kev" | "intel";
}

function buildSpherePoints(
  total: number,
  activeSources: number,
  kevCount: number
): SpherePoint[] {
  const points: SpherePoint[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const sourceMarks = Math.min(14, Math.max(4, activeSources));
  const kevMarks = Math.min(10, Math.max(2, Math.ceil(kevCount / 5)));

  for (let i = 0; i < total; i++) {
    const y = 1 - (i / (total - 1)) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;

    let kind: SpherePoint["kind"] = "grid";
    if (i % Math.max(6, Math.floor(total / sourceMarks)) === 0) {
      kind = "source";
    } else if (i % Math.max(9, Math.floor(total / kevMarks)) === 3) {
      kind = "kev";
    } else if (i % 13 === 7) {
      kind = "intel";
    }
    points.push({ x, y, z, kind });
  }
  return points;
}

export function TelemetryGlobe({
  activeSources,
  kevCount,
}: {
  activeSources: number;
  kevCount: number;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const pointerRef = React.useRef({ x: 0, y: 0 });
  const prefersReduced = useReducedMotion();

  const points = React.useMemo(
    () => buildSpherePoints(190, activeSources, kevCount),
    [activeSources, kevCount]
  );

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 340;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    let rafId = 0;
    let rotY = 0.4;
    let rotX = 0.24;

    const draw = (time: number) => {
      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      const R = 122;

      if (!prefersReduced) {
        rotY += 0.0038;
        const targetX = 0.24 + pointerRef.current.y * 0.22;
        rotX += (targetX - rotX) * 0.05;
      }

      const cosY = Math.cos(rotY + pointerRef.current.x * 0.35);
      const sinY = Math.sin(rotY + pointerRef.current.x * 0.35);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Outer subtle radar halo
      const halo = ctx.createRadialGradient(cx, cy, R * 0.35, cx, cy, R * 1.28);
      halo.addColorStop(0, "rgba(54, 217, 232, 0.09)");
      halo.addColorStop(0.65, "rgba(182, 255, 86, 0.04)");
      halo.addColorStop(1, "rgba(8, 11, 13, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.28, 0, Math.PI * 2);
      ctx.fill();

      // Precision orbital telemetry rings
      ctx.save();
      ctx.strokeStyle = "rgba(42, 57, 72, 0.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(54, 217, 232, 0.28)";
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.ellipse(cx, cy, R * 1.18, R * 0.34, -0.28, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(182, 255, 86, 0.22)";
      ctx.beginPath();
      ctx.ellipse(cx, cy, R * 1.12, R * 0.42, 0.52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Project 3D points
      const projected = points.map((p) => {
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.z * cosY + p.x * sinY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + p.y * sinX;
        return {
          sx: cx + x1 * R,
          sy: cy + y2 * R,
          z: z2,
          kind: p.kind,
        };
      });

      // Draw subtle signal arcs between front-facing active beacons
      const beacons = projected.filter(
        (p) => (p.kind === "source" || p.kind === "kev") && p.z > 0.05
      );
      ctx.lineWidth = 0.8;
      for (let i = 0; i < beacons.length - 1; i++) {
        const a = beacons[i]!;
        const b = beacons[(i + 2) % beacons.length]!;
        const dist = Math.hypot(a.sx - b.sx, a.sy - b.sy);
        if (dist < 135) {
          ctx.strokeStyle =
            a.kind === "kev"
              ? "rgba(255, 85, 93, 0.32)"
              : "rgba(54, 217, 232, 0.28)";
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.quadraticCurveTo(
            (a.sx + b.sx) / 2,
            (a.sy + b.sy) / 2 - 14,
            b.sx,
            b.sy
          );
          ctx.stroke();
        }
      }

      // Sort back-to-front for crisp depth
      projected.sort((a, b) => a.z - b.z);
      const pulse = prefersReduced ? 1 : 0.72 + Math.sin(time * 0.004) * 0.28;

      for (const p of projected) {
        const depth = (p.z + 1) / 2; // 0 (back) -> 1 (front)
        const alpha = 0.14 + depth * 0.82;

        if (p.kind === "source" && p.z > -0.1) {
          ctx.fillStyle = `rgba(182, 255, 86, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 2.2 + depth * 1.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = `rgba(182, 255, 86, ${alpha * 0.35 * pulse})`;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 5.5 + depth * 2, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === "kev" && p.z > 0) {
          ctx.fillStyle = `rgba(255, 85, 93, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 2.3 + depth * 1.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === "intel" && p.z > -0.15) {
          ctx.fillStyle = `rgba(54, 217, 232, ${alpha * 0.85})`;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 1.8 + depth * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(166, 175, 186, ${alpha * 0.42})`;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 0.9 + depth * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [points, prefersReduced]);

  return (
    <div
      className="relative flex items-center justify-center"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
          y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
        };
      }}
      onMouseLeave={() => {
        pointerRef.current = { x: 0, y: 0 };
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="h-[280px] w-[280px] sm:h-[340px] sm:w-[340px]"
      />
      {/* Subtle corner reticle label */}
      <div className="pointer-events-none absolute top-2 left-2 font-mono text-[10px] text-[#36D9E8]/80">
        WIRE // {activeSources} FEEDS
      </div>
      <div className="pointer-events-none absolute right-2 bottom-2 font-mono text-[10px] text-[#FF555D]/85">
        KEV // {kevCount} TRACKED
      </div>
    </div>
  );
}
