"use client";

import { useEffect, useState } from "react";
import { Flag, Pause, Play, RotateCcw } from "lucide-react";
import { soundEngine } from "@/lib/sound";

interface FocusAppProps {
  remainingSec: number;
  totalSec: number;
  running: boolean;
  onStartPause: () => void;
  onSelectPreset: (seconds: number, label: string) => void;
  onReset: () => void;
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function FocusApp({
  remainingSec,
  totalSec,
  running,
  onStartPause,
  onSelectPreset,
  onReset,
}: FocusAppProps) {
  const [tab, setTab] = useState<"pomodoro" | "stopwatch">("pomodoro");
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<string[]>([]);

  useEffect(() => {
    if (!swRunning) return;
    const start = performance.now() - swMs;
    const id = window.setInterval(() => {
      setSwMs(Math.round(performance.now() - start));
    }, 50);
    return () => window.clearInterval(id);
  }, [swRunning, swMs]);

  const progress = totalSec > 0 ? Math.max(0, Math.min(1, remainingSec / totalSec)) : 0;
  const circumference = 2 * Math.PI * 76;

  const formatSw = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const cs = Math.floor((ms % 1000) / 10);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
  };

  return (
    <div className="contentView focusView">
      <div className="browserTabs">
        <button
          type="button"
          className={tab === "pomodoro" ? "active" : ""}
          onClick={() => {
            soundEngine.playTap();
            setTab("pomodoro");
          }}
        >
          Focus Timer
        </button>
        <button
          type="button"
          className={tab === "stopwatch" ? "active" : ""}
          onClick={() => {
            soundEngine.playTap();
            setTab("stopwatch");
          }}
        >
          Stopwatch
        </button>
      </div>

      {tab === "pomodoro" ? (
        <div className="focusCard glassCard">
          <div className="focusRingWrap">
            <svg viewBox="0 0 180 180" className="focusRing">
              <circle cx="90" cy="90" r="76" className="focusRingTrack" />
              <circle
                cx="90"
                cy="90"
                r="76"
                className="focusRingBar"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
              />
            </svg>
            <div className="focusTimeText">
              <strong>{formatClock(remainingSec)}</strong>
              <small>{running ? "ACTIVE SESSION" : "READY"}</small>
            </div>
          </div>

          <div className="focusPresets">
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                onSelectPreset(25 * 60, "Focus 25m");
              }}
            >
              25m Focus
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                onSelectPreset(15 * 60, "Deep 15m");
              }}
            >
              15m Deep
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                onSelectPreset(5 * 60, "Break 5m");
              }}
            >
              5m Break
            </button>
          </div>

          <div className="focusActions">
            <button type="button" className="focusPrimaryBtn" onClick={onStartPause}>
              {running ? <Pause size={16} /> : <Play size={16} />}
              <span>{running ? "Pause" : "Start"}</span>
            </button>
            <button type="button" className="focusResetBtn" onClick={onReset} aria-label="Reset timer">
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
      ) : (
        <div className="focusCard glassCard">
          <div className="stopwatchReadout">{formatSw(swMs)}</div>
          <div className="focusActions">
            <button
              type="button"
              className="focusPrimaryBtn"
              onClick={() => {
                soundEngine.playToggle(!swRunning);
                setSwRunning((v) => !v);
              }}
            >
              {swRunning ? <Pause size={16} /> : <Play size={16} />}
              <span>{swRunning ? "Stop" : "Start"}</span>
            </button>
            <button
              type="button"
              className="focusResetBtn"
              onClick={() => {
                soundEngine.playTap();
                if (swRunning) {
                  setLaps((prev) => [formatSw(swMs), ...prev].slice(0, 8));
                } else {
                  setSwMs(0);
                  setLaps([]);
                }
              }}
              aria-label={swRunning ? "Record lap" : "Reset stopwatch"}
            >
              {swRunning ? <Flag size={16} /> : <RotateCcw size={16} />}
            </button>
          </div>
          {laps.length > 0 && (
            <div className="lapList">
              {laps.map((lap, idx) => (
                <div className="listRow" key={`${lap}-${idx}`}>
                  <span>LAP {laps.length - idx}</span>
                  <strong>{lap}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
