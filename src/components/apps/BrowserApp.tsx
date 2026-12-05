"use client";

import { useState } from "react";
import { ArrowUpRight, Flame, Globe, Play, Video } from "lucide-react";
import { soundEngine } from "@/lib/sound";

interface BrowserAppProps {
  onOpenLighter: () => void;
}

type BrowserTab = "portfolio" | "videos" | "github";

export default function BrowserApp({ onOpenLighter }: BrowserAppProps) {
  const [tab, setTab] = useState<BrowserTab>("portfolio");
  const [urlInput, setUrlInput] = useState("https://fanguyss.me");

  const openExternal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    window.open(normalized, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="contentView browserView">
      <form className="browserBar" onSubmit={openExternal}>
        <Globe size={14} />
        <input
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          aria-label="Website address"
          placeholder="https://..."
        />
        <button type="submit" aria-label="Open external website">
          <ArrowUpRight size={14} />
        </button>
      </form>

      <div className="browserTabs">
        <button
          type="button"
          className={tab === "portfolio" ? "active" : ""}
          onClick={() => {
            soundEngine.playTap();
            setTab("portfolio");
            setUrlInput("https://fanguyss.me");
          }}
        >
          fanguyss.me
        </button>
        <button
          type="button"
          className={tab === "videos" ? "active" : ""}
          onClick={() => {
            soundEngine.playTap();
            setTab("videos");
            setUrlInput("profile://videos");
          }}
        >
          <Video size={12} /> Video Loops
        </button>
        <button
          type="button"
          className={tab === "github" ? "active" : ""}
          onClick={() => {
            soundEngine.playTap();
            setTab("github");
            setUrlInput("https://github.com/FANGUYSS");
          }}
        >
          GitHub
        </button>
      </div>

      {tab === "portfolio" && (
        <div className="browserCard glassCard">
          <span className="eyebrow">WEB PREVIEW · FANGUYSS.ME</span>
          <h3>Interactive Web & OS Portfolio</h3>
          <p>
            Built with Next.js 15, Motion physics, live Discord Lanyard status, Open-Meteo weather,
            and Netlify Blobs CMS.
          </p>
          <div className="browserMiniGrid">
            <div className="browserCard">
              <strong>Live Terminal</strong>
              <small>Interactive shell with palettes & easter eggs</small>
            </div>
            <div className="browserCard">
              <strong>Burn Test Area</strong>
              <small>Open Lighter and drag across cards or videos to ignite them!</small>
            </div>
          </div>
          <button
            type="button"
            className="panelAction browserBurnBtn"
            onClick={() => {
              soundEngine.playTap();
              onOpenLighter();
            }}
          >
            <Flame size={15} /> Launch Lighter Over This Page
          </button>
        </div>
      )}

      {tab === "videos" && (
        <div className="browserVideos">
          <div className="browserVideoBox glassCard">
            <video src="/wallpapers/nocturne.mp4" autoPlay loop muted playsInline />
            <div className="browserVideoMeta">
              <strong>Nocturne Motion Wallpaper</strong>
              <small>Drag the Lighter flame over this video to scorch & ignite it</small>
            </div>
          </div>
          <div className="browserVideoBox glassCard">
            <video src="/wallpapers/aurora.mp4" autoPlay loop muted playsInline />
            <div className="browserVideoMeta">
              <strong>Aurora Drift Loop</strong>
              <small>Interactive video test surface</small>
            </div>
          </div>
          <button
            type="button"
            className="panelAction browserBurnBtn"
            onClick={() => {
              soundEngine.playTap();
              onOpenLighter();
            }}
          >
            <Play size={14} /> Ignite Videos with Lighter
          </button>
        </div>
      )}

      {tab === "github" && (
        <div className="browserCard glassCard">
          <span className="eyebrow">GITHUB.COM/FANGUYSS</span>
          <h3>Open-Source Repositories</h3>
          <p>
            Explore public repositories including PROFILE.OS, web tools, and experiments.
          </p>
          <a
            className="projectsGithub"
            href="https://github.com/FANGUYSS"
            target="_blank"
            rel="noreferrer"
          >
            Open github.com/FANGUYSS ↗
          </a>
        </div>
      )}
    </div>
  );
}
