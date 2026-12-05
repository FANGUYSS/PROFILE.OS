"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { soundEngine } from "@/lib/sound";

interface NoteItem {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
}

const DEFAULT_NOTES: NoteItem[] = [
  {
    id: "welcome",
    title: "Welcome to PROFILE.OS",
    body: "Swipe up from Lock, explore Widgets, open Terminal, or try the Lighter app to literally burn cards & videos with fire sound effects.",
    updatedAt: "Pinned",
  },
  {
    id: "stack",
    title: "Currently Building",
    body: "Next.js 15 · React 19 · Motion springs · Web Audio procedural synthesis · Netlify Blobs global admin.",
    updatedAt: "Pinned",
  },
  {
    id: "tips",
    title: "Hidden Terminal Commands",
    body: "Try: neofetch, showcase, lighter, matrix, fortune, konami, coffee, sudo, open camera.",
    updatedAt: "FANGUYSS",
  },
];

const STORAGE_KEY = "profile_os_notes_v1";

export default function NotesApp() {
  const [notes, setNotes] = useState<NoteItem[]>(DEFAULT_NOTES);
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_NOTES[0].id);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as NoteItem[];
        if (Array.isArray(parsed) && parsed.length) {
          setNotes(parsed);
          setSelectedId(parsed[0].id);
        }
      }
    } catch {
      // Ignore storage failures
    }
  }, []);

  const persist = (next: NoteItem[]) => {
    setNotes(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage failures
    }
  };

  const active = notes.find((n) => n.id === selectedId) || notes[0] || null;

  const createNote = () => {
    soundEngine.playTap();
    const id = `note-${Date.now()}`;
    const item: NoteItem = {
      id,
      title: "Untitled Note",
      body: "",
      updatedAt: new Date().toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }),
    };
    persist([item, ...notes]);
    setSelectedId(id);
  };

  const updateActive = (patch: Partial<Pick<NoteItem, "title" | "body">>) => {
    if (!active) return;
    const stamp = new Date().toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    persist(
      notes.map((n) => (n.id === active.id ? { ...n, ...patch, updatedAt: stamp } : n))
    );
  };

  const deleteNote = (id: string) => {
    soundEngine.playTap();
    const remaining = notes.filter((n) => n.id !== id);
    persist(remaining.length ? remaining : DEFAULT_NOTES);
    if (selectedId === id) {
      setSelectedId((remaining[0] || DEFAULT_NOTES[0]).id);
    }
  };

  return (
    <div className="contentView notesView">
      <div className="notesHeader">
        <div>
          <p className="eyebrow">PERSONAL SCRATCHPAD</p>
          <h2>Notes</h2>
        </div>
        <button type="button" className="notesAddBtn" onClick={createNote}>
          <Plus size={15} /> New
        </button>
      </div>

      <div className="notesStrip">
        {notes.map((note) => (
          <button
            type="button"
            key={note.id}
            className={`noteCard ${active?.id === note.id ? "active" : ""}`}
            onClick={() => {
              soundEngine.playTap();
              setSelectedId(note.id);
            }}
          >
            <strong>{note.title || "Untitled"}</strong>
            <small>{note.updatedAt}</small>
          </button>
        ))}
      </div>

      {active && (
        <div className="noteEditor glassCard">
          <div className="noteEditorTop">
            <input
              value={active.title}
              onChange={(e) => updateActive({ title: e.target.value })}
              placeholder="Note title"
              aria-label="Note title"
            />
            <button
              type="button"
              onClick={() => deleteNote(active.id)}
              aria-label="Delete note"
            >
              <Trash2 size={14} />
            </button>
          </div>
          <textarea
            value={active.body}
            onChange={(e) => updateActive({ body: e.target.value })}
            placeholder="Write thoughts, ideas, or burn this note with the Lighter…"
            rows={7}
            aria-label="Note contents"
          />
        </div>
      )}
    </div>
  );
}
