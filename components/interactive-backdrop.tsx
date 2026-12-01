'use client';

import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { useTheme } from './providers';

interface RippleWave {
  x: number;
  y: number;
  age: number;
  dragging: boolean;
}

const COLORS = [
  [224, 242, 254], // Light Ice White (#E0F2FE)
  [125, 211, 252], // Light Sky Blue (#7DD3FC)
  [56, 189, 248],  // Vivid Sky Blue (#38BDF8)
  [34, 211, 238],  // Cyan Aqua (#22D3EE)
  [99, 102, 241],  // Indigo Accent (#6366F1)
];

export function InteractiveBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { resolvedTheme } = useTheme();
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const spacing = 18;
    const waves: RippleWave[] = [];
    let isPointerDown = false;
    let pointerX = -9999;
    let pointerY = -9999;
    let smoothX = -9999;
    let smoothY = -9999;
    let meshEnergy = 0;
    let targetMeshEnergy = 0;
    let lastMoveTime = 0;
    let rafId = 0;
    let isRunning = false;

    const startLoop = () => {
      if (!isRunning && !prefersReduced) {
        isRunning = true;
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const pushWave = (x: number, y: number, dragging: boolean) => {
      pointerX = x;
      pointerY = y;
      if (smoothX < -1000) {
        smoothX = x;
        smoothY = y;
      }
      lastMoveTime = performance.now();
      targetMeshEnergy = dragging ? 1.0 : 0.88;

      const last = waves[waves.length - 1];
      if (!last || Math.hypot(x - last.x, y - last.y) > 16 || dragging) {
        waves.push({ x, y, age: 0, dragging });
        if (waves.length > 26) {
          waves.shift();
        }
      }
      startLoop();
    };

    const onPointerDown = (e: PointerEvent) => {
      isPointerDown = true;
      pushWave(e.clientX, e.clientY, true);
    };

    const onPointerUp = () => {
      isPointerDown = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      pushWave(e.clientX, e.clientY, isPointerDown || e.buttons > 0);
    };

    const onPointerLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
      isPointerDown = false;
      targetMeshEnergy = 0;
    };

    if (!prefersReduced) {
      window.addEventListener('pointerdown', onPointerDown, { passive: true });
      window.addEventListener('pointerup', onPointerUp, { passive: true });
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointercancel', onPointerLeave, { passive: true });
      document.addEventListener('mouseleave', onPointerLeave, { passive: true });
    }

    const activeDots: { x: number; y: number; r: number; style: string }[] = [];

    const drawFrame = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      const isDark = resolvedTheme === 'dark';
      const now = performance.now();

      // Smooth pointer tracking
      if (pointerX > -1000) {
        smoothX += (pointerX - smoothX) * 0.22;
        smoothY += (pointerY - smoothY) * 0.22;
      }

      // Slowly fade in mesh glow during cursor motion; smoothly fade out when idle
      const isActivelyMoving =
        pointerX > -1000 && (isPointerDown || now - lastMoveTime <= 220);

      if (isActivelyMoving) {
        const target = isPointerDown ? 1.0 : Math.max(targetMeshEnergy, 0.88);
        const delta = Math.max(0, target - meshEnergy);
        meshEnergy = Math.min(target, meshEnergy + Math.min(delta * 0.04, 0.015));
      } else {
        targetMeshEnergy = 0;
        meshEnergy = Math.max(0, meshEnergy - 0.012);
      }

      // Smoothstep curve so early frames ease in gently like velvet
      const meshVisual = meshEnergy * meshEnergy * (3 - 2 * meshEnergy);

      // Draw cursor-activated Mesh Gradient ONLY when moving/dragging (slow fade in)
      if (!prefersReduced && meshVisual > 0.004 && smoothX > -1000) {
        const primaryRadius = 350 + meshVisual * 120;
        const driftX = Math.cos(time * 0.0022) * 54;
        const driftY = Math.sin(time * 0.0018) * 44;

        const g1 = ctx.createRadialGradient(
          smoothX,
          smoothY,
          0,
          smoothX,
          smoothY,
          primaryRadius
        );
        const alpha1 = (isDark ? 0.28 : 0.36) * meshVisual;
        const alpha2 = (isDark ? 0.15 : 0.19) * meshVisual;
        g1.addColorStop(0, `rgba(56, 189, 248, ${alpha1.toFixed(3)})`);
        g1.addColorStop(0.45, `rgba(34, 211, 238, ${alpha2.toFixed(3)})`);
        g1.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = g1;
        ctx.fillRect(
          smoothX - primaryRadius,
          smoothY - primaryRadius,
          primaryRadius * 2,
          primaryRadius * 2
        );

        const r2 = primaryRadius * 0.85;
        const gx2 = smoothX + driftX;
        const gy2 = smoothY + driftY;
        const g2 = ctx.createRadialGradient(gx2, gy2, 0, gx2, gy2, r2);
        const alpha3 = (isDark ? 0.21 : 0.27) * meshVisual;
        g2.addColorStop(0, `rgba(99, 102, 241, ${alpha3.toFixed(3)})`);
        g2.addColorStop(0.5, `rgba(125, 211, 252, ${(alpha3 * 0.5).toFixed(3)})`);
        g2.addColorStop(1, 'rgba(99, 102, 241, 0)');
        ctx.fillStyle = g2;
        ctx.fillRect(gx2 - r2, gy2 - r2, r2 * 2, r2 * 2);
      }

      const baseDotColor = isDark
        ? 'rgba(203, 213, 225, 0.14)'
        : 'rgba(14, 116, 144, 0.15)';

      for (let i = waves.length - 1; i >= 0; i--) {
        waves[i].age += waves[i].dragging ? 0.015 : 0.022;
        if (waves[i].age >= 1) {
          waves.splice(i, 1);
        }
      }

      const cols = Math.ceil(width / spacing) + 2;
      const rows = Math.ceil(height / spacing) + 2;
      const hasInteraction =
        !prefersReduced && ((smoothX > -1000 && meshEnergy > 0.01) || waves.length > 0);

      activeDots.length = 0;
      ctx.beginPath();

      for (let r = 0; r < rows; r++) {
        const baseY = r * spacing;
        for (let c = 0; c < cols; c++) {
          const baseX = c * spacing;

          let intensity = 0;
          let dragBoost = 0;
          let offsetX = 0;
          let offsetY = 0;

          if (hasInteraction) {
            // Live cursor warp field & sinusoidal ripple
            if (smoothX > -1000 && meshEnergy > 0.01) {
              const dx = baseX - smoothX;
              const dy = baseY - smoothY;
              const radius = isPointerDown ? 250 : 195;
              if (Math.abs(dx) < radius && Math.abs(dy) < radius) {
                const dist = Math.hypot(dx, dy);
                if (dist > 0.5 && dist < radius) {
                  const norm = 1 - dist / radius;
                  const ripple = Math.sin(dist * 0.065 - time * 0.0075);
                  const warpMag =
                    (norm * norm * (14 + (isPointerDown ? 8 : 0)) +
                      ripple * norm * 6.5) *
                    Math.max(0.35, meshEnergy);

                  offsetX += (dx / dist) * warpMag;
                  offsetY += (dy / dist) * warpMag;

                  const waveIntensity =
                    norm * (0.68 + Math.max(0, ripple) * 0.32) * Math.max(0.45, meshEnergy);
                  if (waveIntensity > intensity) {
                    intensity = Math.min(1, waveIntensity);
                  }
                  if (isPointerDown) {
                    dragBoost = Math.max(dragBoost, norm);
                  }
                }
              }
            }

            // Propagating expanding ring warp waves along cursor trail
            for (let i = 0; i < waves.length; i++) {
              const wv = waves[i];
              const ringRadius = 20 + wv.age * (wv.dragging ? 230 : 175);
              const bandWidth = wv.dragging ? 78 : 58;
              const dx = baseX - wv.x;
              const dy = baseY - wv.y;
              if (
                Math.abs(dx) > ringRadius + bandWidth ||
                Math.abs(dy) > ringRadius + bandWidth
              ) {
                continue;
              }
              const dist = Math.hypot(dx, dy);
              const ringDelta = Math.abs(dist - ringRadius);
              if (ringDelta < bandWidth && dist > 0.5) {
                const ringFactor = 1 - ringDelta / bandWidth;
                const life = 1 - wv.age;
                const push = ringFactor * life * (wv.dragging ? 10.5 : 7);
                offsetX += (dx / dist) * push;
                offsetY += (dy / dist) * push;

                const contrib = ringFactor * ringFactor * life * (wv.dragging ? 0.95 : 0.72);
                if (contrib > intensity) {
                  intensity = Math.min(1, contrib);
                }
                if (wv.dragging) {
                  dragBoost = Math.max(dragBoost, ringFactor * life);
                }
              }
            }
          }

          const drawX = baseX + offsetX;
          const drawY = baseY + offsetY;

          if (intensity > 0.025) {
            const wave =
              (Math.sin(c * 0.28 + r * 0.22 - time * 0.0032) + 1) * 0.5;
            const maxIdx = COLORS.length - 1;
            const colorPos = wave * maxIdx;
            const idxA = Math.floor(colorPos);
            const idxB = Math.min(maxIdx, idxA + 1);
            const t = colorPos - idxA;

            const rgbA = COLORS[idxA];
            const rgbB = COLORS[idxB];
            const red = Math.round(rgbA[0] + (rgbB[0] - rgbA[0]) * t);
            const green = Math.round(rgbA[1] + (rgbB[1] - rgbA[1]) * t);
            const blue = Math.round(rgbA[2] + (rgbB[2] - rgbA[2]) * t);

            activeDots.push({
              x: drawX,
              y: drawY,
              r: 1.0 + intensity * (2.0 + dragBoost * 0.95),
              style: `rgba(${red}, ${green}, ${blue}, ${Math.min(0.95, 0.25 + intensity * 0.75).toFixed(3)})`,
            });
          } else {
            ctx.moveTo(drawX + 0.95, drawY);
            ctx.arc(drawX, drawY, 0.95, 0, Math.PI * 2);
          }
        }
      }

      ctx.fillStyle = baseDotColor;
      ctx.fill();

      for (let i = 0; i < activeDots.length; i++) {
        const dot = activeDots[i];
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
        ctx.fillStyle = dot.style;
        ctx.fill();
      }

      const keepRunning =
        !prefersReduced && (isPointerDown || meshEnergy > 0.008 || waves.length > 0);
      if (keepRunning) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        isRunning = false;
        rafId = 0;
      }
    };

    const handleResize = () => {
      resize();
      drawFrame(performance.now());
    };

    window.removeEventListener('resize', resize);
    window.addEventListener('resize', handleResize);

    // Paint initial static dot matrix frame cleanly (mesh gradient off until cursor moves)
    drawFrame(0);

    return () => {
      isRunning = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointercancel', onPointerLeave);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, [resolvedTheme, prefersReduced]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Dense Interactive Warp-Wave Dot Matrix + Cursor-Triggered Mesh Glow */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
