"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Flame, Trash2 } from "lucide-react";
import { soundEngine } from "@/lib/sound";

interface SketchAppProps {
  onOpenLighter: () => void;
}

const SWATCHES = ["#f5f4f0", "#b6a4ff", "#65f5b8", "#38bdf8", "#fb7185", "#fbbf24", "#171923"];

export default function SketchApp({ onOpenLighter }: SketchAppProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef({ x: 0, y: 0 });
  const [color, setColor] = useState("#b6a4ff");
  const [brush, setBrush] = useState(5);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#10121c";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  const getLocal = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getLocal(e);
    lastRef.current = pt;
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, brush / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pt = getLocal(e);
    ctx.strokeStyle = color;
    ctx.lineWidth = brush;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(lastRef.current.x, lastRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastRef.current = pt;
  };

  const onPointerUp = () => {
    drawingRef.current = false;
  };

  const clearCanvas = () => {
    soundEngine.playTap();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.fillStyle = "#10121c";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const downloadPng = () => {
    soundEngine.playTap();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `fanguyss-sketch-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <div className="contentView sketchView">
      <div className="sketchTools">
        <div className="swatchRow">
          {SWATCHES.map((sw) => (
            <button
              type="button"
              key={sw}
              className={`swatchDot ${color === sw ? "active" : ""}`}
              style={{ background: sw }}
              onClick={() => {
                soundEngine.playTap();
                setColor(sw);
              }}
              aria-label={`Color ${sw}`}
            />
          ))}
        </div>
        <div className="sketchSizeRow">
          {[3, 6, 11].map((sz) => (
            <button
              type="button"
              key={sz}
              className={`miniReset ${brush === sz ? "activeBrush" : ""}`}
              onClick={() => {
                soundEngine.playTap();
                setBrush(sz);
              }}
            >
              {sz}px
            </button>
          ))}
          <button type="button" className="miniReset" onClick={clearCanvas} aria-label="Clear">
            <Trash2 size={13} />
          </button>
          <button type="button" className="miniReset" onClick={downloadPng} aria-label="Save">
            <Download size={13} />
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={380}
        height={360}
        className="sketchCanvas"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      <button
        type="button"
        className="panelAction browserBurnBtn"
        onClick={() => {
          soundEngine.playTap();
          onOpenLighter();
        }}
      >
        <Flame size={15} /> Burn This Drawing with Lighter
      </button>
    </div>
  );
}
