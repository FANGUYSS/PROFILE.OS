import { WallpaperId } from "./wallpapers";

export type AppScreen =
  | "terminal"
  | "projects"
  | "about"
  | "skills"
  | "experience"
  | "social"
  | "settings"
  | "music"
  | "notes"
  | "calculator"
  | "camera"
  | "browser"
  | "arcade"
  | "focus"
  | "sketch"
  | "github"
  | "youtube";

export type Screen = "boot" | "lock" | "home" | "widgets" | "drawer" | "switcher" | AppScreen;

export type Panel = "notifications" | "control" | null;

export interface Song {
  name: string;
  url: string;
  key: string;
  coverUrl?: string;
}

export interface CustomApp {
  name: string;
  url: string;
  icon?: string;
}

export interface NotificationItem {
  id: number;
  app: string;
  title: string;
  message: string;
  time: string;
  target?: Screen;
}

export interface RepoItem {
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count?: number;
  updated_at?: string;
  fork: boolean;
}

export interface DiscordPresence {
  state: string;
  details?: string;
  name?: string;
}

export interface WeatherState {
  temp: number;
  code: number;
  city: string;
}

export interface ProfileConfig {
  dark: boolean;
  brightness: number;
  volume: number;
  lockWallpaper: WallpaperId;
  homeWallpaper: WallpaperId;
  customIcons: Record<string, string>;
  customApps: CustomApp[];
  customSongs: Song[];
  lockMedia: string | null;
  homeMedia: string | null;
  bootMedia: string | null;
}

export const APP_TITLES: Record<AppScreen, string> = {
  terminal: "Terminal",
  projects: "Projects",
  about: "About",
  skills: "Skills",
  experience: "Experience",
  social: "Social",
  settings: "Settings",
  music: "Music",
  notes: "Notes",
  calculator: "Calculator",
  camera: "Camera",
  browser: "Browser",
  arcade: "Arcade",
  focus: "Focus",
  sketch: "Sketch",
  github: "GitHub",
  youtube: "YouTube",
};

export const APP_SCREENS = Object.keys(APP_TITLES) as AppScreen[];
