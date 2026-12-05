"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Flame, Hand, RotateCcw, Wind, X } from "lucide-react";
import { soundEngine } from "@/lib/sound";

interface LighterOverlayProps {
  open: boolean;
  containerRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onBurnStatsChange: (stats: { lit: boolean; burnPct: number; intensity: number }) => void;
  restoreSignal: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  kind: "spark" | "smoke" | "ash" | "lick";
}

const CELL = 3;

function hash2D(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbmNoise(x: number, y: number): number {
  return (
    valueNoise(x, y) * 0.56 +
    valueNoise(x * 2.13 + 17.3, y * 2.13 + 9.1) * 0.29 +
    valueNoise(x * 4.41 + 5.7, y * 4.41 + 31.4) * 0.15
  );
}

export default function LighterOverlay({
  open,
  containerRef,
  onClose,
  onBurnStatsChange,
  restoreSignal,
}: LighterOverlayProps) {
  const burnCanvasRef = useRef<HTMLCanvasElement>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const imageDataRef = useRef<ImageData | null>(null);

  const [lit, setLit] = useState(true);
  const [touchBurnMode, setTouchBurnMode] = useState(true);
  const [burnPct, setBurnPct] = useState(0);
  const [pos, setPos] = useState({ x: 185, y: 460 });
  const [wheelKick, setWheelKick] = useState(false);

  const gridRef = useRef<{
    cols: number;
    rows: number;
    noise: Float32Array;
    heat: Float32Array;
    char: Float32Array;
    ember: Float32Array;
  } | null>(null);

  const posRef = useRef({ x: 185, y: 460 });
  const velRef = useRef({ vx: 0, vy: 0 });
  const litRef = useRef(true);
  const pressingRef = useRef(false);
  const draggingLighterRef = useRef(false);
  const dragOffsetRef = useRef({ dx: 0, dy: 0 });
  const particlesRef = useRef<Particle[]>([]);
  const lastStatsSyncRef = useRef(0);
  const burnPctRef = useRef(0);

  const spawnSparks = useCallback((x: number, y: number, count = 16) => {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.55 + (Math.random() - 0.5) * 1.9;
      const speed = 2.2 + Math.random() * 4.8;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 1.2 + Math.random() * 1.8,
        life: 1,
        maxLife: 0.25 + Math.random() * 0.3,
        kind: "spark",
      });
    }
  }, []);

  const initGrid = useCallback((width: number, height: number) => {
    const cols = Math.max(24, Math.ceil(width / CELL));
    const rows = Math.max(24, Math.ceil(height / CELL));
    const len = cols * rows;
    const noise = new Float32Array(len);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        noise[r * cols + c] = fbmNoise(c * 0.095, r * 0.095);
      }
    }
    gridRef.current = {
      cols,
      rows,
      noise,
      heat: new Float32Array(len),
      char: new Float32Array(len),
      ember: new Float32Array(len),
    };

    const offscreen = document.createElement("canvas");
    offscreen.width = cols;
    offscreen.height = rows;
    offscreenRef.current = offscreen;
    const octx = offscreen.getContext("2d");
    imageDataRef.current = octx ? octx.createImageData(cols, rows) : null;
  }, []);

  const restoreAll = useCallback(
    (silent = false) => {
      if (!silent) {
        soundEngine.playExtinguish();
      }
      const g = gridRef.current;
      if (g) {
        g.heat.fill(0);
        g.char.fill(0);
        g.ember.fill(0);
      }
      particlesRef.current = [];
      burnPctRef.current = 0;
      setBurnPct(0);
      onBurnStatsChange({ lit: litRef.current, burnPct: 0, intensity: 0 });
      const bCanvas = burnCanvasRef.current;
      const bCtx = bCanvas?.getContext("2d");
      if (bCanvas && bCtx) {
        bCtx.clearRect(0, 0, bCanvas.width, bCanvas.height);
      }
      soundEngine.updateBurnIntensity(0, false);
    },
    [onBurnStatsChange]
  );

  useEffect(() => {
    if (restoreSignal > 0) {
      restoreAll(false);
    }
  }, [restoreSignal, restoreAll]);

  const strikeLighter = useCallback(() => {
    setWheelKick(true);
    window.setTimeout(() => setWheelKick(false), 180);
    setLit((prev) => {
      const next = !prev;
      litRef.current = next;
      if (next) {
        soundEngine.playLighterFlick();
        soundEngine.startBurnLoop();
        spawnSparks(posRef.current.x, posRef.current.y - 66, 18);
      } else {
        soundEngine.playLighterClose();
      }
      return next;
    });
  }, [spawnSparks]);

  // Initialize lighter position, canvas & audio on open
  useEffect(() => {
    if (!open) {
      soundEngine.stopBurnLoop();
      return;
    }
    const el = containerRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const startPos = { x: rect.width * 0.5, y: rect.height * 0.58 };
      posRef.current = startPos;
      setPos(startPos);
      initGrid(rect.width, rect.height);
    }
    litRef.current = true;
    setLit(true);
    setTouchBurnMode(true);
    soundEngine.playLighterFlick();
    soundEngine.startBurnLoop();
    spawnSparks(posRef.current.x, posRef.current.y - 66, 18);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        strikeLighter();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    // Shake-to-extinguish easter egg on mobile sensors
    let lastShake = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
      if (mag > 36 && Date.now() - lastShake > 1200) {
        lastShake = Date.now();
        restoreAll(false);
      }
    };
    window.addEventListener("devicemotion", onMotion);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("devicemotion", onMotion);
      soundEngine.stopBurnLoop();
    };
  }, [open, containerRef, initGrid, spawnSparks, strikeLighter, restoreAll]);

  // Keep canvases matched to container bounds
  useEffect(() => {
    if (!open) return;
    const syncSize = () => {
      const el = containerRef.current;
      const bCanvas = burnCanvasRef.current;
      const fCanvas = fxCanvasRef.current;
      if (!el || !bCanvas || !fCanvas) return;
      const rect = el.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      if (bCanvas.width !== w || bCanvas.height !== h) {
        bCanvas.width = w;
        bCanvas.height = h;
        fCanvas.width = w;
        fCanvas.height = h;
        initGrid(w, h);
      }
    };
    syncSize();
    window.addEventListener("resize", syncSize);
    return () => window.removeEventListener("resize", syncSize);
  }, [open, containerRef, initGrid]);

  // 60fps Fractal Paper-Burn + Flame + Particle Simulation
  useEffect(() => {
    if (!open) return;
    let raf = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const g = gridRef.current;
      const bCanvas = burnCanvasRef.current;
      const fCanvas = fxCanvasRef.current;
      const offscreen = offscreenRef.current;
      const imgData = imageDataRef.current;

      velRef.current.vx *= 0.84;
      velRef.current.vy *= 0.84;

      const nozzleX = posRef.current.x;
      const nozzleY = posRef.current.y - 68;
      const flameTipX = nozzleX - velRef.current.vx * 0.7;
      const flameTipY = nozzleY - 26;
      const activelyBurning = litRef.current && (pressingRef.current || draggingLighterRef.current);

      let activeEmberCells = 0;
      let burnedCells = 0;

      if (g && bCanvas && offscreen && imgData) {
        const { cols, rows, noise, heat, char, ember } = g;

        // 1. Inject heat at flame tip when dragging or holding
        if (activelyBurning) {
          const cx = Math.round(flameTipX / CELL);
          const cy = Math.round(flameTipY / CELL);
          const rx = 7;
          const ry = 9;
          const rMin = Math.max(1, cy - ry);
          const rMax = Math.min(rows - 2, cy + ry);
          const cMin = Math.max(1, cx - rx);
          const cMax = Math.min(cols - 2, cx + rx);

          for (let r = rMin; r <= rMax; r++) {
            for (let c = cMin; c <= cMax; c++) {
              const dx = (c - cx) / rx;
              const dy = (r - cy) / ry;
              const dist = Math.hypot(dx, dy);
              if (dist < 1) {
                const idx = r * cols + c;
                const falloff = (1 - dist) * (1 - dist);
                const jitter = 0.55 + noise[idx] * 0.95;
                heat[idx] = Math.min(1.5, heat[idx] + falloff * jitter * dt * 4.4);
              }
            }
          }
        }

        // 2. Propagate fire slightly outward & update char/ember/heat
        const data = imgData.data;
        const totalCells = cols * rows;

        for (let r = 1; r < rows - 1; r++) {
          const rowOff = r * cols;
          for (let c = 1; c < cols - 1; c++) {
            const idx = rowOff + c;
            let h = heat[idx];
            if (h > 0.01) {
              const ch = char[idx];
              if (h > 0.24 && ch < 1.0) {
                const growth = dt * (0.45 + h * 0.65) * (0.55 + noise[idx] * 0.9);
                const nextCh = Math.min(1.0, ch + growth);
                char[idx] = nextCh;

                // Ignite active ember rim
                const burnFront = nextCh + (noise[idx] - 0.5) * 0.25;
                if (burnFront >= 0.42 && burnFront <= 0.62) {
                  ember[idx] = Math.min(1.0, ember[idx] + dt * 5.2);
                }

                // Radiate subtle creeping flame upward and sideways
                if (h > 0.42 && Math.random() < 0.22) {
                  const spreadUp = (r - 1) * cols + c;
                  const spreadL = rowOff + c - 1;
                  const spreadR = rowOff + c + 1;
                  heat[spreadUp] = Math.min(1.2, heat[spreadUp] + dt * 0.68 * noise[spreadUp]);
                  heat[spreadL] = Math.min(1.2, heat[spreadL] + dt * 0.36 * noise[spreadL]);
                  heat[spreadR] = Math.min(1.2, heat[spreadR] + dt * 0.36 * noise[spreadR]);
                }
              }
              h *= 0.965;
              if (h < 0.005) h = 0;
              heat[idx] = h;
            }

            if (ember[idx] > 0.01) {
              ember[idx] = Math.max(0, ember[idx] - dt * 0.46);
              if (ember[idx] > 0.16) activeEmberCells++;
            }

            // 3. Shade pixel via fractal threshold
            const p = idx * 4;
            const ch = char[idx];
            if (ch <= 0.01) {
              data[p + 3] = 0;
              continue;
            }

            const b = ch + (noise[idx] - 0.5) * 0.26;
            if (b < 0.23) {
              data[p + 3] = 0;
            } else if (b < 0.38) {
              // Warm toasted scorch halo
              const t = (b - 0.23) / 0.15;
              data[p] = Math.round(105 - t * 65);
              data[p + 1] = Math.round(52 - t * 36);
              data[p + 2] = Math.round(18 - t * 12);
              data[p + 3] = Math.round(t * 168);
            } else if (b < 0.49) {
              // Carbonized dark paper edge
              const t = (b - 0.38) / 0.11;
              data[p] = Math.round(28 - t * 14);
              data[p + 1] = Math.round(15 - t * 7);
              data[p + 2] = Math.round(10 - t * 4);
              data[p + 3] = Math.round(180 + t * 60);
            } else if (b < 0.58) {
              // Glowing incandescent ember contour or cooled charcoal rim
              burnedCells++;
              const em = ember[idx];
              if (em > 0.05) {
                const pulse = Math.min(1, em * (0.85 + 0.3 * Math.sin(now * 0.025 + idx)));
                data[p] = Math.min(255, Math.round(190 + pulse * 65));
                data[p + 1] = Math.round(40 + pulse * pulse * 175);
                data[p + 2] = Math.round(pulse > 0.72 ? (pulse - 0.72) * 450 : 6);
                data[p + 3] = 248;

                // Occasionally emit rising sparks/licks from hot active front
                if (pulse > 0.65 && Math.random() < 0.012 && particlesRef.current.length < 180) {
                  particlesRef.current.push({
                    x: c * CELL,
                    y: r * CELL,
                    vx: (Math.random() - 0.5) * 0.7,
                    vy: -1.1 - Math.random() * 1.6,
                    size: 3 + Math.random() * 4,
                    life: 1,
                    maxLife: 0.28 + Math.random() * 0.24,
                    kind: Math.random() < 0.28 ? "spark" : "lick",
                  });
                }
              } else {
                const ash = Math.round(14 + noise[idx] * 14);
                data[p] = ash;
                data[p + 1] = ash - 2;
                data[p + 2] = ash;
                data[p + 3] = 240;
              }
            } else {
              // Burned-through charred cavity with subtle fibrous ash texture
              burnedCells++;
              const ash = Math.round(6 + noise[idx] * 15);
              data[p] = ash;
              data[p + 1] = ash;
              data[p + 2] = ash + 1;
              data[p + 3] = 242;

              if (ember[idx] > 0.2 && Math.random() < 0.002 && particlesRef.current.length < 180) {
                particlesRef.current.push({
                  x: c * CELL,
                  y: r * CELL,
                  vx: (Math.random() - 0.5) * 0.8,
                  vy: -0.75 - Math.random() * 1.1,
                  size: 5 + Math.random() * 8,
                  life: 1,
                  maxLife: 0.7 + Math.random() * 0.5,
                  kind: "smoke",
                });
              }
            }
          }
        }

        const octx = offscreen.getContext("2d");
        const bCtx = bCanvas.getContext("2d");
        if (octx && bCtx) {
          octx.putImageData(imgData, 0, 0);
          bCtx.clearRect(0, 0, bCanvas.width, bCanvas.height);
          bCtx.imageSmoothingEnabled = true;
          bCtx.drawImage(offscreen, 0, 0, bCanvas.width, bCanvas.height);
        }

        const nextPct = Math.min(100, Math.round((burnedCells / totalCells) * 100));
        if (nextPct !== burnPctRef.current) {
          burnPctRef.current = nextPct;
          setBurnPct(nextPct);
        }
      }

      // Sync audio burn intensity
      const fireIntensity = Math.min(1, activeEmberCells / 260);
      soundEngine.updateBurnIntensity(fireIntensity, activelyBurning);
      if (now - lastStatsSyncRef.current > 240) {
        lastStatsSyncRef.current = now;
        onBurnStatsChange({
          lit: litRef.current,
          burnPct: burnPctRef.current,
          intensity: fireIntensity,
        });
      }

      // 4. Render smooth procedural lighter flame + embers + smoke on fxCanvas
      if (fCanvas) {
        const fCtx = fCanvas.getContext("2d");
        if (fCtx) {
          fCtx.clearRect(0, 0, fCanvas.width, fCanvas.height);

          // Procedural realistic lighter flame at nozzle
          if (litRef.current) {
            const sway = Math.max(-14, Math.min(14, -velRef.current.vx * 1.15)) +
              Math.sin(now * 0.022) * 1.6 +
              Math.cos(now * 0.039) * 1.1;
            const flameH = 44 + Math.sin(now * 0.031) * 3.5;

            // Warm ambient glow around flame
            fCtx.save();
            const halo = fCtx.createRadialGradient(
              nozzleX + sway * 0.3,
              nozzleY - flameH * 0.45,
              2,
              nozzleX + sway * 0.3,
              nozzleY - flameH * 0.45,
              64
            );
            halo.addColorStop(0, "rgba(255, 175, 70, 0.36)");
            halo.addColorStop(0.5, "rgba(255, 95, 20, 0.12)");
            halo.addColorStop(1, "rgba(0, 0, 0, 0)");
            fCtx.globalCompositeOperation = "screen";
            fCtx.fillStyle = halo;
            fCtx.beginPath();
            fCtx.arc(nozzleX + sway * 0.3, nozzleY - flameH * 0.45, 64, 0, Math.PI * 2);
            fCtx.fill();

            // Outer translucent amber-orange flame teardrop
            const outerGrad = fCtx.createLinearGradient(nozzleX, nozzleY, nozzleX + sway, nozzleY - flameH);
            outerGrad.addColorStop(0, "rgba(255, 120, 20, 0.92)");
            outerGrad.addColorStop(0.45, "rgba(255, 185, 55, 0.88)");
            outerGrad.addColorStop(1, "rgba(255, 110, 15, 0)");
            fCtx.fillStyle = outerGrad;
            fCtx.beginPath();
            fCtx.moveTo(nozzleX - 7.5, nozzleY);
            fCtx.bezierCurveTo(
              nozzleX - 11,
              nozzleY - flameH * 0.35,
              nozzleX + sway * 0.5 - 5,
              nozzleY - flameH * 0.72,
              nozzleX + sway,
              nozzleY - flameH
            );
            fCtx.bezierCurveTo(
              nozzleX + sway * 0.5 + 5,
              nozzleY - flameH * 0.72,
              nozzleX + 11,
              nozzleY - flameH * 0.35,
              nozzleX + 7.5,
              nozzleY
            );
            fCtx.closePath();
            fCtx.fill();

            // Inner white-gold core
            const innerH = flameH * 0.62;
            const innerGrad = fCtx.createLinearGradient(nozzleX, nozzleY, nozzleX + sway * 0.45, nozzleY - innerH);
            innerGrad.addColorStop(0, "rgba(255, 250, 225, 0.98)");
            innerGrad.addColorStop(0.65, "rgba(255, 220, 115, 0.85)");
            innerGrad.addColorStop(1, "rgba(255, 190, 65, 0)");
            fCtx.fillStyle = innerGrad;
            fCtx.beginPath();
            fCtx.moveTo(nozzleX - 4.2, nozzleY);
            fCtx.bezierCurveTo(
              nozzleX - 5.5,
              nozzleY - innerH * 0.4,
              nozzleX + sway * 0.3 - 2.5,
              nozzleY - innerH * 0.75,
              nozzleX + sway * 0.45,
              nozzleY - innerH
            );
            fCtx.bezierCurveTo(
              nozzleX + sway * 0.3 + 2.5,
              nozzleY - innerH * 0.75,
              nozzleX + 5.5,
              nozzleY - innerH * 0.4,
              nozzleX + 4.2,
              nozzleY
            );
            fCtx.closePath();
            fCtx.fill();

            // Blue oxygen base cup
            const blueGrad = fCtx.createRadialGradient(nozzleX, nozzleY - 4, 1, nozzleX, nozzleY - 6, 10);
            blueGrad.addColorStop(0, "rgba(110, 195, 255, 0.95)");
            blueGrad.addColorStop(0.6, "rgba(45, 130, 255, 0.55)");
            blueGrad.addColorStop(1, "rgba(30, 90, 255, 0)");
            fCtx.fillStyle = blueGrad;
            fCtx.beginPath();
            fCtx.ellipse(nozzleX, nozzleY - 5, 5.5, 9, 0, 0, Math.PI * 2);
            fCtx.fill();
            fCtx.restore();

            if (activelyBurning && Math.random() < 0.25 && particlesRef.current.length < 180) {
              particlesRef.current.push({
                x: flameTipX + (Math.random() - 0.5) * 8,
                y: flameTipY - 8,
                vx: (Math.random() - 0.5) * 0.9,
                vy: -0.9 - Math.random() * 1.1,
                size: 5 + Math.random() * 6,
                life: 1,
                maxLife: 0.6 + Math.random() * 0.4,
                kind: "smoke",
              });
            }
          }

          // Update & draw secondary sparks/licks/smoke/ash
          const ps = particlesRef.current;
          for (let i = ps.length - 1; i >= 0; i--) {
            const p = ps[i];
            p.life -= dt / p.maxLife;
            if (p.life <= 0) {
              ps.splice(i, 1);
              continue;
            }
            p.x += p.vx;
            p.y += p.vy;

            if (p.kind === "spark") {
              p.vy += 0.08;
              fCtx.fillStyle = `rgba(255, 215, 105, ${p.life})`;
              fCtx.beginPath();
              fCtx.arc(p.x, p.y, Math.max(0.5, p.size * p.life), 0, Math.PI * 2);
              fCtx.fill();
            } else if (p.kind === "lick") {
              fCtx.save();
              fCtx.globalCompositeOperation = "screen";
              const r = p.size * (0.5 + p.life * 0.6);
              const lg = fCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
              lg.addColorStop(0, `rgba(255, 220, 110, ${p.life * 0.8})`);
              lg.addColorStop(0.5, `rgba(255, 95, 18, ${p.life * 0.55})`);
              lg.addColorStop(1, "rgba(0,0,0,0)");
              fCtx.fillStyle = lg;
              fCtx.beginPath();
              fCtx.arc(p.x, p.y, r, 0, Math.PI * 2);
              fCtx.fill();
              fCtx.restore();
            } else if (p.kind === "smoke") {
              p.size += dt * 11;
              p.vx += (Math.random() - 0.5) * 0.1;
              fCtx.fillStyle = `rgba(38, 36, 42, ${p.life * 0.2})`;
              fCtx.beginPath();
              fCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
              fCtx.fill();
            }
          }
        }
      }

      raf = window.requestAnimationFrame(step);
    };

    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [open, onBurnStatsChange]);

  const moveLighterTo = useCallback(
    (clientX: number, clientY: number, offsetX = 0, offsetY = 0) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nx = Math.max(26, Math.min(rect.width - 26, clientX - rect.left - offsetX));
      const ny = Math.max(92, Math.min(rect.height - 20, clientY - rect.top - offsetY));
      velRef.current = {
        vx: nx - posRef.current.x,
        vy: ny - posRef.current.y,
      };
      posRef.current = { x: nx, y: ny };
      setPos({ x: nx, y: ny });
    },
    [containerRef]
  );

  const onCapturePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pressingRef.current = true;
    // Place flame tip (~94px above lighter body center) right under the user's cursor/thumb
    moveLighterTo(e.clientX, e.clientY + 94);
    if (!litRef.current) {
      strikeLighter();
    }
  };

  const onCapturePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pressingRef.current) return;
    moveLighterTo(e.clientX, e.clientY + 94);
  };

  const onCapturePointerUp = () => {
    pressingRef.current = false;
  };

  const onLighterPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest(".lighterWheelBtn")) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    draggingLighterRef.current = true;
    pressingRef.current = true;
    dragOffsetRef.current = {
      dx: e.clientX - rect.left - posRef.current.x,
      dy: e.clientY - rect.top - posRef.current.y,
    };
  };

  const onLighterPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingLighterRef.current) return;
    moveLighterTo(e.clientX, e.clientY, dragOffsetRef.current.dx, dragOffsetRef.current.dy);
  };

  const onLighterPointerUp = () => {
    draggingLighterRef.current = false;
    pressingRef.current = false;
  };

  if (!open) return null;

  return (
    <>
      <canvas ref={burnCanvasRef} className="lighterCanvas scorchLayer" aria-hidden="true" />
      <canvas ref={fxCanvasRef} className="lighterCanvas fireLayer" aria-hidden="true" />

      {touchBurnMode && (
        <div
          className="lighterCaptureLayer"
          onPointerDown={onCapturePointerDown}
          onPointerMove={onCapturePointerMove}
          onPointerUp={onCapturePointerUp}
          onPointerCancel={onCapturePointerUp}
          aria-label="Drag and hold anywhere to burn"
        />
      )}

      {/* Clean Precision Pocket Lighter */}
      <div
        className={`lighterUnit ${lit ? "isLit" : ""}`}
        style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
        onPointerDown={onLighterPointerDown}
        onPointerMove={onLighterPointerMove}
        onPointerUp={onLighterPointerUp}
        onPointerCancel={onLighterPointerUp}
      >
        <svg className="lighterSvg" viewBox="0 0 64 132" aria-hidden="true">
          <defs>
            <linearGradient id="lighterMetalHood" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#646a77" />
              <stop offset="28%" stopColor="#e5e9f2" />
              <stop offset="56%" stopColor="#9aa1b0" />
              <stop offset="85%" stopColor="#ced4e0" />
              <stop offset="100%" stopColor="#565c68" />
            </linearGradient>
            <linearGradient id="lighterShellBody" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#14161d" />
              <stop offset="24%" stopColor="#2c303d" />
              <stop offset="68%" stopColor="#171921" />
              <stop offset="100%" stopColor="#0c0d12" />
            </linearGradient>
            <linearGradient id="lighterGasBtn" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#d95830" />
              <stop offset="100%" stopColor="#8c230c" />
            </linearGradient>
          </defs>

          {/* Gas valve / nozzle */}
          <rect x="27" y="4" width="10" height="8" rx="2" fill="#3a3f4b" />
          <rect x="30" y="1" width="4" height="5" rx="1" fill="#b8c0cf" />

          {/* Brushed stainless windguard hood */}
          <path
            d="M15 10 C15 6, 49 6, 49 10 L50 38 H14 Z"
            fill="url(#lighterMetalHood)"
            stroke="rgba(255,255,255,0.38)"
            strokeWidth="0.8"
          />
          {/* Windguard air vents */}
          <ellipse cx="24" cy="21" rx="2.4" ry="4.2" fill="#181b22" />
          <ellipse cx="32" cy="21" rx="2.4" ry="4.2" fill="#181b22" />
          <ellipse cx="40" cy="21" rx="2.4" ry="4.2" fill="#181b22" />

          {/* Depressible gas lever */}
          <rect
            x="40"
            y={lit ? 31 : 27}
            width="13"
            height="7"
            rx="2.5"
            fill="url(#lighterGasBtn)"
          />

          {/* Matte obsidian sleeve body */}
          <path
            d="M12 38 H52 V114 C52 123, 46 128, 32 128 C18 128, 12 123, 12 114 Z"
            fill="url(#lighterShellBody)"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="0.9"
          />
          {/* Subtle vertical bevel reflection */}
          <rect x="17" y="42" width="3" height="76" rx="1.5" fill="rgba(255,255,255,0.08)" />
          {/* Metallic base plate */}
          <path
            d="M14 118 C18 125, 46 125, 50 118 L48 124 C43 128, 21 128, 16 124 Z"
            fill="#5f6675"
            opacity="0.7"
          />
        </svg>

        {/* Tactile spark wheel button ("Strike it. It pushes back.") */}
        <button
          type="button"
          className={`lighterWheelBtn ${wheelKick ? "kicked" : ""}`}
          aria-label={lit ? "Turn off lighter" : "Strike lighter"}
          onClick={(e) => {
            e.stopPropagation();
            strikeLighter();
          }}
        />
      </div>

      {/* Compact Studio Lighter HUD */}
      <div className="lighterHud" role="toolbar" aria-label="Lighter controls">
        <button
          type="button"
          className={touchBurnMode ? "active" : ""}
          onClick={() => {
            soundEngine.playToggle(!touchBurnMode);
            setTouchBurnMode((v) => !v);
          }}
        >
          {touchBurnMode ? <Flame size={13} /> : <Hand size={13} />}
          <span>{touchBurnMode ? "Burn" : "Browse"}</span>
        </button>

        <button type="button" onClick={strikeLighter}>
          <Wind size={13} />
          <span>{lit ? "Snuff" : "Strike"}</span>
        </button>

        <button type="button" onClick={() => restoreAll(false)}>
          <RotateCcw size={13} />
          <span>{burnPct > 0 ? `Restore (${burnPct}%)` : "Restore"}</span>
        </button>

        <button
          type="button"
          className="closeLighterBtn"
          onClick={() => {
            restoreAll(true);
            soundEngine.playLighterClose();
            soundEngine.stopBurnLoop();
            onClose();
          }}
          aria-label="Close Lighter"
        >
          <X size={13} />
        </button>
      </div>
    </>
  );
}
