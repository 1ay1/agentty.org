#!/usr/bin/env node
// crop-clip.mjs — cut a pre-rendered clip (public/clips/<id>.json) down to the
// one row that matters, for as long as it matters: the thinking clips show
// just the animated row above the composer, like a gallery, not the whole
// terminal around it.
//
//   node scripts/crop-clip.mjs public/clips/thinking-pong.json [...]
//   import { cropThinking } from "./crop-clip.mjs"   (record-clips does this)
//
// The row is found in the recording itself: two rows under the model's turn
// header (`✦ <model>`). The clip starts when the row first draws and ends when
// the answer replaces it. Columns are trimmed to what the animation ever uses
// (the turn rail is dropped), so the player scales that row up to fill the
// clip window. Frames are full-row updates, so cropping is pure data.
import fs from "node:fs";

const cells = (segs, cols) => {
  // one entry per column: [char, style]; a seg whose text isn't one char per
  // cell (a wide glyph) stays whole on its first column
  const out = Array.from({ length: cols }, () => [" ", 0]);
  for (const [c, w, t, ci] of segs) {
    const ch = [...t];
    if (ch.length === w) ch.forEach((x, k) => { if (c + k < cols) out[c + k] = [x, ci]; });
    else { out[c] = [t, ci, w]; for (let k = 1; k < w && c + k < cols; k++) out[c + k] = ["", ci]; }
  }
  return out;
};
const textOf = (segs) => segs.map((s) => s[2]).join("");

function toSegs(row, left, right) {
  const segs = [];
  for (let x = left; x < right; x++) {
    const [ch, ci, w = 1] = row[x];
    if (ch === "") continue;                       // covered by a wide glyph
    const last = segs.at(-1);
    if (last && last[3] === ci && w === 1 && last[1] === [...last[2]].length && last[0] + last[1] === x - left) {
      last[1] += 1; last[2] += ch;
    } else segs.push([x - left, w, ch, ci]);
  }
  return segs;
}

/** Crop a screen object to its thinking row. Returns a new screen. */
export function cropThinking(s, { pad = 1, minCols = 48 } = {}) {
  if (s.rows === 1) return s;                       // already cropped
  // replay, remembering every full-row state of every row with its tick
  const rows = [];
  const history = [];                               // [tick, {y: segs}]
  let tick = 0;
  s.frames.forEach(([delay, changes], n) => {
    if (n > 0) tick += delay;
    const upd = {};
    for (const [y, segs] of changes) { rows[y] = segs; upd[y] = segs; }
    history.push([tick, upd, rows.map((r) => r && textOf(r))]);
  });

  // the row: two under the turn header, the first moment it has something on it
  let Y = -1, start = -1;
  for (const [i, [, , texts]] of history.entries()) {
    const h = texts.findIndex((t) => t && /✦ \S/.test(t));
    if (h < 0) continue;
    const t = texts[h + 2];
    if (t && t.replace(/[┃\s]/g, "")) { Y = h + 2; start = i; break; }
  }
  if (Y < 0) throw new Error("no thinking row found");

  // until the answer takes it over (its text arrives, or the row is cleared)
  let end = history.length;
  for (let i = start + 1; i < history.length; i++) {
    const t = history[i][2][Y];
    if (!t || !t.replace(/[┃\s]/g, "") || /fetch_remote|resolve\(\)|nothing is cached/.test(t)) { end = i; break; }
  }

  // the row's states in that window, as cells; the columns it ever uses
  const states = [];
  let cur = null;
  for (let i = 0; i < end; i++) {
    const u = history[i][1][Y];
    if (u) cur = u;
    if (i >= start && (i === start || u)) states.push([history[i][0], cells(cur, s.cols)]);
  }
  let left = s.cols, right = 0;
  for (const [, row] of states) row.forEach(([ch], x) => {
    if (ch && ch !== " " && ch !== "┃") { left = Math.min(left, x); right = Math.max(right, x + 1); }
  });
  left = Math.max(0, left - pad); right = Math.min(s.cols, right + pad);
  if (right <= left) throw new Error("empty thinking row");
  // a common width, so a short style (quiet) isn't scaled up to fill the window
  right = Math.min(s.cols, Math.max(right, left + minCols));

  const frames = [];
  let prev = states[0][0];
  for (const [t, row] of states) { frames.push([frames.length ? t - prev : 0, [[0, toSegs(row, left, right)]]]); prev = t; }
  // hold the last animation frame a beat so the loop doesn't jump
  frames.push([Math.round(s.fps * 0.15), [[0, toSegs(states.at(-1)[1], left, right)]]]);
  return { ...s, cols: right - left, rows: 1, lines: 1, frames, marks: {} };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const f of process.argv.slice(2)) {
    const s = JSON.parse(fs.readFileSync(f, "utf8"));
    const c = cropThinking(s);
    fs.writeFileSync(f, JSON.stringify(c));
    console.log(`${f}: ${s.cols}×${s.rows} → ${c.cols}×1, ${c.frames.length} frames, ${((c.frames.reduce((a, x) => a + x[0], 0) / c.fps)).toFixed(1)}s`);
  }
}
