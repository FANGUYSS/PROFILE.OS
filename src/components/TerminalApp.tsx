"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ChevronRight, Plus, Terminal as TerminalIcon } from "lucide-react";
import type { AppScreen } from "@/lib/types";
import { soundEngine } from "@/lib/sound";

type AppTarget = "home" | "switcher" | AppScreen;
type PromptStyle = "starship" | "hexshell";

type Entry = {
  command?: string;
  cwd?: string;
  promptUsed?: PromptStyle;
  output: string;
  tone?: "muted" | "good" | "accent" | "warn" | "error";
};

const COMMANDS = [
  "help",
  "whoami",
  "about",
  "projects",
  "skills",
  "stack",
  "experience",
  "social",
  "socials",
  "contact",
  "discord",
  "github",
  "clear",
  "home",
  "switcher",
  "open",
  "visit",
  "date",
  "history",
  "ls",
  "pwd",
  "cd",
  "neofetch",
  "status",
  "prompt",
  "ascii",
  "showcase",
  "aesthetic",
  "coffee",
  "fortune",
  "fortytwo",
  "konami",
  "matrix",
  "secret",
  "sudo",
  "theme",
  "dark",
  "light",
  "music",
  "play",
  "pause",
  "resume",
  "next",
  "previous",
  "nowplaying",
  "lighter",
  "burn",
  "extinguish",
  "heal",
  "notes",
  "calc",
  "camera",
  "browser",
  "arcade",
  "focus",
  "sketch",
];

const ALIASES: Record<string, string> = {
  bio: "about",
  me: "whoami",
  work: "projects",
  exp: "experience",
  cv: "experience",
  socials: "social",
  lsll: "ls",
  dir: "ls",
  now: "nowplaying",
  cls: "clear",
  q: "home",
  calculator: "calc",
  fire: "lighter",
  snake: "arcade",
  timer: "focus",
  draw: "sketch",
};

const SKILLS = [
  "JavaScript / TypeScript",
  "React / Next.js",
  "Node.js",
  "HTML / CSS / WebGL",
  "Git / GitHub",
  "Discord bot development",
  "API integration",
  "Linux / Termux",
];

interface TerminalAppProps {
  onHome: () => void;
  onTheme: () => void;
  onSetDark: (dark: boolean) => void;
  onOpenApp: (app: AppTarget) => void;
  onMediaCommand: (action: "play" | "pause" | "next" | "previous") => void;
  onOpenLighter: () => void;
  onRestoreBurn: () => void;
  isPlaying: boolean;
  activeSongName: string | null;
  dark: boolean;
  discordSummary: string;
  batteryLevel: number | null;
}

