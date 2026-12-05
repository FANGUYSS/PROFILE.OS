"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Trophy } from "lucide-react";
import { soundEngine } from "@/lib/sound";

interface ArcadeAppProps {
  onHighScore?: (game: string, score: number) => void;
}

type Mode = "snake" | "2048";
type Dir = { x: number; y: number };

const GRID = 12;
const SNAKE_BEST_KEY = "profile_os_snake_best";
const TILE_BEST_KEY = "profile_os_2048_best";

function emptyBoard(): number[][] {
  return Array.from({ length: 4 }, () => [0, 0, 0, 0]);
}

function addRandomTile(board: number[][]): number[][] {
  const next = board.map((r) => [...r]);
  const empty: Array<[number, number]> = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (next[r][c] === 0) empty.push([r, c]);
    }
  }
  if (!empty.length) return next;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  next[r][c] = Math.random() < 0.88 ? 2 : 4;
  return next;
}

function slideRowLeft(row: number[]): { row: number[]; points: number } {
  const nonZero = row.filter((v) => v !== 0);
  const out: number[] = [];
  let points = 0;
  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const merged = nonZero[i] * 2;
      out.push(merged);
      points += merged;
      i++;
    } else {
      out.push(nonZero[i]);
    }
  }
  while (out.length < 4) out.push(0);
  return { row: out, points };
}

