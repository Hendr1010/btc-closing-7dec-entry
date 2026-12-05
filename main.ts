// Bitcoin Closing Price on 7 December — entry program.
//
// Writes one short Bitcoin closing-price call for the Binance BTC/USDT
// daily close on 7 December 2026 to /output/entry.txt (or
// $MAKEFUN_OUTPUT_DIR/entry.txt). Deterministic: no network, no
// randomness, no clock reads — the same bytes every run.
//
// The call is $44,083: the 61.8% retracement of the 5 December flush
// from $46,172 down to $40,703 on $3.7B liquidations, with
// short-covering stalling under the 4 December close of $45,433.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const CALL =
  "Bitcoin closes 7 December at $44,083. That is the 61.8% retracement of the 5 December $46,172-to-$40,703 flush on $3.7B liquidations, with short-covering stalling under the 4 December close of $45,433.";

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.txt");
writeFileSync(outPath, CALL, "utf8");

// Read back what was written and refuse to pass silently if it would
// fail the gate: 1-240 characters, a single line, not only whitespace.
// Also require the saved text to equal the call exactly, so a partial
// write can never slip through as a valid-looking entry.
const saved = readFileSync(outPath, "utf8");
const size = [...saved].length;
if (saved !== CALL) {
  throw new Error("entry.txt does not match the call");
}
if (size < 1 || size > 240 || saved.includes("\n") || saved.trim().length === 0) {
  throw new Error(`entry.txt fails the gate: ${size} chars`);
}
if (!saved.startsWith("Bitcoin closes 7 December at $44,083")) {
  throw new Error("entry.txt does not lead with the exact call price");
}

// Independent re-derivation of the call: the 61.8% retracement of the
// 5 December range must land within $1 of $44,083, so a typo in the
// call string fails loudly here instead of shipping.
function retrace(low, high, ratio) {
  return low + ratio * (high - low);
}
const derived = retrace(40703, 46172, 0.618);
if (Math.abs(derived - 44083) > 1) {
  throw new Error(`retrace check failed: 61.8% level is $${derived.toFixed(0)}, not $44,083`);
}

// Cross-check every market level the reasoning cites: each must appear
// exactly once, the flush low must sit below the flush high, the call
// must sit between the low and the high, and the stall level (the
// 4 December close) must sit above the call — otherwise the sentence
// contradicts its own arithmetic and must not ship.
function countOccurrences(text, needle) {
  return text.split(needle).length - 1;
}
const citedLevels = ["$46,172", "$40,703", "$45,433", "$3.7B"];
for (const level of citedLevels) {
  if (countOccurrences(saved, level) !== 1) {
    throw new Error(`cited level ${level} must appear exactly once in entry.txt`);
  }
}
if (!(40703 < 44083 && 44083 < 46172)) {
  throw new Error("call price must lie inside the 5 December flush range");
}
if (!(44083 < 45433)) {
  throw new Error("call price must sit below the 4 December close it stalls under");
}
// The rounded call must equal the rounded derivation, not merely sit
// within $1 of it, so a one-dollar slip in either direction is caught.
if (Math.round(derived) !== 44083) {
  throw new Error(`rounded retrace is $${Math.round(derived)}, not $44,083`);
}
