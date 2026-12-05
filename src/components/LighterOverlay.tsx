"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Flame, Hand, RotateCcw, Sparkles, X } from "lucide-react";
import { soundEngine } from "@/lib/sound";

interface LighterOverlayProps {
  open: boolean;
  containerRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onBurnStatsChange: (stats: { lit: boolean; burnCount: number; intensity: number }) => void;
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
  kind: "flame" | "spark" | "smoke" | "ash";
}

interface FireSpot {
  x: number;
  y: number;
  radius: number;
  heat: number;
}

const BURNABLE_SELECTOR = [
  ".repoCard",
  ".widget",
  ".appIcon",
  ".listRow",
  ".musicTrack",
  ".nowPlayingCard",
  ".socialTerminal",
  ".terminalApp",
  ".browserCard",
  ".browserVideoBox",
  ".noteCard",
  ".calcDisplay",
  ".calcGrid button",
  ".cameraViewfinder",
  ".lockClock",
  ".wallpaperVideo",
  ".bootVideo",
  ".contentView h1",
  ".contentView p",
  ".contentView a",
  "video",
  "img",
].join(",");

export default function LighterOverlay({
  open,
  containerRef,
  onClose,
  onBurnStatsChange,
  restoreSignal,
}: LighterOverlayProps) {
  const scorchCanvasRef = useRef<HTMLCanvasElement>(null);
  const fireCanvasRef = useRef<HTMLCanvasElement>(null);

  const [lit, setLit] = useState(true);
  const [touchBurnMode, setTouchBurnMode] = useState(true);
  const [burnCount, setBurnCount] = useState(0);
  const [pos, setPos] = useState({ x: 185, y: 460 });

  // Mutable animation refs so 60fps loop never resets
  const posRef = useRef({ x: 185, y: 460 });
  const velRef = useRef({ vx: 0, vy: 0 });
  const litRef = useRef(true);
  const pressingRef = useRef(false);
  const particlesRef = useRef<Particle[]>([]);
  const fireSpotsRef = useRef<FireSpot[]>([]);
  const heatMapRef = useRef<WeakMap<HTMLElement, number>>(new WeakMap());
  const burnedElsRef = useRef<Set<HTMLElement>>(new Set());
  const burnCountRef = useRef(0);
  const draggingLighterRef = useRef(false);
  const dragOffsetRef = useRef({ dx: 0, dy: 0 });
  const lastSampleTimeRef = useRef(0);
  const lastStatsSyncRef = useRef(0);

  const restoreAll = useCallback((silent = false) => {
    if (!silent) {
      soundEngine.playExtinguish();
    }
    fireSpotsRef.current = [];
    particlesRef.current = [];
    burnedElsRef.current.forEach((el) => {
      el.removeAttribute("data-burn");
      el.classList.remove("isScorched");
    });
    burnedElsRef.current.clear();
    heatMapRef.current = new WeakMap();
    burnCountRef.current = 0;
    setBurnCount(0);
    onBurnStatsChange({ lit: litRef.current, burnCount: 0, intensity: 0 });

    const scorch = scorchCanvasRef.current;
    if (scorch) {
      const ctx = scorch.getContext("2d");
      ctx?.clearRect(0, 0, scorch.width, scorch.height);
    }
    soundEngine.updateBurnIntensity(0, false);
  }, [onBurnStatsChange]);

  // Respond to external restore requests (e.g. Dynamic Island Extinguish button)
  useEffect(() => {
    if (restoreSignal > 0) {
      restoreAll(false);
    }
  }, [restoreSignal, restoreAll]);

  // Center lighter inside container when opened
  useEffect(() => {
    if (!open) {
      soundEngine.stopBurnLoop();
      return;
    }
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const initPos = { x: rect.width * 0.5, y: rect.height * 0.56 };
      posRef.current = initPos;
      setPos(initPos);
    }
    litRef.current = true;
    setLit(true);
    setTouchBurnMode(true);
    soundEngine.playLighterFlick();
    soundEngine.startBurnLoop();
    // Spawn initial spark burst
    for (let i = 0; i < 18; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
      const speed = 2.4 + Math.random() * 4.5;
      particlesRef.current.push({
        x: posRef.current.x,
        y: posRef.current.y - 68,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 1.5 + Math.random() * 2,
        life: 1,
        maxLife: 0.35 + Math.random() * 0.3,
        kind: "spark",
      });
    }
    return () => {
      soundEngine.stopBurnLoop();
    };
  }, [open, containerRef]);

  // Keep canvases sized to `.osRoot`
  useEffect(() => {
    if (!open) return;
    const syncSize = () => {
      const el = containerRef.current;
      const scorch = scorchCanvasRef.current;
      const fire = fireCanvasRef.current;
      if (!el || !scorch || !fire) return;
      const rect = el.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      if (scorch.width !== w || scorch.height !== h) {
        scorch.width = w;
        scorch.height = h;
      }
      if (fire.width !== w || fire.height !== h) {
        fire.width = w;
        fire.height = h;
      }
    };
    syncSize();
    window.addEventListener("resize", syncSize);
    return () => window.removeEventListener("resize", syncSize);
  }, [open, containerRef]);

  const toggleIgnite = useCallback(() => {
    setLit((prev) => {
      const next = !prev;
      litRef.current = next;
      if (next) {
        soundEngine.playLighterFlick();
        soundEngine.startBurnLoop();
        const flameY = posRef.current.y - 68;
        for (let i = 0; i < 16; i++) {
          const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
          const speed = 2 + Math.random() * 4;
          particlesRef.current.push({
            x: posRef.current.x,
            y: flameY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 1.5 + Math.random() * 2,
            life: 1,
            maxLife: 0.35 + Math.random() * 0.25,
            kind: "spark",
          });
        }
      } else {
        soundEngine.playLighterClose();
        soundEngine.updateBurnIntensity(fireSpotsRef.current.length * 0.08, false);
        if (fireSpotsRef.current.length === 0) {
          soundEngine.stopBurnLoop();
        }
      }
      onBurnStatsChange({
        lit: next,
        burnCount: burnCountRef.current,
        intensity: Math.min(1, fireSpotsRef.current.length / 10),
      });
      return next;
    });
  }, [onBurnStatsChange]);

  const scorchAtFlame = useCallback(
    (localX: number, localY: number, dt: number) => {
      const container = containerRef.current;
      const scorch = scorchCanvasRef.current;
      if (!container || !scorch) return;
      const rect = container.getBoundingClientRect();
      const clientX = rect.left + localX;
      const clientY = rect.top + localY;

      // Paint scorch mark on persistent canvas
      const sctx = scorch.getContext("2d");
      if (sctx) {
        const radius = 16 + Math.random() * 14;
        const grad = sctx.createRadialGradient(localX, localY, 1, localX, localY, radius);
        grad.addColorStop(0, "rgba(12, 8, 6, 0.26)");
        grad.addColorStop(0.5, "rgba(42, 22, 10, 0.14)");
        grad.addColorStop(0.82, "rgba(180, 75, 18, 0.06)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        sctx.fillStyle = grad;
        sctx.beginPath();
        sctx.arc(localX, localY, radius, 0, Math.PI * 2);
        sctx.fill();
      }

      // Check elements under the flame tip
      const elements = document.elementsFromPoint(clientX, clientY);
      let target: HTMLElement | null = null;
      for (const node of elements) {
        if (!(node instanceof HTMLElement)) continue;
        if (
          node.closest(".lighterUnit") ||
          node.closest(".lighterHud") ||
          node.closest(".dynamicIsland") ||
          node.closest(".systemPanel") ||
          node.classList.contains("lighterCanvas") ||
          node.classList.contains("lighterCaptureLayer")
        ) {
          continue;
        }
        const match = node.closest(BURNABLE_SELECTOR);
        if (match instanceof HTMLElement) {
          target = match;
          break;
        }
        if (
          node !== document.documentElement &&
          node !== document.body &&
          !node.classList.contains("osRoot") &&
          !node.classList.contains("wallpaper") &&
          !node.classList.contains("grain")
        ) {
          target = node;
          break;
        }
      }

      if (target) {
        const prevHeat = heatMapRef.current.get(target) || 0;
        const nextHeat = Math.min(1.5, prevHeat + dt * 1.15);
        heatMapRef.current.set(target, nextHeat);

        const level =
          nextHeat >= 1.18 ? "4" : nextHeat >= 0.82 ? "3" : nextHeat >= 0.48 ? "2" : nextHeat >= 0.18 ? "1" : "";

        if (level) {
          if (!burnedElsRef.current.has(target)) {
            burnedElsRef.current.add(target);
            burnCountRef.current = burnedElsRef.current.size;
            setBurnCount(burnCountRef.current);
          }
          target.setAttribute("data-burn", level);
          target.classList.add("isScorched");
        }
      }

      // Ignite persistent fire pockets along drag path when holding/dragging
      const now = performance.now();
      if (now - lastSampleTimeRef.current > 110) {
        lastSampleTimeRef.current = now;
        const nearby = fireSpotsRef.current.find(
          (s) => Math.hypot(s.x - localX, s.y - localY) < 26
        );
        if (nearby) {
          nearby.heat = Math.min(1, nearby.heat + 0.28);
          nearby.radius = Math.min(34, nearby.radius + 3);
        } else if (fireSpotsRef.current.length < 36) {
          fireSpotsRef.current.push({
            x: localX + (Math.random() - 0.5) * 8,
            y: localY + (Math.random() - 0.5) * 8,
            radius: 14 + Math.random() * 10,
            heat: 0.72,
          });
        } else {
          // Replace oldest cool spot
          fireSpotsRef.current.shift();
          fireSpotsRef.current.push({ x: localX, y: localY, radius: 16, heat: 0.75 });
        }
      }
    },
    [containerRef]
  );

  // Main 60fps Fire + Smoke + Spark physics & burn loop
  useEffect(() => {
    if (!open) return;
    let raf = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const fireCanvas = fireCanvasRef.current;
      const ctx = fireCanvas?.getContext("2d");
      const flameX = posRef.current.x;
      const flameY = posRef.current.y - 76;

      // Decay velocity smoothly
      velRef.current.vx *= 0.86;
      velRef.current.vy *= 0.86;

      const activeBurn = litRef.current && (pressingRef.current || draggingLighterRef.current);

      if (litRef.current) {
        // Emit living lighter flame particles
        for (let i = 0; i < 3; i++) {
          particlesRef.current.push({
            x: flameX + (Math.random() - 0.5) * 7,
            y: flameY + (Math.random() - 0.5) * 4,
            vx: -velRef.current.vx * 0.14 + (Math.random() - 0.5) * 0.9,
            vy: -1.8 - Math.random() * 2.2,
            size: 6 + Math.random() * 8,
            life: 1,
            maxLife: 0.28 + Math.random() * 0.2,
            kind: "flame",
          });
        }
        if (Math.random() < 0.25) {
          particlesRef.current.push({
            x: flameX + (Math.random() - 0.5) * 6,
            y: flameY - 12,
            vx: (Math.random() - 0.5) * 1.2,
            vy: -1.1 - Math.random() * 1.4,
            size: 4 + Math.random() * 5,
            life: 1,
            maxLife: 0.65 + Math.random() * 0.4,
            kind: "smoke",
          });
        }

        // Scorch what the flame touches when dragging or holding over an element
        if (pressingRef.current || draggingLighterRef.current) {
          scorchAtFlame(flameX, flameY - 10, dt);
        }
      }

      // Update and emit from ignited fire spots
      for (let i = fireSpotsRef.current.length - 1; i >= 0; i--) {
        const spot = fireSpotsRef.current[i];
        spot.heat -= dt * 0.055; // Fire burns for ~15-18s unless re-stoked
        if (spot.heat <= 0.02) {
          fireSpotsRef.current.splice(i, 1);
          continue;
        }
        if (Math.random() < spot.heat * 0.75) {
          particlesRef.current.push({
            x: spot.x + (Math.random() - 0.5) * spot.radius * 0.9,
            y: spot.y + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 0.85,
            vy: -1.3 - Math.random() * 1.9,
            size: 5 + Math.random() * (spot.radius * 0.42),
            life: 1,
            maxLife: 0.35 + Math.random() * 0.3,
            kind: "flame",
          });
        }
        if (Math.random() < spot.heat * 0.14) {
          particlesRef.current.push({
            x: spot.x + (Math.random() - 0.5) * spot.radius,
            y: spot.y,
            vx: (Math.random() - 0.5) * 2.1,
            vy: -2.0 - Math.random() * 2.6,
            size: 1.2 + Math.random() * 1.8,
            life: 1,
            maxLife: 0.45 + Math.random() * 0.35,
            kind: "spark",
          });
        }
        if (Math.random() < 0.18) {
          particlesRef.current.push({
            x: spot.x + (Math.random() - 0.5) * spot.radius * 0.7,
            y: spot.y - 14,
            vx: (Math.random() - 0.5) * 0.9,
            vy: -0.9 - Math.random() * 1.1,
            size: 6 + Math.random() * 9,
            life: 1,
            maxLife: 0.8 + Math.random() * 0.5,
            kind: "smoke",
          });
        }
      }

      // Sync audio burn intensity
      const fireIntensity = Math.min(1, fireSpotsRef.current.length / 10);
      soundEngine.updateBurnIntensity(fireIntensity, activeBurn);
      if (now - lastStatsSyncRef.current > 240) {
        lastStatsSyncRef.current = now;
        onBurnStatsChange({
          lit: litRef.current,
          burnCount: burnCountRef.current,
          intensity: fireIntensity,
        });
      }

      // Render particles
      if (ctx && fireCanvas) {
        ctx.clearRect(0, 0, fireCanvas.width, fireCanvas.height);

        // Soft glowing embers at ignited spots
        fireSpotsRef.current.forEach((spot) => {
          const glow = ctx.createRadialGradient(spot.x, spot.y, 1, spot.x, spot.y, spot.radius * 1.15);
          glow.addColorStop(0, `rgba(255, 130, 35, ${spot.heat * 0.36})`);
          glow.addColorStop(0.55, `rgba(210, 55, 10, ${spot.heat * 0.16})`);
          glow.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(spot.x, spot.y, spot.radius * 1.15, 0, Math.PI * 2);
          ctx.fill();
        });

        for (let i = particlesRef.current.length - 1; i >= 0; i--) {
          const p = particlesRef.current[i];
          p.life -= dt / p.maxLife;
          if (p.life <= 0) {
            particlesRef.current.splice(i, 1);
            continue;
          }
          p.x += p.vx;
          p.y += p.vy;

          if (p.kind === "flame") {
            p.vx += (Math.random() - 0.5) * 0.18;
            const r = p.size * (0.45 + p.life * 0.55);
            const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
            if (p.life > 0.7) {
              g.addColorStop(0, `rgba(255, 250, 210, ${p.life * 0.85})`);
              g.addColorStop(0.4, `rgba(255, 175, 45, ${p.life * 0.65})`);
            } else {
              g.addColorStop(0, `rgba(255, 120, 25, ${p.life * 0.72})`);
              g.addColorStop(0.5, `rgba(215, 48, 12, ${p.life * 0.42})`);
            }
            g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.save();
            ctx.globalCompositeOperation = "screen";
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (p.kind === "spark") {
            p.vy += 0.06;
            ctx.fillStyle = `rgba(255, 210, 95, ${p.life})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.kind === "smoke") {
            p.size += dt * 10;
            ctx.fillStyle = `rgba(45, 42, 48, ${p.life * 0.22})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [open, scorchAtFlame, onBurnStatsChange]);

  // Helper to update lighter position clamped inside OS shell
  const moveLighterTo = useCallback(
    (clientX: number, clientY: number, offsetX = 0, offsetY = 0) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nx = Math.max(28, Math.min(rect.width - 28, clientX - rect.left - offsetX));
      const ny = Math.max(105, Math.min(rect.height - 24, clientY - rect.top - offsetY));
      velRef.current = {
        vx: nx - posRef.current.x,
        vy: ny - posRef.current.y,
      };
      posRef.current = { x: nx, y: ny };
      setPos({ x: nx, y: ny });
    },
    [containerRef]
  );

  // Pointer handlers for full-screen Touch-to-Burn layer
  const onCapturePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pressingRef.current = true;
    // Position lighter so the flame tip sits right at the touch/cursor coordinate (+82px down)
    moveLighterTo(e.clientX, e.clientY + 82);
    if (!litRef.current) {
      toggleIgnite();
    }
  };

  const onCapturePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pressingRef.current) return;
    moveLighterTo(e.clientX, e.clientY + 82);
  };

  const onCapturePointerUp = () => {
    pressingRef.current = false;
  };

  // Pointer handlers directly on the Lighter hardware body (always draggable even in Navigate mode!)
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
      <canvas ref={scorchCanvasRef} className="lighterCanvas scorchLayer" aria-hidden="true" />
      <canvas ref={fireCanvasRef} className="lighterCanvas fireLayer" aria-hidden="true" />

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

      {/* Draggable Zippo-style virtual lighter */}
      <div
        className={`lighterUnit ${lit ? "isLit" : ""}`}
        style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
        onPointerDown={onLighterPointerDown}
        onPointerMove={onLighterPointerMove}
        onPointerUp={onLighterPointerUp}
        onPointerCancel={onLighterPointerUp}
      >
        {/* Flame core */}
        {lit && (
          <div className="lighterFlame" aria-hidden="true">
            <span className="flameOuter" />
            <span className="flameInner" />
            <span className="flameBlue" />
          </div>
        )}

        {/* Hinged metallic cap */}
        <div className={`lighterCap ${lit ? "open" : ""}`} />

        {/* Chimney windscreen & flint wheel */}
        <div className="lighterChimney">
          <div className="chimneyHoles">
            <span />
            <span />
            <span />
          </div>
          <button
            type="button"
            className="lighterWheelBtn"
            aria-label={lit ? "Close lighter cap" : "Strike lighter"}
            onClick={(e) => {
              e.stopPropagation();
              toggleIgnite();
            }}
          />
        </div>

        {/* Brushed metal body */}
        <div className="lighterBody">
          <span className="lighterBrand">FANGUYSS</span>
          <small>{lit ? "HOLD & DRAG" : "TAP WHEEL"}</small>
        </div>
      </div>

      {/* Floating Lighter HUD */}
      <div className="lighterHud" role="toolbar" aria-label="Lighter controls">
        <button
          type="button"
          className={touchBurnMode ? "active" : ""}
          onClick={() => {
            soundEngine.playToggle(!touchBurnMode);
            setTouchBurnMode((v) => !v);
          }}
        >
          {touchBurnMode ? <Flame size={14} /> : <Hand size={14} />}
          <span>{touchBurnMode ? "Burn Touch" : "Browse OS"}</span>
        </button>

        <button
          type="button"
          onClick={toggleIgnite}
          title={lit ? "Extinguish flame" : "Ignite lighter"}
        >
          <Sparkles size={14} />
          <span>{lit ? "Lit" : "Flick"}</span>
        </button>

        <button
          type="button"
          onClick={() => restoreAll(false)}
          title="Extinguish fire & heal portfolio"
        >
          <RotateCcw size={14} />
          <span>{burnCount > 0 ? `Heal (${burnCount})` : "Heal"}</span>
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
          aria-label="Close Lighter app"
        >
          <X size={14} />
        </button>
      </div>
    </>
  );
}