export default function TerminalApp({
  onHome,
  onTheme,
  onSetDark,
  onOpenApp,
  onMediaCommand,
  onOpenLighter,
  onRestoreBurn,
  isPlaying,
  activeSongName,
  dark,
  discordSummary,
  batteryLevel,
}: TerminalAppProps) {
  const [promptStyle, setPromptStyle] = useState<PromptStyle>("starship");
  const [cwd, setCwd] = useState("~/Projects/PROFILE.OS");
  const [entries, setEntries] = useState<Entry[]>([
    {
      output:
        "   ___________________________\n  < Welcome to PROFILE.OS!! >\n   ---------------------------\n          \\    .::!!!!!!!:.\n           \\  .:!!!!!!!!!!!!\n     .!!!!::. .:!!!!!!!!!UWWW$$$\n    :$$NWX!!: .:!!!!!!XUWW$$$$$$$P\n    $$$$$##WX!: .<!!!!UW$$$$\" $$$$\n    $$$$$  $$$UX :!!UW$$$$$$$ 4$$*\n    ^$$$B  $$$$\\ $$$$$$$$$$$$ d$R\"",
      tone: "accent",
    },
    {
      output: "Starship + HexShell prompt active · Type 'help' or 'prompt' to switch style.",
      tone: "good",
    },
  ]);
  const [value, setValue] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [themeIndex, setThemeIndex] = useState(0);
  const [clockLabel, setClockLabel] = useState("12:00 AM");
  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  const themes = ["Starship Dark", "Matrix Green", "Amber Glow", "Arctic Blue"];
  const paletteClass = ["term-violet", "term-green", "term-amber", "term-blue"][themeIndex];

  useEffect(() => {
    setClockLabel(
      new Date().toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
    );
  }, [entries.length]);

  useEffect(() => {
    outputRef.current?.scrollTo({ top: outputRef.current.scrollHeight, behavior: "smooth" });
  }, [entries]);

  const suggestions = useMemo(
    () => ["help", "neofetch", "ls", "prompt", "lighter", "arcade", "focus", "music"],
    []
  );

  const renderPrompt = (style: PromptStyle, path: string, cmdText?: string, isInput = false) => {
    if (style === "hexshell") {
      return (
        <div className="hexPromptWrap">
          <div className="hexBar">
            <span className="hexSeg hexUser">⚡ fanguyss@HexShell</span>
            <span className="hexSeg hexPath">{path}</span>
            <span className="hexSeg hexTime">{clockLabel}</span>
            <span className="hexSeg hexGit">⎇ main</span>
          </div>
          <div className="starInputRow">
            <span className="hexRocket">🚀 ›</span>
            {isInput ? (
              <>
                <input
                  ref={inputRef}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="type a command…"
                  autoCapitalize="none"
                  autoComplete="off"
                  spellCheck={false}
                />
                <i className="terminalCursor" />
              </>
            ) : (
              <span className="termCmdText">{cmdText}</span>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="starPromptWrap">
        <div className="starMetaRow">
          <span className="starDir">{path}</span>
          <span className="starMuted">on</span>
          <span className="starBranch">⎇ main [✓]</span>
          <span className="starMuted">via</span>
          <span className="starNode">⬢ next@15</span>
          <span className="starTook">took 8ms</span>
        </div>
        <div className="starInputRow">
          <span className="starArrow">➜</span>
          {isInput ? (
            <>
              <input
                ref={inputRef}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="type a command…"
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
              />
              <i className="terminalCursor" />
            </>
          ) : (
            <span className="termCmdText">{cmdText}</span>
          )}
        </div>
      </div>
    );
  };

  const execute = (raw: string) => {
    const entered = raw.trim();
    if (!entered) return;
    soundEngine.playTap();
    const parts = entered.split(/\s+/);
    let cmd = parts[0].toLowerCase();
    const args = parts.slice(1);
    cmd = ALIASES[cmd] || cmd;

    if (cmd === "clear") {
      setEntries([]);
      setValue("");
      setHistory((v) => [...v, entered]);
      setHistoryIndex(-1);
      return;
    }

    let output = "";
    let tone: Entry["tone"] = "muted";
    let action: (() => void) | undefined;

    switch (cmd) {
      case "help":
        output =
          "PROFILE.OS COMMAND INDEX\n\nIDENTITY\n  whoami, about, experience, contact, discord\nWORK\n  projects, skills, stack, github\nAPPS & TOOLS\n  notes, calc, camera, browser, arcade, focus, sketch, lighter, extinguish\nSYSTEM\n  help, clear, ls, cd <dir>, pwd, date, status, neofetch, prompt, theme, dark, light\nMEDIA\n  music, play, pause, resume, next, previous, nowplaying\n\nKEYBOARD  ↑ / ↓ history · Tab autocomplete · Enter run";
        tone = "accent";
        break;
      case "whoami":
      case "about":
        output =
          "FANGUYSS / INDEPENDENT BUILDER\n\n“I design software that stays out of the way.”\nBuilding web products, developer tools, Discord bots, and interactive OS interfaces.";
        tone = "good";
        break;
      case "projects":
        output =
          "GITHUB / PUBLIC REPOSITORIES\nSource: https://github.com/FANGUYSS\nRun `open projects` to browse live repository cards.";
        tone = "accent";
        break;
      case "skills":
      case "stack":
        output =
          "TOOLBOX\n" +
          SKILLS.map((s, i) => `  ${String(i + 1).padStart(2, "0")}  ${s}`).join("\n");
        break;
      case "experience":
        output =
          "BUILD LOG\n  NOW      PROFILE.OS — personal web operating system\n  RECENT   Web apps, Discord bots, audio & WebGL toys\n  TOOLING  Linux, Termux, GitHub, Netlify Blobs";
        break;
      case "social":
      case "socials":
      case "contact":
        output =
          "FIND ME ONLINE\n  GitHub     https://github.com/FANGUYSS\n  Website    https://fanguyss.me\n  YouTube    https://youtube.com/@fanguyss\n  Instagram  https://instagram.com/fanguyss\n  Email      fanguyss523@gmail.com";
        break;
      case "discord":
        output = `DISCORD PRESENCE (Lanyard)\n  User ID: 1237229822371958908\n  Status:  ${discordSummary}`;
        tone = "warn";
        break;
      case "github":
        output = "GITHUB / FANGUYSS\n  https://github.com/FANGUYSS\n  Use `open github` or `open projects`.";
        tone = "accent";
        break;
      case "date":
        output = new Date().toString();
        tone = "good";
        break;
      case "pwd":
        output = cwd.replace("~", "/home/fanguyss");
        break;
      case "cd": {
        const nextDir = args[0] || "~/Projects/PROFILE.OS";
        const resolved =
          nextDir === "~"
            ? "~"
            : nextDir === ".."
              ? "~/Projects"
              : nextDir.startsWith("~")
                ? nextDir
                : `${cwd}/${nextDir.replace(/\/$/, "")}`;
        setCwd(resolved);
        output = "";
        tone = "good";
        break;
      }
      case "ls":
        output =
          "Mode          LastWriteTime      Length  Name\n" +
          "----          -------------      ------  ----\n" +
          "d-----        12/06/2026         <dir>   src/\n" +
          "d-----        12/06/2026         <dir>   netlify/\n" +
          "-a----        12/06/2026          4.2K   LighterOverlay.tsx\n" +
          "-a----        12/06/2026          3.1K   ArcadeApp.tsx\n" +
          "-a----        12/06/2026          2.4K   FocusApp.tsx\n" +
          "-a----        12/06/2026          2.8K   README.md";
        tone = "good";
        break;
      case "prompt": {
        const nextStyle: PromptStyle = promptStyle === "starship" ? "hexshell" : "starship";
        setPromptStyle(nextStyle);
        output = `Prompt theme switched → ${nextStyle === "starship" ? "Starship" : "HexShell Powerline"}`;
        tone = "accent";
        break;
      }
      case "status":
        output = `PROFILE.OS [ ONLINE ]\n  Session   visitor (${dark ? "dark" : "light"} mode)\n  Prompt    ${promptStyle}\n  Battery   ${batteryLevel !== null ? `${batteryLevel}%` : "simulated"}\n  Presence  ${discordSummary}\n  Audio     ${isPlaying && activeSongName ? `Playing: ${activeSongName}` : activeSongName || "Ready"}`;
        tone = "good";
        break;
      case "neofetch":
        output =
          "        .--.          fanguyss@profile-os\n       |o_o |         --------------------\n       |:_/ |         OS: PROFILE.OS\n      //   \\ \\        Prompt: " +
          (promptStyle === "starship" ? "Starship" : "HexShell") +
          "\n     (|     | )       Theme: " +
          themes[themeIndex] +
          ` (${dark ? "Dark" : "Light"})\n    /'\\_   _/` +
          "`\\       Stack: Next.js 15 · React 19 · TS\n    \\___)=(___/       Live: https://fanguyss.me";
        tone = "accent";
        break;
      case "history":
        output = history.length
          ? history.map((h, i) => `  ${String(i + 1).padStart(2, "0")}  ${h}`).join("\n")
          : "No commands in this session yet.";
        break;
      case "open":
      case "visit": {
        const target = (args[0] || "").toLowerCase();
        if (target === "lighter" || target === "burn" || target === "fire") {
          output = "Igniting studio lighter…";
          tone = "warn";
          action = onOpenLighter;
          break;
        }
        const map: Record<string, AppTarget> = {
          home: "home",
          switcher: "switcher",
          projects: "projects",
          about: "about",
          skills: "skills",
          experience: "experience",
          social: "social",
          music: "music",
          settings: "settings",
          github: "github",
          youtube: "youtube",
          terminal: "terminal",
          notes: "notes",
          calc: "calculator",
          calculator: "calculator",
          camera: "camera",
          browser: "browser",
          arcade: "arcade",
          snake: "arcade",
          focus: "focus",
          timer: "focus",
          sketch: "sketch",
          draw: "sketch",
        };
        if (map[target]) {
          output = `Opening ${target}…`;
          action = () => (target === "home" ? onHome() : onOpenApp(map[target]));
          tone = "good";
        } else if (target.startsWith("http")) {
          output = `External link: ${target}`;
          action = () => window.open(target, "_blank", "noopener,noreferrer");
        } else {
          output =
            "Usage: open <home|projects|notes|calc|camera|browser|arcade|focus|sketch|lighter|music|settings>";
        }
        break;
      }
      case "lighter":
      case "burn":
        output = "Igniting lighter… Drag over anything to burn through it.";
        tone = "warn";
        action = onOpenLighter;
        break;
      case "extinguish":
      case "heal":
        output = "Extinguishing flames and restoring screen…";
        tone = "good";
        action = onRestoreBurn;
        break;
      case "notes":
      case "calc":
      case "camera":
      case "browser":
      case "arcade":
      case "focus":
      case "sketch": {
        const appId: AppScreen = cmd === "calc" ? "calculator" : cmd;
        output = `Launching ${appId}…`;
        tone = "good";
        action = () => onOpenApp(appId);
        break;
      }
      case "switcher":
        output = "Opening recent app switcher…";
        tone = "good";
        action = () => onOpenApp("switcher");
        break;
      case "home":
        output = "Returning to home screen…";
        action = onHome;
        tone = "good";
        break;
      case "music":
        output = "Opening Music library…";
        tone = "good";
        action = () => onOpenApp("music");
        break;
      case "play":
      case "resume":
        onMediaCommand("play");
        output = `Playing ${activeSongName || "selected track"}…`;
        tone = "good";
        break;
      case "pause":
        onMediaCommand("pause");
        output = `Paused${activeSongName ? `: ${activeSongName}` : "."}`;
        break;
      case "next":
        onMediaCommand("next");
        output = "Skipping to next track.";
        break;
      case "previous":
        onMediaCommand("previous");
        output = "Returning to previous track.";
        break;
      case "nowplaying":
        output = `${isPlaying ? "▶ NOW PLAYING" : "Ⅱ PAUSED"}: ${activeSongName || "No track selected"}`;
        tone = isPlaying ? "good" : "muted";
        break;
      case "dark":
        onSetDark(true);
        output = "System appearance switched to Dark mode.";
        tone = "good";
        break;
      case "light":
        onSetDark(false);
        output = "System appearance switched to Light mode.";
        tone = "good";
        break;
      case "theme":
        setThemeIndex((v) => (v + 1) % themes.length);
        output = `Terminal palette → ${themes[(themeIndex + 1) % themes.length]}`;
        tone = "good";
        break;
      case "showcase":
      case "aesthetic":
        output =
          "PROFILE.OS DESIGN\n  01  STARSHIP / HEXSHELL  powerline terminal prompts\n  02  SQUIRCLE SUITE       custom vector gradient app icons\n  03  PAPER BURN SHADER    fractal noise propagation lighter\n  04  SPRING PHYSICS       gesture lock, dynamic island & switcher";
        tone = "accent";
        break;
      case "ascii":
        output = "     /\\_/\\\n    ( o.o )\n     > ^ <\n  curious terminal cat";
        tone = "accent";
        break;
      case "coffee":
        output =
          "   ( (\n    ) )\n  ........\n  |      |]  One coffee. Infinite side quests.\n  \\______/";
        tone = "good";
        break;
      case "fortune":
        output = [
          "Make it work. Make it clear. Make it delightful.",
          "The best feature is the one that solves a real problem.",
          "Every expert was once a beginner who kept shipping.",
        ][Math.floor(Math.random() * 3)];
        tone = "accent";
        break;
      case "fortytwo":
        output = "42 — the answer is easy. Asking the right question is the hard part.";
        break;
      case "konami":
        output = "↑ ↑ ↓ ↓ ← → ← → B A  //  secret sequence acknowledged.";
        tone = "good";
        break;
      case "matrix":
        output =
          "01010111 01100001 01101011 01100101 00100000 01110101 01110000\nWake up, developer… Follow the white rabbit. 🐇";
        tone = "good";
        break;
      case "secret":
        output = "You found the quiet corner. Keep creating things worth sharing.";
        tone = "accent";
        break;
      case "sudo":
        output = "Nice try 😄\nThis is a portfolio shell, not a privileged system.";
        tone = "warn";
        break;
      default:
        output = `command not found: ${cmd}\nType 'help' to see available commands.`;
        tone = "error";
    }

    setEntries((v) => [
      ...v,
      { command: entered, cwd, promptUsed: promptStyle, output, tone },
    ]);
    setHistory((v) => [...v, entered]);
    setHistoryIndex(-1);
    setValue("");
    action?.();
  };

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      execute(value);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (history.length) {
        const i = historyIndex < 0 ? history.length - 1 : Math.max(0, historyIndex - 1);
        setHistoryIndex(i);
        setValue(history[i]);
      }
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex >= 0) {
        const i = historyIndex + 1;
        if (i >= history.length) {
          setHistoryIndex(-1);
          setValue("");
        } else {
          setHistoryIndex(i);
          setValue(history[i]);
        }
      }
    }
    if (e.key === "Tab") {
      e.preventDefault();
      const q = value.toLowerCase();
      const matches = COMMANDS.filter((c) => c.startsWith(q));
      if (matches.length === 1) setValue(matches[0]);
      else if (matches.length > 1)
        setEntries((v) => [...v, { command: value, cwd, promptUsed: promptStyle, output: matches.join("   "), tone: "accent" }]);
    }
    if (e.key === "Escape") inputRef.current?.blur();
  }

  return (
    <div className={`terminalApp ${paletteClass}`} onClick={() => inputRef.current?.focus()}>
      <div className="terminalToolbar">
        <div className="terminalTabActive">
          <TerminalIcon size={12} />
          <span>fanguyss@profile-os</span>
        </div>
        <div className="terminalTabActions">
          <button
            type="button"
            className="terminalTabBtn"
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playTap();
              setPromptStyle((s) => (s === "starship" ? "hexshell" : "starship"));
            }}
            title="Switch prompt style"
          >
            {promptStyle === "starship" ? "Starship" : "HexShell"}
          </button>
          <button
            type="button"
            className="terminalTabPlus"
            aria-label="Cycle terminal palette"
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playTap();
              setThemeIndex((v) => (v + 1) % themes.length);
            }}
          >
            <Plus size={13} />
          </button>
        </div>
      </div>

      <div className="terminalOutput" ref={outputRef}>
        {entries.map((entry, i) => (
          <div className="terminalEntry" key={i}>
            {entry.command &&
              renderPrompt(entry.promptUsed || promptStyle, entry.cwd || cwd, entry.command, false)}
            {entry.output && (
              <pre className={`terminalResult ${entry.tone || ""}`}>{entry.output}</pre>
            )}
          </div>
        ))}
        <div className="terminalInputWrap">{renderPrompt(promptStyle, cwd, undefined, true)}</div>
      </div>

      <div className="terminalSuggestions">
        {suggestions.map((s) => (
          <button
            type="button"
            key={s}
            onClick={(e) => {
              e.stopPropagation();
              execute(s);
            }}
          >
            {s}
            <ChevronRight size={11} />
          </button>
        ))}
      </div>

      <div className="terminalFooter">
        <span>↑↓ HISTORY</span>
        <span>TAB AUTOCOMPLETE</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTheme();
          }}
        >
          OS THEME <ArrowUpRight size={11} />
        </button>
      </div>
    </div>
  );
}
