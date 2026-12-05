"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Flame,
  Flashlight,
  Music2,
  Pause,
  Play,
  RotateCcw,
  ScanFace,
  SkipBack,
  SkipForward,
  Sparkles,
  Timer,
  X,
} from "lucide-react";
import AppIcon from "./AppIcon";
import type { NotificationItem, Screen, Song } from "@/lib/types";
import { soundEngine } from "@/lib/sound";

interface DynamicIslandProps {
  activeSong: Song | null;
  isPlaying: boolean;
  onMusicControl: (action: "play" | "pause" | "next" | "previous") => void;
  onOpenScreen: (screen: Screen) => void;
  lighterOpen: boolean;
  burnStats: { lit: boolean; burnPct: number; intensity: number };
  onRestoreBurn: () => void;
  onCloseLighter: () => void;
  onOpenLighter: () => void;
  torchOn: boolean;
  onToggleTorch: () => void;
  latestNotification: NotificationItem | null;
  focusState: { running: boolean; remainingSec: number; label: string };
  onToggleFocus: () => void;
  unlockPulse: number;
  customIcons: Record<string, string>;
}

function fmtSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function DynamicIsland({
  activeSong,
  isPlaying,
  onMusicControl,
  onOpenScreen,
  lighterOpen,
  burnStats,
  onRestoreBurn,
  onCloseLighter,
  onOpenLighter,
  torchOn,
  onToggleTorch,
  latestNotification,
  focusState,
  onToggleFocus,
  unlockPulse,
  customIcons,
}: DynamicIslandProps) {
  const [expanded, setExpanded] = useState(false);
  const [toast, setToast] = useState<NotificationItem | null>(null);
  const [faceIdActive, setFaceIdActive] = useState(false);

  useEffect(() => {
    if (!latestNotification) return;
    setToast(latestNotification);
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [latestNotification]);

  useEffect(() => {
    if (unlockPulse <= 0) return;
    setFaceIdActive(true);
    const id = window.setTimeout(() => setFaceIdActive(false), 1250);
    return () => window.clearTimeout(id);
  }, [unlockPulse]);

  const mode = faceIdActive
    ? "faceid"
    : toast
      ? "toast"
      : lighterOpen
        ? "lighter"
        : isPlaying && activeSong
          ? "music"
          : focusState.running
            ? "focus"
            : torchOn
              ? "torch"
              : "idle";

  return (
    <div className="dynamicIslandWrap">
      <motion.div
        layout
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        className={`dynamicIsland mode-${mode} ${expanded ? "expanded" : ""}`}
        onClick={() => {
          soundEngine.playTap();
          if (toast?.target) {
            onOpenScreen(toast.target);
            setToast(null);
            return;
          }
          setExpanded((v) => !v);
        }}
        role="button"
        tabIndex={0}
        aria-label="Dynamic Island live status"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setExpanded((v) => !v);
          }
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {expanded ? (
            <motion.div
              key="expanded"
              className="islandExpanded"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="islandExpandedTop">
                <span className="islandTag">
                  <Sparkles size={11} /> PROFILE.OS LIVE
                </span>
                <button
                  type="button"
                  className="islandIconBtn"
                  onClick={() => setExpanded(false)}
                  aria-label="Collapse pill"
                >
                  <X size={13} />
                </button>
              </div>

              {lighterOpen && (
                <div className="islandRow">
                  <div className="islandMeta">
                    <Flame size={16} className="islandFlameIcon" />
                    <div>
                      <strong>{burnStats.lit ? "Lighter Lit" : "Lighter Closed"}</strong>
                      <small>{burnStats.burnPct}% surface charred</small>
                    </div>
                  </div>
                  <div className="islandActions">
                    <button type="button" onClick={onRestoreBurn} title="Restore burned surface">
                      <RotateCcw size={13} />
                    </button>
                    <button type="button" onClick={onCloseLighter} title="Exit lighter">
                      <X size={13} />
                    </button>
                  </div>
                </div>
              )}

              {focusState.running && (
                <div className="islandRow">
                  <div
                    className="islandMeta islandClickable"
                    onClick={() => {
                      setExpanded(false);
                      onOpenScreen("focus");
                    }}
                  >
                    <Timer size={16} className="islandFocusIcon" />
                    <div>
                      <strong>{focusState.label}</strong>
                      <small>{fmtSec(focusState.remainingSec)} remaining</small>
                    </div>
                  </div>
                  <div className="islandActions">
                    <button type="button" onClick={onToggleFocus} aria-label="Pause timer">
                      <Pause size={13} />
                    </button>
                  </div>
                </div>
              )}

              {activeSong && (
                <div className="islandRow">
                  <div
                    className="islandMeta islandClickable"
                    onClick={() => {
                      setExpanded(false);
                      onOpenScreen("music");
                    }}
                  >
                    {activeSong.coverUrl ? (
                      <img src={activeSong.coverUrl} alt="" className="islandArt" />
                    ) : (
                      <Music2 size={16} />
                    )}
                    <div>
                      <strong>{activeSong.name}</strong>
                      <small>{isPlaying ? "Playing audio" : "Paused"}</small>
                    </div>
                  </div>
                  <div className="islandActions">
                    <button type="button" onClick={() => onMusicControl("previous")} aria-label="Previous">
                      <SkipBack size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMusicControl(isPlaying ? "pause" : "play")}
                      aria-label={isPlaying ? "Pause" : "Play"}
                    >
                      {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                    </button>
                    <button type="button" onClick={() => onMusicControl("next")} aria-label="Next">
                      <SkipForward size={13} />
                    </button>
                  </div>
                </div>
              )}

              <div className="islandQuickPills">
                {!lighterOpen && (
                  <button
                    type="button"
                    onClick={() => {
                      setExpanded(false);
                      onOpenLighter();
                    }}
                  >
                    <Flame size={12} /> Lighter
                  </button>
                )}
                <button
                  type="button"
                  className={torchOn ? "active" : ""}
                  onClick={onToggleTorch}
                >
                  <Flashlight size={12} /> {torchOn ? "Torch On" : "Torch"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExpanded(false);
                    onOpenScreen("switcher");
                  }}
                >
                  Recent Apps
                </button>
              </div>
            </motion.div>
          ) : mode === "faceid" ? (
            <motion.div
              key="faceid"
              className="islandCompact"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
            >
              <ScanFace size={13} className="islandFaceIcon" />
              <span className="islandLabel">Face ID ✓</span>
            </motion.div>
          ) : mode === "toast" && toast ? (
            <motion.div
              key="toast"
              className="islandCompact"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
            >
              <AppIcon name={toast.app} customUrl={customIcons[toast.app]} size="sm" />
              <span className="islandLabel">{toast.title}</span>
            </motion.div>
          ) : mode === "lighter" ? (
            <motion.div
              key="lighter"
              className="islandCompact"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Flame size={12} className="islandFlameIcon" />
              <span className="islandLabel">
                {burnStats.burnPct > 0 ? `BURN · ${burnStats.burnPct}%` : "LIGHTER"}
              </span>
            </motion.div>
          ) : mode === "music" && activeSong ? (
            <motion.div
              key="music"
              className="islandCompact"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {activeSong.coverUrl ? (
                <img src={activeSong.coverUrl} alt="" className="islandMiniArt" />
              ) : (
                <Music2 size={11} />
              )}
              <span className="islandLabel">{activeSong.name}</span>
              <span className="islandBars" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            </motion.div>
          ) : mode === "focus" ? (
            <motion.div
              key="focus"
              className="islandCompact"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Timer size={12} className="islandFocusIcon" />
              <span className="islandLabel">{fmtSec(focusState.remainingSec)}</span>
            </motion.div>
          ) : mode === "torch" ? (
            <motion.div
              key="torch"
              className="islandCompact"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Flashlight size={12} className="islandTorchIcon" />
              <span className="islandLabel">TORCH ON</span>
            </motion.div>
          ) : (
            <motion.div
              key="idle"
              className="islandIdle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <span className="islandCameraLens" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
