"use client";

import type { WallpaperId } from "@/lib/wallpapers";
import type { CustomApp, Song } from "@/lib/types";
import { Flame, RotateCcw } from "lucide-react";

interface SettingsAppProps {
  dark: boolean;
  onToggleDark: () => void;
  brightness: number;
  onChangeBrightness: (v: number) => void;
  soundEffects: boolean;
  onToggleSoundEffects: () => void;
  wallpaperReady: boolean;
  uploadMessage: string;
  adminAuthenticated: boolean;
  adminPassword: string;
  onChangeAdminPassword: (v: string) => void;
  adminMessage: string;
  globalSaving: boolean;
  onAdminLogin: () => void;
  onAdminLogout: () => void;
  onPublishGlobalConfig: () => void;
  customIcons: Record<string, string>;
  onResetIcon: (name: string) => void;
  onSaveAppIcon: (name: string, file: File) => void;
  customApps: CustomApp[];
  newAppName: string;
  onChangeNewAppName: (v: string) => void;
  newAppUrl: string;
  onChangeNewAppUrl: (v: string) => void;
  onAddWebsiteApp: () => void;
  onRemoveWebsiteApp: (url: string) => void;
  customSongs: Song[];
  activeSongKey?: string;
  isPlaying: boolean;
  onAddSongs: (files: FileList | null) => void;
  onSaveSongCover: (key: string, file: File) => void;
  onPlaySong: (song: Song) => void;
  onRemoveSong: (key: string) => void;
  onSetLockWallpaper: (id: WallpaperId) => void;
  onSetHomeWallpaper: (id: WallpaperId) => void;
  onSaveCustomWallpaper: (which: "lock" | "home", file: File) => void;
  onClearCustomWallpaper: (which: "lock" | "home") => void;
  onSaveBootVideo: (file: File) => void;
  onClearBootVideo: () => void;
  onOpenLighter: () => void;
  onRestoreBurn: () => void;
}

const BUILTIN_ICON_NAMES = [
  "Terminal",
  "Projects",
  "About",
  "Skills",
  "Experience",
  "Social",
  "Music",
  "Notes",
  "Calculator",
  "Camera",
  "Browser",
  "Arcade",
  "Focus",
  "Sketch",
  "Lighter",
  "Settings",
  "YouTube",
  "GitHub",
  "Instagram",
  "Email",
  "Spotify",
  "CodePen",
  "Discord",
  "Source",
];