export default function ArcadeApp({ onHighScore }: ArcadeAppProps) {
  const [mode, setMode] = useState<Mode>("snake");

  // Snake state
  const [snake, setSnake] = useState<Array<{ x: number; y: number }>>([
    { x: 5, y: 6 },
    { x: 4, y: 6 },
    { x: 3, y: 6 },
  ]);
  const [food, setFood] = useState({ x: 8, y: 4 });
  const [dir, setDir] = useState<Dir>({ x: 1, y: 0 });
  const [snakeRunning, setSnakeRunning] = useState(false);
  const [snakeOver, setSnakeOver] = useState(false);
  const [snakeScore, setSnakeScore] = useState(0);
  const [snakeBest, setSnakeBest] = useState(0);

  // 2048 state
  const [board, setBoard] = useState<number[][]>(() => addRandomTile(addRandomTile(emptyBoard())));
  const [score2048, setScore2048] = useState(0);
  const [best2048, setBest2048] = useState(0);

  useEffect(() => {
    try {
      const sb = Number(window.localStorage.getItem(SNAKE_BEST_KEY) || 0);
      const tb = Number(window.localStorage.getItem(TILE_BEST_KEY) || 0);
      if (sb > 0) setSnakeBest(sb);
      if (tb > 0) setBest2048(tb);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const resetSnake = useCallback(() => {
    soundEngine.playTap();
    setSnake([
      { x: 5, y: 6 },
      { x: 4, y: 6 },
      { x: 3, y: 6 },
    ]);
    setFood({ x: 8, y: 4 });
    setDir({ x: 1, y: 0 });
    setSnakeScore(0);
    setSnakeOver(false);
    setSnakeRunning(true);
  }, []);

  const turnSnake = useCallback((next: Dir) => {
    setSnakeRunning(true);
    setDir((cur) => (cur.x + next.x === 0 && cur.y + next.y === 0 ? cur : next));
  }, []);

  // Snake tick
  useEffect(() => {
    if (mode !== "snake" || !snakeRunning || snakeOver) return;
    const id = window.setInterval(() => {
      setSnake((prev) => {
        const head = { x: prev[0].x + dir.x, y: prev[0].y + dir.y };
        if (
          head.x < 0 ||
          head.y < 0 ||
          head.x >= GRID ||
          head.y >= GRID ||
          prev.some((seg) => seg.x === head.x && seg.y === head.y)
        ) {
          soundEngine.playLock();
          setSnakeOver(true);
          setSnakeRunning(false);
          return prev;
        }
        const ate = head.x === food.x && head.y === food.y;
        const nextSnake = [head, ...(ate ? prev : prev.slice(0, -1))];
        if (ate) {
          soundEngine.playToggle(true);
          setSnakeScore((s) => {
            const ns = s + 10;
            if (ns > snakeBest) {
              setSnakeBest(ns);
              try {
                window.localStorage.setItem(SNAKE_BEST_KEY, String(ns));
              } catch {
                // Ignore
              }
              if (ns >= 30) onHighScore?.("Snake", ns);
            }
            return ns;
          });
          let fx = Math.floor(Math.random() * GRID);
          let fy = Math.floor(Math.random() * GRID);
          let guard = 0;
          while (nextSnake.some((seg) => seg.x === fx && seg.y === fy) && guard < 40) {
            fx = Math.floor(Math.random() * GRID);
            fy = Math.floor(Math.random() * GRID);
            guard++;
          }
          setFood({ x: fx, y: fy });
        }
        return nextSnake;
      });
    }, 165);
    return () => window.clearInterval(id);
  }, [mode, snakeRunning, snakeOver, dir, food, snakeBest, onHighScore]);

  // 2048 move
  const move2048 = useCallback(
    (direction: "left" | "right" | "up" | "down") => {
      soundEngine.playTap();
      setBoard((prev) => {
        const rotateRight = (m: number[][]) =>
          m[0].map((_, c) => m.map((_, r) => m[3 - r][c]));

        let work = prev.map((r) => [...r]);
        let turns = 0;
        if (direction === "up") turns = 3;
        else if (direction === "right") turns = 2;
        else if (direction === "down") turns = 1;

        for (let i = 0; i < turns; i++) work = rotateRight(work);

        let gained = 0;
        let moved = false;
        const slid = work.map((row) => {
          const res = slideRowLeft(row);
          if (res.row.some((v, idx) => v !== row[idx])) moved = true;
          gained += res.points;
          return res.row;
        });

        let restored = slid;
        for (let i = 0; i < (4 - turns) % 4; i++) restored = rotateRight(restored);
        if (!moved) return prev;

        if (gained > 0) {
          setScore2048((s) => {
            const ns = s + gained;
            if (ns > best2048) {
              setBest2048(ns);
              try {
                window.localStorage.setItem(TILE_BEST_KEY, String(ns));
              } catch {
                // Ignore
              }
              if (ns >= 128) onHighScore?.("2048", ns);
            }
            return ns;
          });
        }
        return addRandomTile(restored);
      });
    },
    [best2048, onHighScore]
  );

  // Keyboard bindings
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (mode === "snake") {
        if (e.key === "ArrowUp") {
          e.preventDefault();
          turnSnake({ x: 0, y: -1 });
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          turnSnake({ x: 0, y: 1 });
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          turnSnake({ x: -1, y: 0 });
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          turnSnake({ x: 1, y: 0 });
        }
      } else {
        if (e.key === "ArrowUp") {
          e.preventDefault();
          move2048("up");
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          move2048("down");
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          move2048("left");
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          move2048("right");
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, turnSnake, move2048]);

  return (
    <div className="contentView arcadeView">
      <div className="browserTabs">
        <button
          type="button"
          className={mode === "snake" ? "active" : ""}
          onClick={() => {
            soundEngine.playTap();
            setMode("snake");
          }}
        >
          Snake
        </button>
        <button
          type="button"
          className={mode === "2048" ? "active" : ""}
          onClick={() => {
            soundEngine.playTap();
            setMode("2048");
          }}
        >
          2048
        </button>
      </div>

      {mode === "snake" ? (
        <div className="arcadeCard glassCard">
          <div className="arcadeScoreRow">
            <span>SCORE: <strong>{snakeScore}</strong></span>
            <span><Trophy size={13} /> BEST: <strong>{snakeBest}</strong></span>
            <button type="button" className="miniReset" onClick={resetSnake}>
              <RotateCcw size={12} /> {snakeOver || !snakeRunning ? "Play" : "Reset"}
            </button>
          </div>

          <div className="snakeGrid" role="grid" aria-label="Snake board">
            {Array.from({ length: GRID * GRID }, (_, idx) => {
              const x = idx % GRID;
              const y = Math.floor(idx / GRID);
              const isHead = snake[0]?.x === x && snake[0]?.y === y;
              const isBody = !isHead && snake.some((s) => s.x === x && s.y === y);
              const isFood = food.x === x && food.y === y;
              return (
                <div
                  key={idx}
                  className={`snakeCell ${isHead ? "head" : isBody ? "body" : isFood ? "food" : ""}`}
                />
              );
            })}
          </div>

          {snakeOver && <p className="arcadeBanner">Game Over · Tap Play to restart</p>}

          <div className="dpad">
            <button type="button" onClick={() => turnSnake({ x: 0, y: -1 })} aria-label="Up">
              <ArrowUp size={16} />
            </button>
            <div className="dpadMid">
              <button type="button" onClick={() => turnSnake({ x: -1, y: 0 })} aria-label="Left">
                <ArrowLeft size={16} />
              </button>
              <button type="button" onClick={() => turnSnake({ x: 1, y: 0 })} aria-label="Right">
                <ArrowRight size={16} />
              </button>
            </div>
            <button type="button" onClick={() => turnSnake({ x: 0, y: 1 })} aria-label="Down">
              <ArrowDown size={16} />
            </button>
          </div>
        </div>
      ) : (
        <div className="arcadeCard glassCard">
          <div className="arcadeScoreRow">
            <span>SCORE: <strong>{score2048}</strong></span>
            <span><Trophy size={13} /> BEST: <strong>{best2048}</strong></span>
            <button
              type="button"
              className="miniReset"
              onClick={() => {
                soundEngine.playTap();
                setBoard(addRandomTile(addRandomTile(emptyBoard())));
                setScore2048(0);
              }}
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>

          <div className="tileGrid2048">
            {board.flat().map((val, idx) => (
              <div key={idx} className={`tile2048 val-${val > 2048 ? "max" : val}`}>
                {val > 0 ? val : ""}
              </div>
            ))}
          </div>

          <div className="dpad">
            <button type="button" onClick={() => move2048("up")} aria-label="Slide Up">
              <ArrowUp size={16} />
            </button>
            <div className="dpadMid">
              <button type="button" onClick={() => move2048("left")} aria-label="Slide Left">
                <ArrowLeft size={16} />
              </button>
              <button type="button" onClick={() => move2048("right")} aria-label="Slide Right">
                <ArrowRight size={16} />
              </button>
            </div>
            <button type="button" onClick={() => move2048("down")} aria-label="Slide Down">
              <ArrowDown size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
