"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, Sparkles } from "lucide-react";
import { soundEngine } from "@/lib/sound";

type FilterMode = "normal" | "noir" | "cyber" | "warm";

export default function CameraApp() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [liveReady, setLiveReady] = useState(false);
  const [fallbackReason, setFallbackReason] = useState("Initializing lens…");
  const [filter, setFilter] = useState<FilterMode>("normal");
  const [zoom, setZoom] = useState<0.5 | 1 | 2>(1);
  const [flashBlink, setFlashBlink] = useState(false);
  const [shots, setShots] = useState<string[]>([]);

  useEffect(() => {
    let active = true;

    const startCamera = async () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setLiveReady(false);
        setFallbackReason("Simulated lens active (camera API unavailable)");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setLiveReady(true);
        setFallbackReason("");
      } catch {
        if (active) {
          setLiveReady(false);
          setFallbackReason("Simulated Studio Lens · Allow camera permission for live feed");
        }
      }
    };

    void startCamera();

    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [facing]);

  const capture = () => {
    soundEngine.playShutter();
    setFlashBlink(true);
    window.setTimeout(() => setFlashBlink(false), 160);

    const canvas = document.createElement("canvas");
    canvas.width = 360;
    canvas.height = 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (liveReady && videoRef.current && videoRef.current.readyState >= 2) {
      ctx.filter =
        filter === "noir"
          ? "grayscale(1) contrast(1.2)"
          : filter === "cyber"
            ? "hue-rotate(45deg) saturate(1.5)"
            : filter === "warm"
              ? "sepia(0.35) saturate(1.25)"
              : "none";
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    } else {
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, filter === "noir" ? "#1d1d22" : "#30235e");
      grad.addColorStop(0.5, filter === "warm" ? "#7e4a3b" : "#184f5c");
      grad.addColorStop(1, "#090a10");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "600 18px sans-serif";
      ctx.fillText("PROFILE.OS // STUDIO", 24, 52);
      ctx.font = "12px monospace";
      ctx.fillText(new Date().toLocaleTimeString(), 24, 78);
    }

    setShots((prev) => [canvas.toDataURL("image/jpeg", 0.8), ...prev].slice(0, 4));
  };

  return (
    <div className="contentView cameraView">
      <div className={`cameraViewfinder filter-${filter}`}>
        <video
          ref={videoRef}
          className={liveReady ? "cameraFeed" : "cameraFeed hidden"}
          style={{ transform: `scale(${zoom})` }}
          muted
          playsInline
        />
        {!liveReady && (
          <div className="cameraSimFeed" style={{ transform: `scale(${zoom})` }}>
            <div className="cameraReticle" />
            <Sparkles size={22} />
            <small>{fallbackReason}</small>
          </div>
        )}
        {flashBlink && <div className="cameraFlash" />}
        <div className="cameraGridLines" aria-hidden="true" />
        <div className="cameraZoomBar">
          {([0.5, 1, 2] as const).map((z) => (
            <button
              type="button"
              key={z}
              className={zoom === z ? "active" : ""}
              onClick={() => {
                soundEngine.playTap();
                setZoom(z);
              }}
            >
              {z}×
            </button>
          ))}
        </div>
      </div>

      <div className="cameraFilters">
        {(["normal", "noir", "cyber", "warm"] as const).map((f) => (
          <button
            type="button"
            key={f}
            className={filter === f ? "active" : ""}
            onClick={() => {
              soundEngine.playTap();
              setFilter(f);
            }}
          >
            {f.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="cameraControls">
        <div className="cameraThumb">
          {shots[0] ? <img src={shots[0]} alt="Captured preview" /> : <Camera size={16} />}
        </div>
        <button type="button" className="cameraShutter" onClick={capture} aria-label="Capture photo">
          <span />
        </button>
        <button
          type="button"
          className="cameraFlip"
          onClick={() => {
            soundEngine.playTap();
            setFacing((v) => (v === "environment" ? "user" : "environment"));
          }}
          aria-label="Flip camera"
        >
          <RefreshCw size={18} />
        </button>
      </div>
    </div>
  );
}