export default function SettingsApp(props: SettingsAppProps) {
  const {
    dark,
    onToggleDark,
    brightness,
    onChangeBrightness,
    soundEffects,
    onToggleSoundEffects,
    wallpaperReady,
    uploadMessage,
    adminAuthenticated,
    adminPassword,
    onChangeAdminPassword,
    adminMessage,
    globalSaving,
    onAdminLogin,
    onAdminLogout,
    onPublishGlobalConfig,
    customIcons,
    onResetIcon,
    onSaveAppIcon,
    customApps,
    newAppName,
    onChangeNewAppName,
    newAppUrl,
    onChangeNewAppUrl,
    onAddWebsiteApp,
    onRemoveWebsiteApp,
    customSongs,
    activeSongKey,
    isPlaying,
    onAddSongs,
    onSaveSongCover,
    onPlaySong,
    onRemoveSong,
    onSetLockWallpaper,
    onSetHomeWallpaper,
    onSaveCustomWallpaper,
    onClearCustomWallpaper,
    onSaveBootVideo,
    onClearBootVideo,
    onOpenLighter,
    onRestoreBurn,
  } = props;

  return (
    <div className="settingsView">
      <p className="eyebrow">PERSONALIZE YOUR DEVICE</p>

      <h3>Display &amp; Audio</h3>
      <div className="settingRow">
        <div>
          <strong>Appearance</strong>
          <small>Adaptive dark / light mode (saved locally for your visit)</small>
        </div>
        <button type="button" className="switch" onClick={onToggleDark}>
          {dark ? "Dark" : "Light"}
        </button>
      </div>

      <div className="settingRow">
        <div>
          <strong>Brightness</strong>
          <small>Display luminance ({brightness}%)</small>
        </div>
        <input
          type="range"
          min="45"
          max="100"
          value={brightness}
          onChange={(e) => onChangeBrightness(+e.target.value)}
        />
      </div>

      <div className="settingRow">
        <div>
          <strong>OS Sound Effects</strong>
          <small>Tactile clicks, shutter, and burning audio</small>
        </div>
        <button type="button" className="switch" onClick={onToggleSoundEffects}>
          {soundEffects ? "On" : "Muted"}
        </button>
      </div>

      <div className="settingRow">
        <div>
          <strong>Virtual Lighter</strong>
          <small>Drag fire over any card or video across PROFILE.OS</small>
        </div>
        <div className="inlineActions">
          <button type="button" className="miniReset" onClick={onOpenLighter}>
            <Flame size={12} /> Open
          </button>
          <button type="button" className="miniReset" onClick={onRestoreBurn}>
            <RotateCcw size={12} /> Heal
          </button>
        </div>
      </div>

      <h3>Administrator</h3>
      {!adminAuthenticated ? (
        <div className="wallpaperGate">
          <p>Sign in to publish shared icons, songs, and wallpapers to all visitors.</p>
          <input
            type="password"
            value={adminPassword}
            onChange={(e) => onChangeAdminPassword(e.target.value)}
            placeholder="Admin password"
            autoComplete="current-password"
          />
          <button type="button" onClick={onAdminLogin}>
            Secure admin login
          </button>
          <small>{adminMessage}</small>
        </div>
      ) : (
        <>
          <p className="settingHint">
            Authenticated admin session. Changes can be published globally to every visitor.
          </p>
          <button
            type="button"
            className="panelAction"
            onClick={onPublishGlobalConfig}
            disabled={globalSaving}
          >
            {globalSaving ? "Publishing…" : "Publish settings to all visitors"}
          </button>
          <button type="button" className="panelAction" onClick={onAdminLogout}>
            Sign out admin
          </button>
          <small>{adminMessage}</small>

          <h3>App icon studio</h3>
          <p className="settingHint">
            Choose a custom image for any built-in or website app. Uploaded to shared Netlify storage.
          </p>
          <div className="iconStudio">
            {[...BUILTIN_ICON_NAMES, ...customApps.map((a) => a.name)].map((name) => (
              <div className="iconStudioRow" key={name}>
                <div className="iconStudioPreview">
                  {customIcons[name] ? (
                    <img src={customIcons[name]} alt="" />
                  ) : (
                    <span>{name.slice(0, 1)}</span>
                  )}
                  <strong>{name}</strong>
                </div>
                <label className="uploadButton">
                  Change icon
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onSaveAppIcon(name, f);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="miniReset"
                  onClick={() => onResetIcon(name)}
                >
                  Reset
                </button>
              </div>
            ))}
          </div>

          <h3>Website apps</h3>
          <p className="settingHint">
            Add shortcuts only for websites with a real URL. They open directly from your app drawer.
          </p>
          <div className="websiteAppForm">
            <input
              value={newAppName}
              onChange={(e) => onChangeNewAppName(e.target.value)}
              placeholder="App name"
            />
            <input
              value={newAppUrl}
              onChange={(e) => onChangeNewAppUrl(e.target.value)}
              placeholder="https://example.com"
              inputMode="url"
            />
            <button type="button" onClick={onAddWebsiteApp}>
              Add website app
            </button>
          </div>
          {customApps.map((app) => (
            <div className="settingRow" key={app.url}>
              <div>
                <strong>{app.name}</strong>
                <small>{app.url}</small>
              </div>
              <button
                type="button"
                className="miniReset"
                onClick={() => onRemoveWebsiteApp(app.url)}
              >
                Remove
              </button>
            </div>
          ))}

          <h3>Music library</h3>
          <p className="settingHint">
            Add audio files and optional cover artwork (up to 4 MB per file).
          </p>
          <label className="uploadButton songUpload">
            ＋ Add songs
            <input
              type="file"
              accept="audio/*"
              multiple
              onChange={(e) => {
                onAddSongs(e.target.files);
                e.currentTarget.value = "";
              }}
            />
          </label>
          {customSongs.map((song) => (
            <div className="settingRow" key={song.key}>
              <div className="songAdminInfo">
                {song.coverUrl ? (
                  <img className="songCoverThumb" src={song.coverUrl} alt="" />
                ) : (
                  <span className="songCoverThumb songCoverEmpty">♫</span>
                )}
                <span>
                  <strong>{song.name}</strong>
                  <small>
                    {activeSongKey === song.key && isPlaying ? "Now playing" : "Uploaded track"}
                  </small>
                </span>
              </div>
              <label className="miniReset">
                Cover
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onSaveSongCover(song.key, f);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
              <button type="button" className="miniReset" onClick={() => onPlaySong(song)}>
                Play
              </button>
              <button type="button" className="miniReset" onClick={() => onRemoveSong(song.key)}>
                Remove
              </button>
            </div>
          ))}

          <h3>Bundled wallpapers</h3>
          <div className="wallpaperChoices">
            {(
              [
                { id: "nocturne", name: "Nocturne" },
                { id: "aurora", name: "Aurora Drift" },
              ] as const
            ).map((w) => (
              <div className="wallChoice" key={w.id}>
                <strong>{w.name}</strong>
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      onSetLockWallpaper(w.id);
                      onClearCustomWallpaper("lock");
                    }}
                  >
                    Set lock
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSetHomeWallpaper(w.id);
                      onClearCustomWallpaper("home");
                    }}
                  >
                    Set home
                  </button>
                </div>
              </div>
            ))}
          </div>

          <h3>Personal video wallpapers</h3>
          <p className="settingHint">
            Upload MP4 or WebM · up to 4 MB per file · shared with all visitors after publishing.
          </p>
          <div className="wallpaperChoices">
            <div className="wallChoice">
              <strong>Lock screen video</strong>
              <div>
                <label className="uploadButton">
                  Choose video
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onSaveCustomWallpaper("lock", f);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>
                <button type="button" onClick={() => onClearCustomWallpaper("lock")}>
                  Reset
                </button>
              </div>
            </div>
            <div className="wallChoice">
              <strong>Home screen video</strong>
              <div>
                <label className="uploadButton">
                  Choose video
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onSaveCustomWallpaper("home", f);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>
                <button type="button" onClick={() => onClearCustomWallpaper("home")}>
                  Reset
                </button>
              </div>
            </div>
            <div className="wallChoice">
              <strong>Boot video</strong>
              <div>
                <label className="uploadButton">
                  Choose video
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onSaveBootVideo(f);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>
                <button type="button" onClick={onClearBootVideo}>
                  Reset
                </button>
              </div>
            </div>
          </div>
          <p className="settingHint">
            Your boot video plays when visitors open the site, before the lock screen. Muted
            autoplay is used for browser compatibility.
          </p>
          <p className="uploadStatus">
            {uploadMessage || (wallpaperReady ? "Wallpaper library ready." : "Loading saved wallpapers…")}
          </p>
        </>
      )}
    </div>
  );
}
