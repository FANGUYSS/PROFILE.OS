"use client";

import { useId } from "react";

interface AppIconProps {
  name: string;
  customUrl?: string;
  size?: "sm" | "md" | "lg";
}

export default function AppIcon({ name, customUrl, size = "lg" }: AppIconProps) {
  const uid = useId().replace(/:/g, "");
  const cls = `appSquircle appSquircle-${size}`;

  if (customUrl) {
    return <img className={`${cls} customAppIconImg`} src={customUrl} alt="" />;
  }

  const g = (suffix: string) => `${uid}-${suffix}`;

  const renderArtwork = () => {
    switch (name) {
      case "Terminal":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1b1f2e" />
                <stop offset="100%" stopColor="#090b12" />
              </linearGradient>
              <linearGradient id={g("fg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#65f5b8" />
                <stop offset="100%" stopColor="#8e82ff" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <rect x="6" y="8" width="52" height="48" rx="11" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.09)" />
            <path d="M18 24 L29 32 L18 40" fill="none" stroke={`url(#${g("fg")})`} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="33" y="37" width="13" height="4" rx="2" fill="#8e82ff" />
          </svg>
        );

      case "Projects":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4f46e5" />
                <stop offset="100%" stopColor="#7c3aed" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <rect x="13" y="16" width="38" height="10" rx="5" fill="rgba(255,255,255,0.32)" />
            <rect x="13" y="29" width="38" height="20" rx="6" fill="#ffffff" fillOpacity="0.94" />
            <circle cx="21" cy="39" r="3" fill="#5b21b6" />
            <rect x="27" y="37" width="17" height="4" rx="2" fill="#5b21b6" fillOpacity="0.7" />
          </svg>
        );

      case "About":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#26293d" />
                <stop offset="100%" stopColor="#5846c8" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <circle cx="32" cy="24" r="9.5" fill="#f7f5ff" />
            <path d="M16 50 C16 39, 48 39, 48 50" fill="#f7f5ff" opacity="0.92" />
            <circle cx="48" cy="17" r="4" fill="#65f5b8" />
          </svg>
        );

      case "Skills":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0891b2" />
                <stop offset="100%" stopColor="#2563eb" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <path d="M32 13 L37 27 L51 32 L37 37 L32 51 L27 37 L13 32 L27 27 Z" fill="#ffffff" fillOpacity="0.95" />
            <circle cx="47" cy="17" r="3.2" fill="#a5f3fc" />
          </svg>
        );

      case "Experience":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#d97706" />
                <stop offset="100%" stopColor="#ea580c" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <path d="M18 42 L28 31 L36 37 L47 21" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="18" cy="42" r="3.5" fill="#fef3c7" />
            <circle cx="47" cy="21" r="3.5" fill="#fef3c7" />
          </svg>
        );

      case "Social":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ec4899" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <circle cx="21" cy="32" r="6" fill="#fff" />
            <circle cx="43" cy="20" r="5.5" fill="#fff" fillOpacity="0.9" />
            <circle cx="43" cy="44" r="5.5" fill="#fff" fillOpacity="0.9" />
            <path d="M26 29 L38 22 M26 35 L38 42" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        );

      case "Music":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fb7185" />
                <stop offset="100%" stopColor="#e11d48" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <path d="M27 42 V21 L47 17 V38" fill="none" stroke="#fff" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="22" cy="44" r="6" fill="#fff" />
            <circle cx="42" cy="40" r="6" fill="#fff" />
          </svg>
        );

      case "Lighter":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#262834" />
                <stop offset="100%" stopColor="#12131a" />
              </linearGradient>
              <linearGradient id={g("fl")} x1="0.5" y1="1" x2="0.5" y2="0">
                <stop offset="0%" stopColor="#ff4500" />
                <stop offset="55%" stopColor="#ff9b24" />
                <stop offset="100%" stopColor="#fff3b0" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <path d="M32 11 C39 19, 42 26, 37 32 C35 35, 29 35, 27 32 C23 26, 26 19, 32 11 Z" fill={`url(#${g("fl")})`} />
            <path d="M32 21 C35 25, 35 29, 32 32 C29 29, 29 25, 32 21 Z" fill="#67b8ff" />
            <rect x="23" y="34" width="18" height="6" rx="2" fill="#cbd5e1" />
            <rect x="21" y="40" width="22" height="14" rx="4" fill="#475569" stroke="rgba(255,255,255,0.22)" />
          </svg>
        );

      case "Notes":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <rect width="64" height="64" rx="16" fill="#f8fafc" />
            <path d="M0 16 C0 7, 7 0, 16 0 H48 C57 0, 64 7, 64 16 V21 H0 Z" fill="#f59e0b" />
            <line x1="12" y1="31" x2="52" y2="31" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="12" y1="40" x2="52" y2="40" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="12" y1="49" x2="39" y2="49" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        );

      case "Calculator":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <rect width="64" height="64" rx="16" fill="#1e202b" />
            <rect x="13" y="13" width="38" height="12" rx="4" fill="#323648" />
            <circle cx="19" cy="34" r="4.5" fill="#64748b" />
            <circle cx="32" cy="34" r="4.5" fill="#64748b" />
            <circle cx="45" cy="34" r="4.5" fill="#f97316" />
            <circle cx="19" cy="47" r="4.5" fill="#64748b" />
            <circle cx="32" cy="47" r="4.5" fill="#64748b" />
            <circle cx="45" cy="47" r="4.5" fill="#f97316" />
          </svg>
        );

      case "Camera":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#d4d8e2" />
                <stop offset="100%" stopColor="#8891a4" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <path d="M14 23 H22 L25 18 H39 L42 23 H50 C52 23 54 25 54 27 V45 C54 47 52 49 50 49 H14 C12 49 10 47 10 45 V27 C10 25 12 23 14 23 Z" fill="#181a24" />
            <circle cx="32" cy="36" r="10" fill="#2e3552" stroke="#94a3b8" strokeWidth="2.5" />
            <circle cx="32" cy="36" r="5" fill="#38bdf8" fillOpacity="0.65" />
            <circle cx="46" cy="28" r="2" fill="#fbbf24" />
          </svg>
        );

      case "Browser":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#2563eb" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <circle cx="32" cy="32" r="20" fill="none" stroke="#fff" strokeWidth="2.5" strokeOpacity="0.9" />
            <polygon points="40,24 35,35 24,40 29,29" fill="#fff" />
            <polygon points="40,24 35,35 29,29" fill="#f43f5e" />
          </svg>
        );

      case "Arcade":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#31105f" />
                <stop offset="100%" stopColor="#6d28d9" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <rect x="13" y="21" width="38" height="24" rx="10" fill="#18102a" stroke="#a78bfa" strokeWidth="2" />
            <path d="M23 28 V38 M18 33 H28" stroke="#65f5b8" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="40" cy="30" r="2.8" fill="#f472b6" />
            <circle cx="45" cy="35" r="2.8" fill="#38bdf8" />
          </svg>
        );

      case "Focus":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0f766e" />
                <stop offset="100%" stopColor="#10b981" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <circle cx="32" cy="34" r="16" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="4" />
            <path d="M32 18 A16 16 0 1 1 19 43" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
            <path d="M32 25 V34 L38 38" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="27" y="11" width="10" height="4" rx="2" fill="#fff" />
          </svg>
        );

      case "Sketch":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fff7ed" />
                <stop offset="100%" stopColor="#fed7aa" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <path d="M15 44 C22 25, 32 45, 48 20" fill="none" stroke="#ea580c" strokeWidth="5" strokeLinecap="round" />
            <circle cx="48" cy="20" r="4" fill="#2563eb" />
          </svg>
        );

      case "Settings":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#64748b" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <circle cx="32" cy="32" r="14" fill="none" stroke="#e2e8f0" strokeWidth="6" strokeDasharray="5 4" />
            <circle cx="32" cy="32" r="6" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2.5" />
          </svg>
        );

      case "GitHub":
      case "Source":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <rect width="64" height="64" rx="16" fill="#16181f" />
            <path
              d="M32 14 C21.5 14 13 22.5 13 33 C13 41.4 18.4 48.5 26 51 C27 51.2 27.3 50.6 27.3 50.1 V46.6 C22 47.7 20.9 44.3 20.9 44.3 C20 42.1 18.8 41.5 18.8 41.5 C17.1 40.3 18.9 40.3 18.9 40.3 C20.8 40.4 21.8 42.3 21.8 42.3 C23.5 45.2 26.2 44.3 27.4 43.8 C27.6 42.6 28.1 41.7 28.6 41.3 C24.4 40.8 19.9 39.2 19.9 32 C19.9 29.9 20.7 28.2 21.9 26.9 C21.7 26.4 21 24.4 22.1 21.8 C22.1 21.8 23.7 21.3 27.4 23.8 C28.9 23.4 30.5 23.2 32 23.2 C33.5 23.2 35.1 23.4 36.6 23.8 C40.3 21.3 41.9 21.8 41.9 21.8 C43 24.4 42.3 26.4 42.1 26.9 C43.3 28.2 44.1 29.9 44.1 32 C44.1 39.2 39.6 40.8 35.4 41.3 C36.1 41.9 36.7 43 36.7 44.8 V50.1 C36.7 50.6 37 51.2 38 51 C45.6 48.5 51 41.4 51 33 C51 22.5 42.5 14 32 14 Z"
              fill={name === "Source" ? "#a78bfa" : "#ffffff"}
            />
          </svg>
        );

      case "YouTube":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <rect width="64" height="64" rx="16" fill="#dc2626" />
            <rect x="13" y="20" width="38" height="24" rx="7" fill="#ffffff" />
            <polygon points="28,26 40,32 28,38" fill="#dc2626" />
          </svg>
        );

      case "Instagram":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="50%" stopColor="#ec4899" />
                <stop offset="100%" stopColor="#7c3aed" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <rect x="16" y="16" width="32" height="32" rx="9" fill="none" stroke="#fff" strokeWidth="3.5" />
            <circle cx="32" cy="32" r="7.5" fill="none" stroke="#fff" strokeWidth="3.5" />
            <circle cx="42" cy="22" r="2.2" fill="#fff" />
          </svg>
        );

      case "Email":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0284c7" />
                <stop offset="100%" stopColor="#38bdf8" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <rect x="13" y="20" width="38" height="24" rx="5" fill="#fff" />
            <path d="M14 22 L32 35 L50 22" fill="none" stroke="#0284c7" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );

      case "Spotify":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <rect width="64" height="64" rx="16" fill="#16a34a" />
            <path d="M18 25 C28 22, 39 23, 47 28" fill="none" stroke="#052e16" strokeWidth="4.2" strokeLinecap="round" />
            <path d="M20 34 C29 31, 38 32, 44 36" fill="none" stroke="#052e16" strokeWidth="3.8" strokeLinecap="round" />
            <path d="M22 42 C29 40, 36 41, 41 44" fill="none" stroke="#052e16" strokeWidth="3.4" strokeLinecap="round" />
          </svg>
        );

      case "CodePen":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <rect width="64" height="64" rx="16" fill="#18181b" />
            <polygon points="32,14 49,25 49,39 32,50 15,39 15,25" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinejoin="round" />
            <path d="M32 14 V26 M32 38 V50 M15 25 L32 38 L49 25 M15 39 L32 26 L49 39" fill="none" stroke="#a1a1aa" strokeWidth="2.4" strokeLinejoin="round" />
          </svg>
        );

      case "Discord":
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <rect width="64" height="64" rx="16" fill="#5865F2" />
            <path d="M21 23 C25 21 39 21 43 23 C46 29 47 36 45 43 C41 45 38 45 36 44 L34 41 C33 41 31 41 30 41 L28 44 C26 45 23 45 19 43 C17 36 18 29 21 23 Z" fill="#fff" />
            <circle cx="26.5" cy="33" r="3" fill="#5865F2" />
            <circle cx="37.5" cy="33" r="3" fill="#5865F2" />
          </svg>
        );

      default:
        return (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id={g("bg")} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#0ea5e9" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${g("bg")})`} />
            <text
              x="32"
              y="40"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="26"
              fontWeight="800"
              fontFamily="Manrope, system-ui, sans-serif"
            >
              {name.slice(0, 1).toUpperCase()}
            </text>
          </svg>
        );
    }
  };

  return <span className={cls}>{renderArtwork()}</span>;
}
