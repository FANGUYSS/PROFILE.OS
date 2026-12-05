"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Battery,
  BatteryCharging,
  Bell,
  Bluetooth,
  Camera,
  ChevronUp,
  Flame,
  Flashlight,
  Globe,
  Layers,
  Moon,
  Music2,
  Pause,
  Plane,
  Play,
  Settings,
  Signal,
  SkipBack,
  SkipForward,
  Smartphone,
  Sun,
  Terminal,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from "lucide-react";
import Wallpaper from "./Wallpaper";
import TerminalApp from "./TerminalApp";
import DynamicIsland from "./DynamicIsland";
import LighterOverlay from "./LighterOverlay";
import AppIcon from "./AppIcon";
import NotesApp from "./apps/NotesApp";
import CalculatorApp from "./apps/CalculatorApp";
import CameraApp from "./apps/CameraApp";
import BrowserApp from "./apps/BrowserApp";
import SettingsApp from "./apps/SettingsApp";
import ArcadeApp from "./apps/ArcadeApp";
import FocusApp from "./apps/FocusApp";
import SketchApp from "./apps/SketchApp";
import { DEFAULT_HOME_WALLPAPER, DEFAULT_LOCK_WALLPAPER, WallpaperId } from "@/lib/wallpapers";
import {
  APP_SCREENS,
  APP_TITLES,
  type AppScreen,
  type CustomApp,
  type DiscordPresence,
  type NotificationItem,
  type Panel,
  type RepoItem,
  type Screen,
  type Song,
  type WeatherState,
} from "@/lib/types";
import { soundEngine } from "@/lib/sound";

const OS_SPRING = { type: "spring", stiffness: 360, damping: 32, mass: 0.85 } as const;
const THEME_STORAGE_KEY = "profile_os_visitor_theme";

const BUNDLED_SONGS: Song[] = [
  {
    name: "Night Changes",
    url: "/music/track-01.mp3",
    key: "bundled-1",
    coverUrl: "/music/artwork/track-01.webp",
  },
  {
    name: "Finding Her",
    url: "/music/track-02.mp3",
    key: "bundled-2",
    coverUrl: "/music/artwork/track-02.webp",
  },
  {
    name: "Dil Tu Jaan Tu",
    url: "/music/track-03.mp3",
    key: "bundled-3",
    coverUrl: "/music/artwork/track-03.webp",
  },
];

function weatherLabel(code: number): string {
  if (code === 0) return "Clear sky";
  if ([1, 2, 3].includes(code)) return "Partly cloudy";
  if ([45, 48].includes(code)) return "Fog";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "Rain showers";
  if ([71, 73, 75, 85, 86].includes(code)) return "Snow";
  if ([95, 96, 99].includes(code)) return "Thunderstorm";
  return "Current conditions";
}

function isMediaFunctionUrl(url: string | null | undefined): string | null {
  if (!url || !url.startsWith("/.netlify/functions/profile-media")) return null;
  try {
    const parsed = new URL(url, "https://local.invalid");
    return parsed.searchParams.get("key");
  } catch {
    return null;
  }
}

interface SwipeNotificationProps {
  item: NotificationItem;
  customIcons: Record<string, string>;
  onOpen: (item: NotificationItem) => void;
  onDismiss: (id: number) => void;
  compact?: boolean;
}

function SwipeNotificationCard({
  item,
  customIcons,
  onOpen,
  onDismiss,
  compact = false,
}: SwipeNotificationProps) {
  const draggedRef = useRef(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -10, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 240, scale: 0.92 }}
      transition={{ duration: 0.2 }}
      drag="x"
      dragConstraints={{ left: 0, right: 260 }}
      dragElastic={0.18}
      onDragStart={() => {
        draggedRef.current = true;
      }}
      onDragEnd={(_, info) => {
        if (info.offset.x > 85 || info.velocity.x > 360) {
          onDismiss(item.id);
        }
        window.setTimeout(() => {
          draggedRef.current = false;
        }, 50);
      }}
      className={`notificationCard ${compact ? "lockNotifCard" : ""}`}
      onClick={() => {
        if (draggedRef.current) return;
        onOpen(item);
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(item);
        }
      }}
    >
      <div className="notifIconCol">
        <AppIcon name={item.app} customUrl={customIcons[item.app]} size="sm" />
      </div>
      <div className="notifBodyCol">
        <div className="notifTopLine">
          <span className="notifAppName">{item.app.toUpperCase()}</span>
          <small>{item.time}</small>
        </div>
        <strong>{item.title}</strong>
        <p>{item.message}</p>
      </div>
      <button
        type="button"
        className="notifDismissBtn"
        aria-label={`Dismiss ${item.title}`}
        onClick={(e) => {
          e.stopPropagation();
          onDismiss(item.id);
        }}
      >
        <X size={13} />
      </button>
    </motion.div>
  );
}

