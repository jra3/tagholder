#!/usr/bin/env node
// Checks docs/geometry.js against tools/rail_stl.py.
//   node tools/check_web_port.mjs
// For every preset in docs/presets.json plus some extra edge cases:
//   1. profile points match `rail_stl.py --json` (Python rounds to 4 places)
//   2. the binary STL from JS has the same facets, in the same order and
//      winding, as the ASCII STL from Python (within float32 / %.4f precision)
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULTS, profile, stlBytes, validate } from '../docs/geometry.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const script = join(root, 'tools', 'rail_stl.py');
const presets = JSON.parse(readFileSync(join(root, 'docs', 'presets.json'), 'utf8')).presets;

const FLAG = {
  tagLipH: '--tag-lip-h', tagLipT: '--tag-lip-t', clr: '--clr', webT: '--web-t', wallT: '--wall-t',
  hookLipT: '--hook-lip-t', hookTipGap: '--hook-tip-gap', leadIn: '--lead-in', segLen: '--seg-len',
  rimGap: '--rim-gap', hookT: '--hook-t', hookRise: '--hook-rise', hookLeg: '--hook-leg',
  tabDown: '--tab-down', tabOut: '--tab-out', tabT: '--tab-t', tabChamfer: '--tab-chamfer',
};
const args = (params) => Object.entries(params).flatMap(([k, v]) => {
  if (!(k in FLAG)) throw new Error(`no flag for ${k}`);
  return v == null ? [] : [FLAG[k], String(v)];
});
const py = (a) => execFileSync('python3', [script, ...a], { encoding: 'utf8' });

const cases = [
  ...presets.map((p) => ({ name: `preset ${p.id}`, params: p.params })),
  { name: 'rail only (defaults)', params: {} },
  { name: 'rail, tip gap 33.4', params: { hookTipGap: 33.4 } },
  { name: '40B tab 39.4 (deep extension)', params: { rimGap: 13.6, hookLeg: 6, tabDown: 39.4, tabOut: 3 } },
  { name: 'tab 0.1 above rail bottom', params: { rimGap: 13.6, hookLeg: 6, tabDown: 38.1, tabOut: 3 } },
  { name: 'tab, no chamfer, thick', params: { rimGap: 10, hookLeg: 6, tabDown: 20, tabOut: 4, tabT: 3, tabChamfer: 0 } },
  { name: 'tab, odd sizes', params: { rimGap: 9.3, hookLeg: 7.1, tabDown: 27.7, tabOut: 2.2, segLen: 35, clr: 0.3, webT: 2.6 } },
  { name: 'hook rise 0, leg 0', params: { rimGap: 12, hookRise: 0, hookLeg: 0 } },
];

const tmp = mkdtempSync(join(tmpdir(), 'railcheck-'));
let failed = 0;

function parseAscii(text) {
  const facets = [];
  let cur;
  for (const line of text.split('\n')) {
    const w = line.trim().split(/\s+/);
    if (w[0] === 'facet') cur = { n: w.slice(2, 5).map(Number), v: [] };
    else if (w[0] === 'vertex') cur.v.push(w.slice(1, 4).map(Number));
    else if (w[0] === 'endfacet') facets.push(cur);
  }
  return facets;
}

function parseBinary(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = dv.getUint32(80, true);
  if (bytes.byteLength !== 84 + 50 * count) throw new Error('binary STL size mismatch');
  const f = [];
  for (let i = 0, o = 84; i < count; i++, o += 50) {
    const r = (k) => dv.getFloat32(o + 4 * k, true);
    f.push({ n: [r(0), r(1), r(2)], v: [[r(3), r(4), r(5)], [r(6), r(7), r(8)], [r(9), r(10), r(11)]] });
  }
  return f;
}

for (const { name, params } of cases) {
  const errs = validate(params);
  const problems = [];
  if (errs.length) problems.push(`validate() rejected it: ${errs.join(' ')}`);

  // 1. profile points
  const pyPts = JSON.parse(py([...args(params), '--json']).trim().split('\n').pop());
  const { points } = profile(params);
  if (pyPts.length !== points.length) problems.push(`point count ${points.length} (JS) vs ${pyPts.length} (Python)`);
  let maxPtErr = 0;
  points.forEach(([x, y], i) => {
    if (!pyPts[i]) return;
    maxPtErr = Math.max(maxPtErr, Math.abs(x - pyPts[i][0]), Math.abs(y - pyPts[i][1]));
  });
  if (maxPtErr > 5e-5 + 1e-9) problems.push(`profile point error ${maxPtErr}`);

  // 2. STL facets
  const out = join(tmp, 'py.stl');
  py([...args(params), '-o', out]);
  const pyF = parseAscii(readFileSync(out, 'utf8'));
  const jsF = parseBinary(stlBytes(params));
  if (pyF.length !== jsF.length) problems.push(`facet count ${jsF.length} (JS) vs ${pyF.length} (Python)`);
  let maxV = 0, maxN = 0;
  for (let i = 0; i < Math.min(pyF.length, jsF.length); i++) {
    for (let k = 0; k < 3; k++) {
      maxN = Math.max(maxN, Math.abs(pyF[i].n[k] - jsF[i].n[k]));
      for (let c = 0; c < 3; c++) maxV = Math.max(maxV, Math.abs(pyF[i].v[k][c] - jsF[i].v[k][c]));
    }
  }
  // Python writes vertices with %.4f and normals with %g (6 significant digits).
  if (maxV > 1e-4) problems.push(`STL vertex error ${maxV}`);
  if (maxN > 1e-5) problems.push(`STL normal error ${maxN}`);

  const ok = problems.length === 0;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${points.length} pts, ${jsF.length} facets, ` +
    `max point err ${maxPtErr.toExponential(1)}, max vertex err ${maxV.toExponential(1)}`);
  for (const p of problems) console.log(`     ${p}`);
}

// Inputs the page must refuse (and that would break or fold the outline).
const bad = [
  ['tab past the rail limit', { rimGap: 13.6, hookLeg: 6, tabDown: 61, tabOut: 3 }],
  ['tab wider than the rim gap', { rimGap: 8.2, hookLeg: 6, tabDown: 25, tabOut: 9 }],
  ['tab above the bridge', { rimGap: 8.2, tabDown: -1 }],
  ['thin web', { webT: 0.4 }],
  ['thin hook', { rimGap: 8.2, hookT: 0.5 }],
  ['tip gap >= cavity', { hookTipGap: 34.4 }],
  ['negative hook rise', { rimGap: 8.2, hookRise: -3 }],
  ['tab without hook', { tabDown: 25 }],
  ['NaN gap', { rimGap: NaN }],
];
for (const [name, params] of bad) {
  const errs = validate(params);
  const ok = errs.length > 0;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} rejects ${name}${ok ? `: ${errs[0]}` : ''}`);
}

rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
