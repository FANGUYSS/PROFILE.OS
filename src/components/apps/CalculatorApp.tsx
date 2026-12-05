"use client";

import { useState } from "react";
import { Delete } from "lucide-react";
import { soundEngine } from "@/lib/sound";

type Op = "+" | "-" | "×" | "÷" | null;

export default function CalculatorApp() {
  const [display, setDisplay] = useState("0");
  const [prev, setPrev] = useState<number | null>(null);
  const [op, setOp] = useState<Op>(null);
  const [fresh, setFresh] = useState(false);
  const [history, setHistory] = useState("");

  const compute = (a: number, b: number, operator: Op): number => {
    switch (operator) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "×":
        return a * b;
      case "÷":
        return b === 0 ? NaN : a / b;
      default:
        return b;
    }
  };

  const formatResult = (num: number): string => {
    if (!Number.isFinite(num)) return "Error";
    const rounded = Number(num.toPrecision(10));
    return String(rounded).slice(0, 12);
  };

  const pressDigit = (d: string) => {
    soundEngine.playTap();
    if (display === "Error" || fresh) {
      setDisplay(d === "." ? "0." : d);
      setFresh(false);
      return;
    }
    if (d === "." && display.includes(".")) return;
    setDisplay(display === "0" && d !== "." ? d : `${display}${d}`.slice(0, 12));
  };

  const pressOp = (nextOp: Op) => {
    soundEngine.playTap();
    const cur = Number(display);
    if (Number.isNaN(cur)) return;
    if (prev !== null && op && !fresh) {
      const res = compute(prev, cur, op);
      setPrev(res);
      setDisplay(formatResult(res));
      setHistory(`${formatResult(res)} ${nextOp}`);
    } else {
      setPrev(cur);
      setHistory(`${display} ${nextOp}`);
    }
    setOp(nextOp);
    setFresh(true);
  };

  const pressEquals = () => {
    soundEngine.playTap();
    if (prev === null || !op) return;
    const cur = Number(display);
    const res = compute(prev, cur, op);
    setHistory(`${formatResult(prev)} ${op} ${display} =`);
    setDisplay(formatResult(res));
    setPrev(null);
    setOp(null);
    setFresh(true);
  };

  const clear = () => {
    soundEngine.playTap();
    setDisplay("0");
    setPrev(null);
    setOp(null);
    setFresh(false);
    setHistory("");
  };

  const backspace = () => {
    soundEngine.playTap();
    if (fresh || display === "Error") {
      setDisplay("0");
      setFresh(false);
      return;
    }
    setDisplay(display.length > 1 ? display.slice(0, -1) : "0");
  };

  const toggleSign = () => {
    soundEngine.playTap();
    if (display === "0" || display === "Error") return;
    setDisplay(display.startsWith("-") ? display.slice(1) : `-${display}`);
  };

  const percent = () => {
    soundEngine.playTap();
    const n = Number(display);
    if (!Number.isNaN(n)) setDisplay(formatResult(n / 100));
  };

  return (
    <div className="contentView calcView">
      <div className="calcDisplay glassCard">
        <small>{history || "STANDARD"}</small>
        <strong>{display}</strong>
      </div>

      <div className="calcGrid">
        <button type="button" className="calcFn" onClick={clear}>AC</button>
        <button type="button" className="calcFn" onClick={toggleSign}>+/-</button>
        <button type="button" className="calcFn" onClick={percent}>%</button>
        <button type="button" className={`calcOp ${op === "÷" ? "active" : ""}`} onClick={() => pressOp("÷")}>÷</button>

        {["7", "8", "9"].map((n) => (
          <button type="button" key={n} onClick={() => pressDigit(n)}>{n}</button>
        ))}
        <button type="button" className={`calcOp ${op === "×" ? "active" : ""}`} onClick={() => pressOp("×")}>×</button>

        {["4", "5", "6"].map((n) => (
          <button type="button" key={n} onClick={() => pressDigit(n)}>{n}</button>
        ))}
        <button type="button" className={`calcOp ${op === "-" ? "active" : ""}`} onClick={() => pressOp("-")}>-</button>

        {["1", "2", "3"].map((n) => (
          <button type="button" key={n} onClick={() => pressDigit(n)}>{n}</button>
        ))}
        <button type="button" className={`calcOp ${op === "+" ? "active" : ""}`} onClick={() => pressOp("+")}>+</button>

        <button type="button" onClick={() => pressDigit("0")}>0</button>
        <button type="button" onClick={() => pressDigit(".")}>.</button>
        <button type="button" className="calcFn" onClick={backspace} aria-label="Backspace">
          <Delete size={16} />
        </button>
        <button type="button" className="calcOp eq" onClick={pressEquals}>=</button>
      </div>
    </div>
  );
}
