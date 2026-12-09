// SOL Tomorrow: The Sharpest One-Line Call
// One exact price call for tomorrow, driven by a single catalyst:
// a reclaim of today's high that traps late perp shorts.
// Node 22 standard library only; deterministic; no network.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Stage 1 — the market facts the call is built from (2026-12-09, MEXC SOLUSDT).
const facts = {
  spot: 62.5, // SOL/USD at build time, up roughly 6% in 24 hours
  intradayHigh: 63.2, // today's high — the level late shorts are defending
  intradayLow: 58.68,
  target: 66.4, // tomorrow's close: a ~5% squeeze leg above the high
} as const;

const money = (n: number): string => `$${n.toFixed(2)}`;

// Stage 2 — assemble the sentence from its beats so each required element
// (level, day, single catalyst, mechanism) is present exactly once.
function assembleCall(): string {
  const level = `SOL closes tomorrow at ${money(facts.target)}`;
  const trigger = `reclaiming today's ${money(facts.intradayHigh)} high traps late perp shorts`;
  const mechanism = "whose forced covering into thin offers squeezes it higher";
  return `${level} because ${trigger}, ${mechanism}.`;
}

// Stage 3 — enforce the gate before anything is written: 1–160 characters,
// a single line, exactly one sentence, an exact price, the word "tomorrow".
function checkGate(line: string): void {
  const chars = [...line].length;
  if (chars < 1 || chars > 160) throw new Error(`gate: ${chars} chars, need 1-160`);
  if (line.trim().length === 0) throw new Error("gate: only whitespace");
  if (/[\r\n]/.test(line)) throw new Error("gate: must be a single line");
  // Sentence terminators, ignoring the decimal points inside prices.
  const terminators = line.replace(/\d\.\d/g, "0").match(/[.!?]/g) ?? [];
  if (terminators.length !== 1 || !line.endsWith(".")) {
    throw new Error("gate: must be exactly one sentence");
  }
  if (!/\$\d+\.\d{2}/.test(line)) throw new Error("gate: no exact price level");
  if (!/\btomorrow\b/i.test(line)) throw new Error("gate: no day named");
}

// Stage 4 — write entry.txt with no trailing newline, then verify the bytes
// on disk match the line exactly (UTF-8 round-trip, no stray newline).
function writeEntry(line: string): string {
  const dir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(dir, { recursive: true });
  const path = join(dir, "entry.txt");
  writeFileSync(path, line, "utf8");
  const onDisk = readFileSync(path, "utf8");
  if (onDisk !== line) throw new Error("verify: entry.txt bytes differ from the line");
  if (onDisk.endsWith("\n")) throw new Error("verify: trailing newline present");
  return path;
}

const line = assembleCall();
checkGate(line);
const path = writeEntry(line);
console.log(line);
console.log(`wrote ${path} (${[...line].length} chars, no trailing newline)`);