export default function SystemShell() {
  const osRootRef = useRef<HTMLElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const bootVideoRef = useRef<HTMLVideoElement>(null);
  const pendingAutoPlayRef = useRef(false);
  const touchStart = useRef({ x: 0, y: 0, time: 0 });
  const homeTapRef = useRef(0);
  const hudTimerRef = useRef<number | null>(null);

  const [screen, setScreen] = useState<Screen>("boot");
  const [panel, setPanel] = useState<Panel>(null);
  const [dark, setDark] = useState(true);
  const [lockWallpaper, setLockWallpaper] = useState<WallpaperId>(DEFAULT_LOCK_WALLPAPER);
  const [homeWallpaper, setHomeWallpaper] = useState<WallpaperId>(DEFAULT_HOME_WALLPAPER);
  const [customLockSrc, setCustomLockSrc] = useState<string | null>(null);
  const [customHomeSrc, setCustomHomeSrc] = useState<string | null>(null);
  const [wallpaperReady, setWallpaperReady] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [time, setTime] = useState(new Date(0));
  const [mounted, setMounted] = useState(false);
  const [toggles, setToggles] = useState({
    wifi: true,
    bluetooth: false,
    data: true,
    airplane: false,
  });
  const [brightness, setBrightness] = useState(85);
  const [volume, setVolume] = useState(65);
  const [soundEffects, setSoundEffects] = useState(true);
  const [torchOn, setTorchOn] = useState(false);
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [batteryCharging, setBatteryCharging] = useState(false);
  const [unlockPulse, setUnlockPulse] = useState(0);
  const [hudPill, setHudPill] = useState<{ kind: "volume" | "brightness"; value: number } | null>(
    null
  );

  const [musicTrack, setMusicTrack] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [customSongs, setCustomSongs] = useState<Song[]>([]);
  const playlist = useMemo(() => [...BUNDLED_SONGS, ...customSongs], [customSongs]);
  const activeSong = playlist[musicTrack] || null;

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [latestNotification, setLatestNotification] = useState<NotificationItem | null>(null);
  const [recentApps, setRecentApps] = useState<AppScreen[]>([
    "terminal",
    "projects",
    "arcade",
    "music",
  ]);

  // Focus timer state (runs across OS)
  const [focusTotalSec, setFocusTotalSec] = useState(25 * 60);
  const [focusRemainingSec, setFocusRemainingSec] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);
  const [focusLabel, setFocusLabel] = useState("Focus 25m");

  const [customIcons, setCustomIcons] = useState<Record<string, string>>({});
  const [customApps, setCustomApps] = useState<CustomApp[]>([]);
  const [newAppName, setNewAppName] = useState("");
  const [newAppUrl, setNewAppUrl] = useState("");

  const [bootVideoSrc, setBootVideoSrc] = useState<string | null>(null);
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [adminMessage, setAdminMessage] = useState("");
  const [globalSaving, setGlobalSaving] = useState(false);
  const [globalConfigLoaded, setGlobalConfigLoaded] = useState(false);

  const [discordPresence, setDiscordPresence] = useState<DiscordPresence | null>(null);
  const [weather, setWeather] = useState<WeatherState | null>(null);
  const [weatherError, setWeatherError] = useState("Allow location for local weather");
  const [repos, setRepos] = useState<RepoItem[]>([]);
  const [repoLoading, setRepoLoading] = useState(false);

  // Virtual Lighter overlay state
  const [lighterOpen, setLighterOpen] = useState(false);
  const [burnStats, setBurnStats] = useState({ lit: false, burnPct: 0, intensity: 0 });
  const [restoreSignal, setRestoreSignal] = useState(0);

  const pushNotification = useCallback(
    (app: string, title: string, message: string, target?: Screen) => {
      const item: NotificationItem = {
        id: Date.now() + Math.random(),
        app,
        title,
        message,
        time: new Date().toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }),
        target,
      };
      setNotifications((v) => [item, ...v].slice(0, 30));
      setLatestNotification(item);
    },
    []
  );

  const dismissNotification = useCallback((id: number) => {
    soundEngine.playDismiss();
    setNotifications((v) => v.filter((item) => item.id !== id));
  }, []);

  const showHud = useCallback((kind: "volume" | "brightness", value: number) => {
    setHudPill({ kind, value });
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => setHudPill(null), 1300);
  }, []);

  // Clock + Seed realistic initial app notifications
  useEffect(() => {
    setMounted(true);
    setTime(new Date());
    const nowLabel = new Date().toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
    setNotifications([
      {
        id: 101,
        app: "Terminal",
        title: "Starship shell ready",
        message: "Tap to open Terminal · Try 'neofetch', 'prompt' or 'lighter'",
        time: nowLabel,
        target: "terminal",
      },
      {
        id: 102,
        app: "Projects",
        title: "FANGUYSS / PROFILE.OS",
        message: "Tap to browse live GitHub repositories & updates",
        time: nowLabel,
        target: "projects",
      },
      {
        id: 103,
        app: "Notes",
        title: "Welcome scratchpad",
        message: "New: Arcade (Snake & 2048), Focus Timer & Sketchpad added",
        time: nowLabel,
        target: "notes",
      },
    ]);
    const timer = window.setInterval(() => setTime(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Focus timer background tick
  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocusRemainingSec((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          soundEngine.playChime();
          pushNotification(
            "Focus",
            `${focusLabel} complete`,
            "Timer finished! Tap to start a break or reset.",
            "focus"
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning, focusLabel, pushNotification]);

  // Real device battery when supported
  useEffect(() => {
    let batteryObj: {
      level: number;
      charging: boolean;
      addEventListener: (t: string, cb: () => void) => void;
      removeEventListener: (t: string, cb: () => void) => void;
    } | null = null;
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener: (t: string, cb: () => void) => void;
        removeEventListener: (t: string, cb: () => void) => void;
      }>;
    };
    const sync = () => {
      if (!batteryObj) return;
      setBatteryLevel(Math.round(batteryObj.level * 100));
      setBatteryCharging(Boolean(batteryObj.charging));
    };
    if (nav.getBattery) {
      nav
        .getBattery()
        .then((b) => {
          batteryObj = b;
          sync();
          b.addEventListener("levelchange", sync);
          b.addEventListener("chargingchange", sync);
        })
        .catch(() => {});
    }
    return () => {
      if (batteryObj) {
        batteryObj.removeEventListener("levelchange", sync);
        batteryObj.removeEventListener("chargingchange", sync);
      }
    };
  }, []);

  // Theme & Sound syncing
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", dark ? "#08090d" : "#eef0f5");
    }
  }, [dark]);

  useEffect(() => {
    soundEngine.setConfig(volume, soundEffects);
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume, soundEffects]);

  const setVisitorTheme = useCallback((nextDark: boolean) => {
    setDark(nextDark);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextDark ? "dark" : "light");
    } catch {
      // Ignore storage failures
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setDark((prev) => {
      const next = !prev;
      soundEngine.playToggle(next);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
      } catch {
        // Ignore storage failures
      }
      return next;
    });
  }, []);

  // Boot video & global Netlify configuration + session check
  useEffect(() => {
    if (screen === "boot" && bootVideoSrc) {
      const v = bootVideoRef.current;
      if (v) {
        v.currentTime = 0;
        void v.play().catch(() => {
          setScreen("lock");
        });
      }
    }
  }, [screen, bootVideoSrc]);

  useEffect(() => {
    let alive = true;
    let visitorThemeOverride: string | null = null;
    try {
      visitorThemeOverride = window.localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      visitorThemeOverride = null;
    }
    if (visitorThemeOverride === "dark" || visitorThemeOverride === "light") {
      setDark(visitorThemeOverride === "dark");
    }

    fetch("/.netlify/functions/profile-config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (!alive || !cfg) return;
        if (typeof cfg.dark === "boolean" && !visitorThemeOverride) setDark(cfg.dark);
        if (typeof cfg.brightness === "number") setBrightness(cfg.brightness);
        if (typeof cfg.volume === "number") setVolume(cfg.volume);
        if (cfg.lockWallpaper) setLockWallpaper(cfg.lockWallpaper);
        if (cfg.homeWallpaper) setHomeWallpaper(cfg.homeWallpaper);
        if (cfg.customIcons) setCustomIcons(cfg.customIcons);
        if (Array.isArray(cfg.customApps)) setCustomApps(cfg.customApps);
        if (Array.isArray(cfg.customSongs)) setCustomSongs(cfg.customSongs);
        if (cfg.lockMedia) setCustomLockSrc(cfg.lockMedia);
        if (cfg.homeMedia) setCustomHomeSrc(cfg.homeMedia);
        if (cfg.bootMedia) setBootVideoSrc(cfg.bootMedia);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) {
          setWallpaperReady(true);
          setGlobalConfigLoaded(true);
        }
      });

    fetch("/.netlify/functions/admin-session", { credentials: "include", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (alive && data?.authenticated) {
          setAdminAuthenticated(true);
        }
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (globalConfigLoaded && !bootVideoSrc && screen === "boot") {
      const intro = window.setTimeout(() => {
        soundEngine.playBoot();
        setScreen("lock");
      }, 1750);
      return () => window.clearTimeout(intro);
    }
  }, [globalConfigLoaded, bootVideoSrc, screen]);

  // Admin & Media Management
  const publishGlobalConfig = async () => {
    setGlobalSaving(true);
    setAdminMessage("");
    try {
      const r = await fetch("/.netlify/functions/profile-config", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          dark,
          brightness,
          volume,
          lockWallpaper,
          homeWallpaper,
          customIcons,
          customApps,
          customSongs,
          lockMedia: customLockSrc,
          homeMedia: customHomeSrc,
          bootMedia: bootVideoSrc,
        }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Could not publish settings");
      setAdminMessage("Published globally. Visitors will see the new settings when they load PROFILE.OS.");
    } catch (e) {
      setAdminMessage(e instanceof Error ? e.message : "Unable to publish global settings.");
    } finally {
      setGlobalSaving(false);
    }
  };

  const adminLogin = async () => {
    setAdminMessage("");
    try {
      const r = await fetch("/.netlify/functions/admin-login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Login failed");
      setAdminAuthenticated(true);
      setAdminPassword("");
      setAdminMessage("Admin session active for 8 hours.");
    } catch (e) {
      setAdminMessage(e instanceof Error ? e.message : "Admin login failed.");
    }
  };

  const adminLogout = async () => {
    await fetch("/.netlify/functions/admin-logout", { method: "POST", credentials: "include" });
    setAdminAuthenticated(false);
    setAdminMessage("Admin session ended.");
  };

  const deleteSharedMediaIfBlob = async (url: string | null | undefined) => {
    const key = isMediaFunctionUrl(url);
    if (!key || !adminAuthenticated) return;
    try {
      await fetch(`/.netlify/functions/profile-media?key=${encodeURIComponent(key)}`, {
        method: "DELETE",
        credentials: "include",
      });
    } catch {
      // Ignore cleanup failures
    }
  };

  const uploadSharedFile = async (file: File, prefix: string) => {
    if (!adminAuthenticated) throw new Error("Sign in as admin before uploading shared media.");
    if (file.size > 4 * 1024 * 1024) {
      throw new Error("Shared uploads are limited to 4 MB per file on Netlify.");
    }
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    const name = `${prefix}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const r = await fetch("/.netlify/functions/profile-media", {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, type: file.type, data }),
    });
    const result = await r.json();
    if (!r.ok) throw new Error(result.error || "Media upload failed");
    return result.url as string;
  };

  const addSongs = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      const added: Song[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("audio/")) continue;
        const url = await uploadSharedFile(file, "song");
        added.push({ name: file.name.replace(/\.[^.]+$/, ""), url, key: url });
      }
      if (added.length) {
        const firstNewIndex = playlist.length;
        setCustomSongs((v) => [...v, ...added]);
        setMusicTrack(firstNewIndex);
        setUploadMessage(`${added.length} song(s) uploaded. Publish settings to share them.`);
        pushNotification("Music", "Library updated", `${added.length} track(s) added.`, "music");
      } else {
        setUploadMessage("Choose supported audio files.");
      }
    } catch (e) {
      setUploadMessage(e instanceof Error ? e.message : "Could not upload songs.");
    }
  };

  const removeSong = async (key: string) => {
    const removed = customSongs.find((s) => s.key === key);
    setCustomSongs((v) => v.filter((song) => song.key !== key));
    const removedIndex = playlist.findIndex((song) => song.key === key);
    if (removedIndex === musicTrack) {
      audioRef.current?.pause();
      setIsPlaying(false);
      pendingAutoPlayRef.current = false;
      setMusicTrack(0);
    } else if (removedIndex >= 0 && removedIndex < musicTrack) {
      setMusicTrack((v) => Math.max(0, v - 1));
    }
    if (removed) {
      void deleteSharedMediaIfBlob(removed.url);
      void deleteSharedMediaIfBlob(removed.coverUrl);
    }
    setUploadMessage("Song removed from the draft. Publish settings to apply globally.");
  };

  const saveSongCover = async (key: string, file: File) => {
    if (!file.type.startsWith("image/")) {
      setUploadMessage("Choose an image for the cover.");
      return;
    }
    try {
      const coverUrl = await uploadSharedFile(file, "cover");
      setCustomSongs((v) => v.map((song) => (song.key === key ? { ...song, coverUrl } : song)));
      setUploadMessage("Cover artwork uploaded. Publish settings to share it.");
    } catch (e) {
      setUploadMessage(e instanceof Error ? e.message : "Cover upload failed.");
    }
  };

  const saveAppIcon = async (app: string, file: File) => {
    if (!file.type.startsWith("image/")) return;
    try {
      const url = await uploadSharedFile(file, `icon-${app.toLowerCase().replace(/[^a-z0-9]/g, "-")}`);
      setCustomIcons((v) => ({ ...v, [app]: url }));
      setUploadMessage(`${app} icon uploaded. Publish settings to share it with visitors.`);
    } catch (e) {
      setUploadMessage(e instanceof Error ? e.message : "Icon upload failed.");
    }
  };

  const addWebsiteApp = () => {
    if (!adminAuthenticated) {
      setUploadMessage("Admin login required to add website apps.");
      return;
    }
    const name = newAppName.trim();
    const url = newAppUrl.trim();
    if (!name || !(url.startsWith("https://") || url.startsWith("http://"))) {
      setUploadMessage("Enter an app name and a valid http(s) website URL.");
      return;
    }
    setCustomApps((v) => [...v, { name, url }]);
    setNewAppName("");
    setNewAppUrl("");
  };

  const launchWebsite = (url: string) => {
    if (!/^https?:\/\//i.test(url)) return;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const saveCustomWallpaper = async (which: "lock" | "home", file: File) => {
    if (!["video/mp4", "video/webm"].includes(file.type)) {
      setUploadMessage("Choose an MP4 or WebM video.");
      return;
    }
    try {
      const url = await uploadSharedFile(file, `${which}-wallpaper`);
      if (which === "lock") setCustomLockSrc(url);
      else setCustomHomeSrc(url);
      setUploadMessage(`${which} wallpaper uploaded. Publish settings to share it with everyone.`);
    } catch (e) {
      setUploadMessage(e instanceof Error ? e.message : "Wallpaper upload failed.");
    }
  };

  const saveBootVideo = async (file: File) => {
    if (!["video/mp4", "video/webm"].includes(file.type)) {
      setUploadMessage("Boot video must be MP4 or WebM.");
      return;
    }
    try {
      const url = await uploadSharedFile(file, "boot-video");
      setBootVideoSrc(url);
      setUploadMessage("Boot video uploaded. Publish settings to share it with visitors.");
    } catch (e) {
      setUploadMessage(e instanceof Error ? e.message : "Boot video upload failed.");
    }
  };

  const clearBootVideo = () => {
    void deleteSharedMediaIfBlob(bootVideoSrc);
    setBootVideoSrc(null);
    setUploadMessage("Boot video removed from draft. Publish settings to apply globally.");
  };

  const clearCustomWallpaper = (which: "lock" | "home") => {
    if (which === "lock") {
      void deleteSharedMediaIfBlob(customLockSrc);
      setCustomLockSrc(null);
    } else {
      void deleteSharedMediaIfBlob(customHomeSrc);
      setCustomHomeSrc(null);
    }
    setUploadMessage("Custom wallpaper removed from draft. Publish settings to apply globally.");
  };

  // Discord Lanyard + Weather + GitHub Repos
  useEffect(() => {
    const userId = "1237229822371958908";
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch(`https://api.lanyard.rest/v1/users/${userId}`);
        const json = await res.json();
        if (!alive || !json.success) return;
        const d = json.data;
        const activity = d.activities?.find((a: { type: number }) => a.type !== 4);
        setDiscordPresence({
          state: d.discord_status || "offline",
          details: activity?.name
            ? `${activity.name}${activity.details ? ` · ${activity.details}` : ""}`
            : "No active activity",
          name: d.discord_user?.global_name || d.discord_user?.username || "FANGUYSS",
        });
      } catch {
        if (alive) setDiscordPresence({ state: "unavailable", details: "Unable to reach Lanyard" });
      }
    };
    void load();
    const timer = window.setInterval(load, 30000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    if (!navigator.geolocation) {
      setWeatherError("Location is not supported by this browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const r = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=auto`
          );
          const j = await r.json();
          if (alive) {
            setWeather({
              temp: Math.round(j.current.temperature_2m),
              code: j.current.weather_code,
              city: "Your location",
            });
            setWeatherError("");
          }
        } catch {
          if (alive) setWeatherError("Weather is temporarily unavailable");
        }
      },
      () => {
        if (alive) setWeatherError("Enable location to see local weather");
      },
      { timeout: 9000, maximumAge: 600000 }
    );
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (screen !== "projects") return;
    let alive = true;
    setRepoLoading(true);
    const scanRepositories = async () => {
      const all: RepoItem[] = [];
      for (let page = 1; page <= 10; page++) {
        const response = await fetch(
          `https://api.github.com/users/FANGUYSS/repos?per_page=100&page=${page}&sort=updated`
        );
        if (!response.ok) throw new Error("GitHub API unavailable");
        const batch = await response.json();
        if (!Array.isArray(batch)) throw new Error("Unexpected GitHub response");
        all.push(...batch.filter((repo: RepoItem) => !repo.fork));
        if (batch.length < 100) break;
      }
      if (alive) setRepos(all);
    };
    scanRepositories()
      .catch(() => {
        if (alive) setRepos([]);
      })
      .finally(() => {
        if (alive) setRepoLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [screen]);

  // Navigation helpers
  const openApp = useCallback((app: Screen) => {
    soundEngine.playAppOpen();
    setScreen(app);
    if (APP_SCREENS.includes(app as AppScreen)) {
      const typed = app as AppScreen;
      setRecentApps((prev) => [typed, ...prev.filter((a) => a !== typed)].slice(0, 8));
    }
  }, []);

  const unlockPhone = useCallback((target: Screen = "home") => {
    soundEngine.playUnlock();
    setUnlockPulse((n) => n + 1);
    setScreen(target);
    if (APP_SCREENS.includes(target as AppScreen)) {
      const typed = target as AppScreen;
      setRecentApps((prev) => [typed, ...prev.filter((a) => a !== typed)].slice(0, 8));
    }
  }, []);

  const lockPhone = useCallback(() => {
    soundEngine.playLock();
    setPanel(null);
    setScreen("lock");
  }, []);

  const handleOpenNotification = useCallback(
    (item: NotificationItem) => {
      soundEngine.playTap();
      setPanel(null);
      if (!item.target) return;
      if (screen === "lock") {
        unlockPhone(item.target);
      } else {
        openApp(item.target);
      }
    },
    [screen, unlockPhone, openApp]
  );

  const openLighter = useCallback(() => {
    setPanel(null);
    setLighterOpen(true);
  }, []);

  const restoreBurn = useCallback(() => {
    setRestoreSignal((n) => n + 1);
  }, []);

  // Audio playback
  const playSong = useCallback(
    (song: Song) => {
      const index = playlist.findIndex((item) => item.key === song.key);
      if (index < 0) return;
      pendingAutoPlayRef.current = true;
      if (index === musicTrack && audioRef.current) {
        void audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      } else {
        setMusicTrack(index);
      }
    },
    [playlist, musicTrack]
  );

  const controlMusic = useCallback(
    (action: "play" | "pause" | "next" | "previous") => {
      if (action === "pause") {
        pendingAutoPlayRef.current = false;
        audioRef.current?.pause();
        setIsPlaying(false);
        return;
      }
      if (!playlist.length) return;
      pendingAutoPlayRef.current = true;
      if (action === "next" || action === "previous") {
        const nextIdx = (musicTrack + (action === "next" ? 1 : playlist.length - 1)) % playlist.length;
        setMusicTrack(nextIdx);
        pushNotification("Music", "Now Playing", playlist[nextIdx]?.name || "Track", "music");
      } else if (audioRef.current) {
        void audioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => {
            pushNotification("Music", "Playback unavailable", "Could not start audio.", "music");
          });
      }
    },
    [musicTrack, playlist, pushNotification]
  );

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !activeSong?.url) return;
    audio.load();
    if (isPlaying || pendingAutoPlayRef.current) {
      pendingAutoPlayRef.current = false;
      void audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSong?.url]);

  // Keyboard shortcuts
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (panel) setPanel(null);
        else if (lighterOpen) setLighterOpen(false);
        else if (screen === "switcher") setScreen("home");
        else if (screen === "drawer") setScreen("widgets");
        else if (screen === "widgets") setScreen("home");
        else if (screen !== "home" && screen !== "lock" && screen !== "boot") setScreen("drawer");
      }
      if (e.key === "ArrowUp" && screen === "lock") {
        unlockPhone("home");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [panel, lighterOpen, screen, unlockPhone]);

  // Touch gesture handling
  const handleTouchStart = (e: React.TouchEvent) => {
    if (lighterOpen) return;
    const target = e.target as HTMLElement;
    if (
      target.closest(
        "button,a,input,textarea,select,label,[role='button'],video,audio,.notificationCard,.sketchCanvas"
      )
    ) {
      touchStart.current = { x: 0, y: 0, time: 0 };
      return;
    }
    const touch = e.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (lighterOpen || !touchStart.current.time) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStart.current.x;
    const dy = touch.clientY - touchStart.current.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const elapsed = Date.now() - touchStart.current.time;
    const startY = touchStart.current.y;
    touchStart.current.time = 0;

    if (Math.max(absX, absY) < 50 || elapsed > 1000 || absX === absY) return;

    if (panel) {
      if (absY > absX && dy < -50) {
        soundEngine.playTap();
        setPanel(null);
        return;
      }
      if (absX > absY && panel === "notifications" && dx < -60) {
        soundEngine.playTap();
        setPanel("control");
        return;
      }
      if (absX > absY && panel === "control" && dx > 60) {
        soundEngine.playTap();
        setPanel("notifications");
        return;
      }
      return;
    }

    if (absY > absX) {
      if (startY < 85 && dy > 60) {
        soundEngine.playTap();
        setPanel("notifications");
        return;
      }
      if (screen === "lock" && dy < -60) {
        unlockPhone("home");
        return;
      }
      if (screen === "home" && dy < -60) {
        soundEngine.playAppOpen();
        setScreen("drawer");
        return;
      }
      if (screen === "widgets" && dy < -60) {
        soundEngine.playAppOpen();
        setScreen("drawer");
        return;
      }
      if (screen === "widgets" && dy > 60) {
        soundEngine.playTap();
        setScreen("home");
        return;
      }
      if (screen === "drawer" && dy > 60) {
        soundEngine.playTap();
        setScreen("widgets");
        return;
      }
      if (screen === "switcher" && dy > 60) {
        soundEngine.playTap();
        setScreen("home");
        return;
      }
      return;
    }

    if (screen === "home" && dx < -60) {
      soundEngine.playTap();
      setScreen("widgets");
      return;
    }
    if (screen === "widgets" && dx > 60) {
      soundEngine.playTap();
      setScreen("home");
    }
  };

  const handleHomeBarClick = () => {
    soundEngine.playTap();
    const now = Date.now();
    if (now - homeTapRef.current < 320) {
      homeTapRef.current = 0;
      setScreen((prev) => (prev === "switcher" ? "home" : "switcher"));
      return;
    }
    homeTapRef.current = now;
    if (screen !== "home") {
      setScreen("home");
    }
  };

  const toggleQuickTile = (k: "wifi" | "bluetooth" | "data" | "airplane") => {
    setToggles((prev) => {
      const nextVal = !prev[k];
      soundEngine.playToggle(nextVal);
      if (k === "airplane" && nextVal) {
        return { ...prev, airplane: true, wifi: false, data: false };
      }
      if (k === "airplane" && !nextVal) {
        return { ...prev, airplane: false, wifi: true, data: true };
      }
      return { ...prev, [k]: nextVal, airplane: false };
    });
  };

  const activeLock = screen === "boot" || screen === "lock";
  const activeHome =
    ["home", "widgets", "drawer", "switcher", ...APP_SCREENS].includes(screen);
  const dateText = mounted
    ? time.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })
    : " ";
  const timeText = mounted
    ? time.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase()
    : "--:--";
  const isAppWindow = APP_SCREENS.includes(screen as AppScreen);

  const drawerEntries: Array<[string, string]> = [
    ["Terminal", "terminal"],
    ["Projects", "projects"],
    ["About", "about"],
    ["Skills", "skills"],
    ["Experience", "experience"],
    ["Social", "social"],
    ["Music", "music"],
    ["Lighter", "lighter"],
    ["Notes", "notes"],
    ["Calculator", "calculator"],
    ["Camera", "camera"],
    ["Browser", "browser"],
    ["Arcade", "arcade"],
    ["Focus", "focus"],
    ["Sketch", "sketch"],
    ["Settings", "settings"],
    ["YouTube", "youtube"],
    ["GitHub", "github"],
    ["Instagram", "social"],
    ["Email", "social"],
    ["Spotify", "https://open.spotify.com"],
    ["CodePen", "https://codepen.io"],
    ["Discord", "https://discord.com/users/1237229822371958908"],
    ["Source", "https://github.com/FANGUYSS/PROFILE.OS"],
    ...customApps.map((app) => [app.name, app.url] as [string, string]),
  ];

  return (
    <main
      ref={osRootRef}
      className={`osRoot ${torchOn ? "torchActive" : ""}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{ filter: `brightness(${brightness / 100})` }}
    >
      <Wallpaper
        id={activeLock ? lockWallpaper : homeWallpaper}
        active={screen !== "boot" && (activeLock || activeHome)}
        customSrc={activeLock ? customLockSrc : customHomeSrc}
        dim={screen === "lock" ? 0.08 : 0}
      />

      {torchOn && <div className="torchBeam" aria-hidden="true" />}

      <audio
        ref={audioRef}
        src={activeSong?.url}
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          if (playlist.length > 1) {
            const nextIdx = (musicTrack + 1) % playlist.length;
            pendingAutoPlayRef.current = true;
            setMusicTrack(nextIdx);
            pushNotification("Music", "Now Playing", playlist[nextIdx]?.name || "Next track", "music");
          } else {
            setIsPlaying(false);
          }
        }}
      />

      <div className="grain" />

      <header className="statusBar">
        <span className="statusTime">{timeText}</span>

        {screen !== "boot" && (
          <DynamicIsland
            activeSong={activeSong}
            isPlaying={isPlaying}
            onMusicControl={controlMusic}
            onOpenScreen={openApp}
            lighterOpen={lighterOpen}
            burnStats={burnStats}
            onRestoreBurn={restoreBurn}
            onCloseLighter={() => setLighterOpen(false)}
            onOpenLighter={openLighter}
            torchOn={torchOn}
            onToggleTorch={() => {
              soundEngine.playToggle(!torchOn);
              setTorchOn((v) => !v);
            }}
            latestNotification={latestNotification}
            focusState={{
              running: focusRunning,
              remainingSec: focusRemainingSec,
              label: focusLabel,
            }}
            onToggleFocus={() => {
              soundEngine.playToggle(!focusRunning);
              setFocusRunning((v) => !v);
            }}
            unlockPulse={unlockPulse}
            customIcons={customIcons}
          />
        )}

        <span className="statusRight">
          {toggles.airplane ? (
            <Plane size={14} />
          ) : (
            <>
              <Signal size={14} className={!toggles.data ? "dimIcon" : ""} />
              {toggles.wifi && <Wifi size={14} />}
            </>
          )}
          <span className="batteryChip" title="Battery status">
            {batteryCharging ? <BatteryCharging size={15} /> : <Battery size={15} />}
            <small>{batteryLevel ?? 94}%</small>
          </span>
        </span>
      </header>

      {/* Floating Volume / Brightness iOS HUD Pill */}
      <AnimatePresence>
        {hudPill && (
          <motion.div
            key={hudPill.kind}
            className="osHudPill glassCard"
            initial={{ opacity: 0, y: -12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.94 }}
          >
            {hudPill.kind === "brightness" ? <Sun size={15} /> : <Volume2 size={15} />}
            <div className="osHudTrack">
              <div className="osHudFill" style={{ width: `${hudPill.value}%` }} />
            </div>
            <small>{hudPill.value}%</small>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {screen === "boot" && (
          <motion.section
            key="boot"
            className="bootScreen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.35 }}
          >
            {bootVideoSrc ? (
              <video
                ref={bootVideoRef}
                className="bootVideo"
                src={bootVideoSrc}
                autoPlay
                muted
                playsInline
                onEnded={() => {
                  soundEngine.playBoot();
                  setScreen("lock");
                }}
              />
            ) : (
              <>
                <div className="bootLoader" aria-label="Starting PROFILE.OS">
                  <span />
                </div>
                <p>PROFILE.OS</p>
              </>
            )}
          </motion.section>
        )}

        {screen === "lock" && (
          <motion.section
            key="lock"
            className="lockScreen"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -42, scale: 0.98 }}
            transition={OS_SPRING}
            drag="y"
            dragConstraints={{ top: -240, bottom: 0 }}
            dragElastic={0.18}
            onDragEnd={(_, info) => {
              if (info.offset.y < -70 || info.velocity.y < -350) {
                unlockPhone("home");
              }
            }}
          >
            <div className="lockTop">
              <span>HELLO.</span>
              <span>PROFILE.OS</span>
            </div>
            <div className="lockClock">
              <div>{timeText}</div>
              <p>{dateText}</p>
            </div>

            {/* Interactive Lock Screen Notifications */}
            {notifications.length > 0 && (
              <div className="lockNotifStack" aria-label="Lock screen notifications">
                <AnimatePresence>
                  {notifications.slice(0, 2).map((item) => (
                    <SwipeNotificationCard
                      key={item.id}
                      item={item}
                      customIcons={customIcons}
                      onOpen={handleOpenNotification}
                      onDismiss={dismissNotification}
                      compact
                    />
                  ))}
                </AnimatePresence>
              </div>
            )}

            <div className="lockBottom">
              <div className="lockShortcuts">
                <button
                  type="button"
                  className={torchOn ? "active" : ""}
                  aria-label="Toggle Flashlight"
                  onClick={() => {
                    soundEngine.playToggle(!torchOn);
                    setTorchOn((v) => !v);
                  }}
                >
                  <Flashlight size={20} />
                </button>
                <button
                  type="button"
                  aria-label="Open Camera"
                  onClick={() => unlockPhone("camera")}
                >
                  <Camera size={20} />
                </button>
              </div>
              <button type="button" className="unlock" onClick={() => unlockPhone("home")}>
                <ChevronUp />
                <span>Swipe up to unlock</span>
              </button>
            </div>
          </motion.section>
        )}

        {screen === "home" && (
          <motion.section
            key="home"
            className="homeScreen emptyHome"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={OS_SPRING}
          >
            <div className="homeGestureHint">
              <div className="homeHintBadge">
                <strong>PROFILE.OS</strong>
                <small>Swipe left for widgets · Swipe up for apps</small>
              </div>
              <div className="homeQuickActions">
                <button type="button" className="lockAgain" onClick={lockPhone}>
                  Lock
                </button>
                <button
                  type="button"
                  className="lockAgain"
                  onClick={() => {
                    soundEngine.playTap();
                    setScreen("widgets");
                  }}
                >
                  Widgets
                </button>
                <button
                  type="button"
                  className="lockAgain lighterQuickPill"
                  onClick={() => {
                    soundEngine.playTap();
                    openLighter();
                  }}
                >
                  <Flame size={12} /> Lighter
                </button>
              </div>
            </div>
            <nav className="dock glassDock" aria-label="Dock">
              <button
                type="button"
                aria-label="Open apps"
                onClick={() => {
                  soundEngine.playAppOpen();
                  setScreen("drawer");
                }}
              >
                <Smartphone />
              </button>
              <button type="button" aria-label="Open terminal" onClick={() => openApp("terminal")}>
                <Terminal />
              </button>
              <button type="button" aria-label="Open lighter" onClick={openLighter}>
                <Flame />
              </button>
              <button type="button" aria-label="Open music" onClick={() => openApp("music")}>
                <Music2 />
              </button>
              <button type="button" aria-label="Open settings" onClick={() => openApp("settings")}>
                <Settings />
              </button>
            </nav>
          </motion.section>
        )}

        {screen === "widgets" && (
          <motion.section
            key="widgets"
            className="homeScreen widgetsScreen"
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -30, opacity: 0 }}
            transition={OS_SPRING}
          >
            <div className="widgetsHeading">
              <div>
                <small>YOUR SPACE</small>
                <h2>Widgets</h2>
              </div>
              <span>{timeText}</span>
            </div>
            <div className="widgetGrid phaseWidgets">
              <div className="widget clockWidget glassCard">
                <small>LOCAL TIME</small>
                <strong>{timeText}</strong>
                <span>{dateText}</span>
              </div>
              <div className="widget calendarWidget glassCard">
                <small>CALENDAR</small>
                <strong>{time.toLocaleDateString(undefined, { day: "numeric" })}</strong>
                <span>{time.toLocaleDateString(undefined, { weekday: "long", month: "long" })}</span>
                <div className="birthdayEvent">
                  <span className="birthdayDot" /> 9 JAN · Birthday
                </div>
                <div className="calendarMini">
                  {Array.from({ length: 7 }, (_, i) => (
                    <span key={i} className={i === time.getDay() ? "today" : ""}>
                      {["S", "M", "T", "W", "T", "F", "S"][i]}
                    </span>
                  ))}
                </div>
              </div>
              <div className="widget weatherWidget glassCard">
                <small>WEATHER · {weather?.city || "LOCAL"}</small>
                <strong>{weather ? `${weather.temp}°` : "--°"}</strong>
                <span>{weather ? weatherLabel(weather.code) : weatherError}</span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    setWeather(null);
                    setWeatherError("Checking location…");
                    if (navigator.geolocation) {
                      navigator.geolocation.getCurrentPosition(
                        async (pos) => {
                          try {
                            const r = await fetch(
                              `https://api.open-meteo.com/v1/forecast?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}&current=temperature_2m,weather_code&timezone=auto`
                            );
                            const j = await r.json();
                            setWeather({
                              temp: Math.round(j.current.temperature_2m),
                              code: j.current.weather_code,
                              city: "Your location",
                            });
                            setWeatherError("");
                          } catch {
                            setWeatherError("Weather unavailable");
                          }
                        },
                        () => setWeatherError("Location permission denied")
                      );
                    }
                  }}
                >
                  Refresh
                </button>
              </div>
              <div className="widget discordCard glassCard">
                <small>DISCORD · LIVE PRESENCE</small>
                <a
                  href="https://discord.com/users/1237229822371958908"
                  target="_blank"
                  rel="noreferrer"
                >
                  <img
                    src="https://lanyard.cnrad.dev/api/1237229822371958908"
                    alt="Live Discord presence for FANGUYSS"
                  />
                </a>
                <span>{discordPresence?.details || discordPresence?.state || "Powered by Lanyard"}</span>
              </div>
            </div>
            <div className="widgetsFooter">
              <button
                type="button"
                className="widgetsDrawerBtn"
                onClick={() => {
                  soundEngine.playAppOpen();
                  setScreen("drawer");
                }}
              >
                <span>Open Applications</span>
                <ChevronUp size={18} />
              </button>
            </div>
          </motion.section>
        )}

        {screen === "drawer" && (
          <motion.section
            key="drawer"
            className="appPage appDrawer"
            initial={{ y: 42, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 36, opacity: 0, scale: 0.97 }}
            transition={OS_SPRING}
          >
            <div className="pageTitle">
              Applications
              <div className="drawerTopBtns">
                <button
                  type="button"
                  aria-label="App switcher"
                  onClick={() => {
                    soundEngine.playTap();
                    setScreen("switcher");
                  }}
                >
                  <Layers size={19} />
                </button>
                <button
                  type="button"
                  aria-label="Close drawer"
                  onClick={() => {
                    soundEngine.playTap();
                    setScreen("widgets");
                  }}
                >
                  <X />
                </button>
              </div>
            </div>
            <div className="drawerGrid">
              {drawerEntries.map(([n, a]) => (
                <button
                  type="button"
                  className="appIcon"
                  key={n}
                  onClick={() => {
                    if (a === "lighter") {
                      openLighter();
                      return;
                    }
                    if (a.startsWith("http://") || a.startsWith("https://")) {
                      launchWebsite(a);
                      return;
                    }
                    if (n === "YouTube") {
                      window.open("https://www.youtube.com/@fanguyss", "_blank", "noopener,noreferrer");
                      return;
                    }
                    if (n === "GitHub") {
                      window.open("https://github.com/FANGUYSS", "_blank", "noopener,noreferrer");
                      return;
                    }
                    if (n === "Instagram") {
                      window.open("https://instagram.com/fanguyss", "_blank", "noopener,noreferrer");
                      return;
                    }
                    if (n === "Email") {
                      window.location.href = "mailto:fanguyss523@gmail.com";
                      return;
                    }
                    openApp(a as Screen);
                  }}
                >
                  <AppIcon name={n} customUrl={customIcons[n]} size="lg" />
                  <span>{n}</span>
                </button>
              ))}
            </div>
          </motion.section>
        )}

        {screen === "switcher" && (
          <motion.section
            key="switcher"
            className="appPage appSwitcher"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={OS_SPRING}
          >
            <div className="pageTitle">
              Recent Apps
              <button
                type="button"
                aria-label="Close app switcher"
                onClick={() => {
                  soundEngine.playTap();
                  setScreen("home");
                }}
              >
                <X />
              </button>
            </div>
            {recentApps.length ? (
              <div className="switcherTrack">
                {recentApps.map((app) => (
                  <div className="switcherCard glassCard" key={app}>
                    <div className="switcherCardHead">
                      <strong>{APP_TITLES[app]}</strong>
                      <button
                        type="button"
                        aria-label={`Close ${APP_TITLES[app]}`}
                        onClick={() => {
                          soundEngine.playDismiss();
                          setRecentApps((prev) => prev.filter((item) => item !== app));
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <button
                      type="button"
                      className="switcherPreview"
                      onClick={() => openApp(app)}
                    >
                      <AppIcon
                        name={APP_TITLES[app]}
                        customUrl={customIcons[APP_TITLES[app]]}
                        size="md"
                      />
                      <span>{APP_TITLES[app]}</span>
                      <small>Tap to resume</small>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="emptyNotifications">
                <Layers />
                <strong>No recent apps</strong>
                <p>Open any application from the drawer or dock.</p>
              </div>
            )}
            <button
              type="button"
              className="panelAction"
              onClick={() => {
                soundEngine.playDismiss();
                setRecentApps([]);
                setScreen("home");
              }}
            >
              Clear all recent apps
            </button>
          </motion.section>
        )}

        {isAppWindow && (
          <motion.section
            key={screen}
            className="appWindow"
            initial={{ y: 40, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 36, opacity: 0, scale: 0.97 }}
            transition={OS_SPRING}
          >
            <div className="appTitle">
              <button
                type="button"
                aria-label="Back to applications"
                onClick={() => {
                  soundEngine.playTap();
                  setScreen("drawer");
                }}
              >
                ‹
              </button>
              <strong>{APP_TITLES[screen as AppScreen]}</strong>
              <span>PROFILE.OS</span>
            </div>

            {screen === "terminal" && (
              <TerminalApp
                onHome={() => setScreen("home")}
                onTheme={toggleTheme}
                onSetDark={setVisitorTheme}
                onOpenApp={(app) => openApp(app)}
                onMediaCommand={controlMusic}
                onOpenLighter={openLighter}
                onRestoreBurn={restoreBurn}
                isPlaying={isPlaying}
                activeSongName={activeSong?.name || null}
                dark={dark}
                discordSummary={
                  discordPresence
                    ? `${discordPresence.state} (${discordPresence.details || "Lanyard"})`
                    : "Lanyard public profile 1237229822371958908"
                }
                batteryLevel={batteryLevel}
              />
            )}

            {screen === "projects" && (
              <div className="contentView projectsMinimal">
                <p className="eyebrow">GITHUB / PUBLIC REPOSITORIES</p>
                <h1>
                  Selected
                  <br />
                  work<span>.</span>
                </h1>
                <p className="repoIntro">
                  Live public repositories from FANGUYSS, sorted by recent activity.
                </p>
                {repoLoading ? (
                  <div className="repoState">Scanning GitHub repositories…</div>
                ) : repos.length ? (
                  <div className="repoGrid">
                    {repos.map((repo) => (
                      <a
                        className="repoCard"
                        key={repo.name}
                        href={repo.html_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <div className="repoCardTop">
                          <strong>{repo.name}</strong>
                          <span>↗</span>
                        </div>
                        <p>{repo.description || "No description provided."}</p>
                        <div className="repoMeta">
                          {repo.language && <span>{repo.language}</span>}
                          <span>★ {repo.stargazers_count}</span>
                        </div>
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="repoState">
                    GitHub repositories could not be loaded right now.{" "}
                    <a
                      href="https://github.com/FANGUYSS?tab=repositories"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Browse all repositories ↗
                    </a>
                  </div>
                )}
                <a
                  className="projectsGithub"
                  href="https://github.com/FANGUYSS?tab=repositories"
                  target="_blank"
                  rel="noreferrer"
                >
                  → github.com/FANGUYSS
                </a>
              </div>
            )}

            {screen === "about" && (
              <div className="contentView">
                <p className="eyebrow">ABOUT THE CREATOR</p>
                <h1>
                  Hey, I&apos;m
                  <br />
                  FANGUYSS<span>.</span>
                </h1>
                <p>
                  Independent developer crafting web products, interactive OS interfaces, tools, and
                  digital experiences.
                </p>
                <a href="https://github.com/FANGUYSS" target="_blank" rel="noreferrer">
                  GitHub profile ↗
                </a>
              </div>
            )}

            {screen === "skills" && (
              <div className="contentView">
                <p className="eyebrow">CAPABILITIES / TOOLBOX</p>
                <h1>
                  What I
                  <br />
                  work with<span>.</span>
                </h1>
                <p>Tools and technologies I use while learning, experimenting and building.</p>
                {[
                  "JavaScript & TypeScript",
                  "React & Next.js",
                  "Node.js & APIs",
                  "HTML, CSS & responsive UI",
                  "Discord bots & integrations",
                  "Git, GitHub & deployment",
                  "Linux, Termux & CLI workflows",
                ].map((v, i) => (
                  <div className="listRow" key={v}>
                    <span>0{i + 1}</span>
                    <strong>{v}</strong>
                    <span>↗</span>
                  </div>
                ))}
              </div>
            )}

            {screen === "experience" && (
              <div className="contentView">
                <p className="eyebrow">BUILD LOG / JOURNEY</p>
                <h1>
                  Learning by
                  <br />
                  building<span>.</span>
                </h1>
                <p>
                  A project-led journey through web development, automation, communities and
                  open-source experiments.
                </p>
                {[
                  ["CURRENT", "PROFILE.OS — personal operating system portfolio"],
                  ["RECENT", "Open-source experiments — bots, web apps and developer tools"],
                  ["ONGOING", "Web apps, APIs, hosting and deployment experiments"],
                  ["ALWAYS", "Learning, shipping, debugging and iterating"],
                ].map(([d, v]) => (
                  <div className="listRow" key={d}>
                    <span>{d}</span>
                    <strong>{v}</strong>
                  </div>
                ))}
              </div>
            )}

            {screen === "social" && (
              <div className="contentView">
                <p className="eyebrow">PUBLIC CHANNELS / 01—04</p>
                <h1>
                  Find me
                  <br />
                  online<span>.</span>
                </h1>
                <div className="socialTerminal">
                  <pre>┌─ SOCIALS // PUBLIC CHANNELS ─────────┐</pre>
                  <a href="https://github.com/FANGUYSS" target="_blank" rel="noreferrer">
                    <strong>GitHub</strong>
                    <span>github.com/FANGUYSS ↗</span>
                  </a>
                  <a href="https://youtube.com/@fanguyss" target="_blank" rel="noreferrer">
                    <strong>YouTube</strong>
                    <span>youtube.com/@fanguyss ↗</span>
                  </a>
                  <a href="https://instagram.com/fanguyss" target="_blank" rel="noreferrer">
                    <strong>Instagram</strong>
                    <span>instagram.com/fanguyss ↗</span>
                  </a>
                  <a href="mailto:fanguyss523@gmail.com">
                    <strong>Email</strong>
                    <span>fanguyss523@gmail.com ↗</span>
                  </a>
                  <pre>└────────────────────────────────────┘</pre>
                </div>
              </div>
            )}

            {screen === "github" && (
              <div className="contentView">
                <p className="eyebrow">GITHUB / PROFILE</p>
                <h1>
                  FANGUYSS
                  <br />
                  on GitHub<span>.</span>
                </h1>
                <p>Explore repositories, experiments, and PROFILE.OS source code.</p>
                <div className="inlineActions">
                  <a
                    className="projectsGithub"
                    href="https://github.com/FANGUYSS"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open GitHub ↗
                  </a>
                  <button
                    type="button"
                    className="projectsGithub"
                    onClick={() => openApp("projects")}
                  >
                    View Live Repo Cards
                  </button>
                </div>
              </div>
            )}

            {screen === "youtube" && (
              <div className="contentView">
                <p className="eyebrow">YOUTUBE / CHANNEL</p>
                <h1>
                  Watch
                  <br />
                  @fanguyss<span>.</span>
                </h1>
                <p>Creative edits, builds, and updates on YouTube.</p>
                <a
                  className="projectsGithub"
                  href="https://youtube.com/@fanguyss"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open youtube.com/@fanguyss ↗
                </a>
              </div>
            )}

            {screen === "notes" && <NotesApp />}
            {screen === "calculator" && <CalculatorApp />}
            {screen === "camera" && <CameraApp />}
            {screen === "browser" && <BrowserApp onOpenLighter={openLighter} />}
            {screen === "arcade" && (
              <ArcadeApp
                onHighScore={(game, score) => {
                  pushNotification(
                    "Arcade",
                    `New ${game} high score!`,
                    `Reached ${score} points. Tap to keep playing.`,
                    "arcade"
                  );
                }}
              />
            )}
            {screen === "focus" && (
              <FocusApp
                remainingSec={focusRemainingSec}
                totalSec={focusTotalSec}
                running={focusRunning}
                onStartPause={() => {
                  soundEngine.playToggle(!focusRunning);
                  setFocusRunning((v) => !v);
                }}
                onSelectPreset={(seconds, label) => {
                  setFocusRunning(false);
                  setFocusTotalSec(seconds);
                  setFocusRemainingSec(seconds);
                  setFocusLabel(label);
                }}
                onReset={() => {
                  soundEngine.playTap();
                  setFocusRunning(false);
                  setFocusRemainingSec(focusTotalSec);
                }}
              />
            )}
            {screen === "sketch" && <SketchApp onOpenLighter={openLighter} />}

            {screen === "settings" && (
              <SettingsApp
                dark={dark}
                onToggleDark={toggleTheme}
                brightness={brightness}
                onChangeBrightness={(val) => {
                  setBrightness(val);
                  showHud("brightness", val);
                }}
                soundEffects={soundEffects}
                onToggleSoundEffects={() => {
                  const next = !soundEffects;
                  setSoundEffects(next);
                  if (next) soundEngine.playToggle(true);
                }}
                wallpaperReady={wallpaperReady}
                uploadMessage={uploadMessage}
                adminAuthenticated={adminAuthenticated}
                adminPassword={adminPassword}
                onChangeAdminPassword={setAdminPassword}
                adminMessage={adminMessage}
                globalSaving={globalSaving}
                onAdminLogin={() => void adminLogin()}
                onAdminLogout={() => void adminLogout()}
                onPublishGlobalConfig={() => void publishGlobalConfig()}
                customIcons={customIcons}
                onResetIcon={(name) => {
                  void deleteSharedMediaIfBlob(customIcons[name]);
                  setCustomIcons((v) => {
                    const next = { ...v };
                    delete next[name];
                    return next;
                  });
                }}
                onSaveAppIcon={(name, file) => void saveAppIcon(name, file)}
                customApps={customApps}
                newAppName={newAppName}
                onChangeNewAppName={setNewAppName}
                newAppUrl={newAppUrl}
                onChangeNewAppUrl={setNewAppUrl}
                onAddWebsiteApp={addWebsiteApp}
                onRemoveWebsiteApp={(url) =>
                  setCustomApps((v) => v.filter((x) => x.url !== url))
                }
                customSongs={customSongs}
                activeSongKey={activeSong?.key}
                isPlaying={isPlaying}
                onAddSongs={(files) => void addSongs(files)}
                onSaveSongCover={(key, file) => void saveSongCover(key, file)}
                onPlaySong={playSong}
                onRemoveSong={(key) => void removeSong(key)}
                onSetLockWallpaper={setLockWallpaper}
                onSetHomeWallpaper={setHomeWallpaper}
                onSaveCustomWallpaper={(which, file) => void saveCustomWallpaper(which, file)}
                onClearCustomWallpaper={clearCustomWallpaper}
                onSaveBootVideo={(file) => void saveBootVideo(file)}
                onClearBootVideo={clearBootVideo}
                onOpenLighter={openLighter}
                onRestoreBurn={restoreBurn}
              />
            )}

            {screen === "music" && (
              <div className="contentView">
                <p className="eyebrow">PERSONAL MUSIC LIBRARY</p>
                <h1>
                  Soundtrack
                  <br />
                  your session<span>.</span>
                </h1>
                {activeSong ? (
                  <div className="nowPlayingCard">
                    {activeSong.coverUrl ? (
                      <img
                        className="nowPlayingCover"
                        src={activeSong.coverUrl}
                        alt={`${activeSong.name} cover`}
                      />
                    ) : (
                      <div className="nowPlayingCover coverPlaceholder">♫</div>
                    )}
                    <div className="nowPlayingMeta">
                      <small>{isPlaying ? "NOW PLAYING" : "SELECTED TRACK"}</small>
                      <strong>{activeSong.name}</strong>
                      <span>
                        {musicTrack + 1} OF {playlist.length} TRACKS
                      </span>
                      <div className={`musicSpectrum ${isPlaying ? "playing" : ""}`} aria-hidden="true">
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="emptyMusic">
                    <span>♫</span>
                    <strong>Your library is empty.</strong>
                    <p>Open Settings to upload tracks to your shared music library.</p>
                    <button
                      type="button"
                      className="musicAction"
                      onClick={() => setScreen("settings")}
                    >
                      OPEN SETTINGS
                    </button>
                  </div>
                )}
                {playlist.map((song, index) => (
                  <div
                    className={`musicTrack ${musicTrack === index ? "activeMusicTrack" : ""}`}
                    key={song.key}
                  >
                    {song.coverUrl ? (
                      <img className="musicListCover" src={song.coverUrl} alt="" />
                    ) : (
                      <span className="musicListGlyph">♫</span>
                    )}
                    <div>
                      <strong>{song.name}</strong>
                      <small>
                        {index < 3 ? "Included track" : "Uploaded track"}
                        {musicTrack === index ? (isPlaying ? " · Playing" : " · Selected") : ""}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="musicAction"
                      onClick={() =>
                        musicTrack === index && isPlaying ? controlMusic("pause") : playSong(song)
                      }
                    >
                      {musicTrack === index && isPlaying ? "PAUSE" : "PLAY"}
                    </button>
                  </div>
                ))}
                <div className="musicControls">
                  <button
                    type="button"
                    onClick={() => controlMusic("previous")}
                    disabled={!playlist.length}
                  >
                    PREVIOUS
                  </button>
                  <button
                    type="button"
                    onClick={() => controlMusic(isPlaying ? "pause" : "play")}
                    disabled={!playlist.length}
                  >
                    {isPlaying ? "PAUSE" : "PLAY"}
                  </button>
                  <button
                    type="button"
                    onClick={() => controlMusic("next")}
                    disabled={!playlist.length}
                  >
                    NEXT
                  </button>
                </div>
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {panel && (
          <motion.div
            key="systemPanel"
            className="systemPanel"
            initial={{ y: "-100%" }}
            animate={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={OS_SPRING}
          >
            <div className="panelHeader">
              <span>{panel === "notifications" ? "Notifications" : "Control centre"}</span>
              <button
                type="button"
                aria-label="Close panel"
                onClick={() => {
                  soundEngine.playTap();
                  setPanel(null);
                }}
              >
                <X />
              </button>
            </div>

            {panel === "notifications" ? (
              <>
                <div className="notificationHeaderActions">
                  <span>
                    {notifications.length
                      ? `${notifications.length} notifications · swipe right to clear`
                      : "All caught up"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playDismiss();
                      setNotifications([]);
                    }}
                    disabled={!notifications.length}
                  >
                    Clear all
                  </button>
                </div>
                {notifications.length ? (
                  <AnimatePresence>
                    {notifications.map((item) => (
                      <SwipeNotificationCard
                        key={item.id}
                        item={item}
                        customIcons={customIcons}
                        onOpen={handleOpenNotification}
                        onDismiss={dismissNotification}
                      />
                    ))}
                  </AnimatePresence>
                ) : (
                  <div className="emptyNotifications">
                    <Bell />
                    <strong>No new notifications</strong>
                    <p>Terminal, music, focus timer, and arcade updates will appear here.</p>
                  </div>
                )}
                <button
                  type="button"
                  className="panelAction"
                  onClick={() => {
                    soundEngine.playTap();
                    setPanel("control");
                  }}
                >
                  Quick settings →
                </button>
              </>
            ) : (
              <>
                <div className="quickGrid">
                  {(["wifi", "bluetooth", "data", "airplane"] as const).map((k) => (
                    <button
                      type="button"
                      className={toggles[k] ? "quickTile on" : "quickTile"}
                      key={k}
                      onClick={() => toggleQuickTile(k)}
                    >
                      {k === "wifi" ? (
                        <Wifi />
                      ) : k === "bluetooth" ? (
                        <Bluetooth />
                      ) : k === "data" ? (
                        <Signal />
                      ) : (
                        <Globe />
                      )}
                      <span>{k === "data" ? "Mobile data" : k[0].toUpperCase() + k.slice(1)}</span>
                      <small>{toggles[k] ? "On" : "Off"}</small>
                    </button>
                  ))}
                </div>

                {activeSong && (
                  <div className="controlMediaCard">
                    <div
                      className="controlMediaMeta"
                      onClick={() => {
                        setPanel(null);
                        openApp("music");
                      }}
                    >
                      {activeSong.coverUrl ? (
                        <img src={activeSong.coverUrl} alt="" />
                      ) : (
                        <Music2 size={18} />
                      )}
                      <div>
                        <strong>{activeSong.name}</strong>
                        <small>{isPlaying ? "Playing" : "Paused"}</small>
                      </div>
                    </div>
                    <div className="controlMediaBtns">
                      <button
                        type="button"
                        onClick={() => controlMusic("previous")}
                        aria-label="Previous track"
                      >
                        <SkipBack size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => controlMusic(isPlaying ? "pause" : "play")}
                        aria-label={isPlaying ? "Pause" : "Play"}
                      >
                        {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => controlMusic("next")}
                        aria-label="Next track"
                      >
                        <SkipForward size={15} />
                      </button>
                    </div>
                  </div>
                )}

                <div className="sliderRow">
                  <Sun />
                  <input
                    type="range"
                    min="45"
                    max="100"
                    value={brightness}
                    onChange={(e) => {
                      const val = +e.target.value;
                      setBrightness(val);
                      showHud("brightness", val);
                    }}
                    aria-label="Brightness"
                  />
                </div>
                <div className="sliderRow">
                  {soundEffects ? <Volume2 /> : <VolumeX />}
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={volume}
                    onChange={(e) => {
                      const val = +e.target.value;
                      setVolume(val);
                      showHud("volume", val);
                    }}
                    aria-label="Volume"
                  />
                </div>

                <div className="controlMiniRow">
                  <button type="button" className="panelAction" onClick={toggleTheme}>
                    {dark ? <Sun size={14} /> : <Moon size={14} />}{" "}
                    {dark ? "Light mode" : "Dark mode"}
                  </button>
                  <button
                    type="button"
                    className="panelAction"
                    onClick={() => {
                      const next = !soundEffects;
                      setSoundEffects(next);
                      if (next) soundEngine.playToggle(true);
                    }}
                  >
                    {soundEffects ? <Volume2 size={14} /> : <VolumeX size={14} />}{" "}
                    {soundEffects ? "FX On" : "FX Muted"}
                  </button>
                </div>

                <button type="button" className="panelAction" onClick={openLighter}>
                  <Flame size={14} /> Launch Virtual Lighter
                </button>
                <button
                  type="button"
                  className="panelAction"
                  onClick={() => {
                    soundEngine.playTap();
                    setPanel("notifications");
                  }}
                >
                  ← Notifications
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <LighterOverlay
        open={lighterOpen}
        containerRef={osRootRef}
        onClose={() => setLighterOpen(false)}
        onBurnStatsChange={setBurnStats}
        restoreSignal={restoreSignal}
      />

      <button
        type="button"
        className="edgeHandle"
        aria-label="Open notifications"
        onClick={() => {
          soundEngine.playTap();
          setPanel(panel ? null : "notifications");
        }}
      />

      {screen !== "boot" && screen !== "lock" && (
        <button
          type="button"
          className="homeIndicator"
          aria-label="Go home (double-tap for recent apps)"
          onClick={handleHomeBarClick}
        />
      )}
    </main>
  );
}
