import { DEFAULTS, profile, stlBytes, validate, round } from './geometry.js';

const $ = (id) => document.getElementById(id);
const form = $('form');
const inputs = [...form.querySelectorAll('input[data-k]')];
const presetSel = $('preset');
const useHook = $('useHook');
const useTab = $('useTab');
const SVG_NS = 'http://www.w3.org/2000/svg';

// Fallback values for the hook and tab fields when a preset leaves them out.
const FIELD_DEFAULTS = { ...DEFAULTS, rimGap: 12, hookLeg: 6, tabDown: 30, tabOut: 3, tabT: null };

let presets = [];

function setFields(params) {
  // A null rimGap/tabDown means "feature off": untick it but keep a sensible
  // number in the field. A null tabT means "same as hook thickness" (blank).
  const v = { ...FIELD_DEFAULTS };
  for (const [k, x] of Object.entries(params)) if (x != null || k === 'tabT') v[k] = x;
  for (const el of inputs) {
    const x = v[el.dataset.k];
    el.value = x == null ? '' : String(x);
  }
  useHook.checked = params.rimGap != null;
  useTab.checked = params.tabDown != null;
}

// Read the form into rail_stl.py-style params (null = feature off).
function readParams() {
  const p = {};
  for (const el of inputs) {
    const k = el.dataset.k;
    const s = el.value.trim();
    p[k] = s === '' ? (el.hasAttribute('data-optional') ? null : NaN) : Number(s);
  }
  if (!useHook.checked) { p.rimGap = null; p.tabDown = null; }
  if (!useTab.checked) p.tabDown = null;
  return p;
}

function same(a, b) {
  return a === b || (a == null && b == null) || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-9);
}

function matchPreset(p) {
  return presets.find((pr) => Object.keys(DEFAULTS).every((k) => same(p[k], { ...DEFAULTS, ...pr.params }[k])));
}

function filename(p, preset) {
  const parts = ['holder'];
  if (preset) parts.push(preset.id);
  if (p.rimGap != null) parts.push(`gap${round(p.rimGap, 2)}`);
  else parts.push(`rail_tips${round(p.hookTipGap, 2)}`);
  if (p.tabDown != null) parts.push(`tab${round(p.tabDown, 2)}`);
  if (p.segLen !== 20) parts.push(`L${round(p.segLen, 1)}`);
  return parts.join('_') + '.stl';
}

function el(tag, attrs, text) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  return e;
}

function draw(p) {
  const { points, offset: [ox, oy], marks } = profile(p);
  const X = (x) => x - ox;           // model x -> shifted
  const Y = (y) => -(y - oy);        // model y -> shifted, flipped for SVG
  const fmt = (n) => round(n, 3);

  $('shape').setAttribute('points', points.map(([x, y]) => `${fmt(x)},${fmt(-y)}`).join(' '));

  let minX = 0, maxX = 0, minY = 0, maxY = 0;
  for (const [x, y] of points) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, -y); maxY = Math.max(maxY, -y);
  }

  const rim = $('rim'), dims = $('dims');
  rim.replaceChildren();
  dims.replaceChildren();
  if (p.rimGap != null) {
    // Rim cap sitting in the gap: from the bridge underside down to the tab top
    // (the rim height) or a little past the inner leg when there is no tab.
    const x0 = X(marks.xi), x1 = X(-marks.wb);
    const yTop = Y(marks.yb);
    const yBot = p.tabDown != null ? Y(marks.ytt) : Y(marks.yb - p.hookLeg - 6);
    rim.append(el('rect', { x: fmt(x0), y: fmt(yTop), width: fmt(x1 - x0), height: fmt(yBot - yTop) }));
    rim.append(el('text', { x: fmt((x0 + x1) / 2), y: fmt((yTop + yBot) / 2), 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, 'rim'));
    maxY = Math.max(maxY, yBot);

    // Gap dimension above the bridge, with extension ticks down to it.
    const yd = minY - 2.5;
    dims.append(el('line', { x1: fmt(x0), y1: fmt(yd), x2: fmt(x1), y2: fmt(yd) }));
    dims.append(el('line', { x1: fmt(x0), y1: fmt(yd - 1), x2: fmt(x0), y2: fmt(yd + 1) }));
    dims.append(el('line', { x1: fmt(x1), y1: fmt(yd - 1), x2: fmt(x1), y2: fmt(yd + 1) }));
    dims.append(el('text', { x: fmt((x0 + x1) / 2), y: fmt(yd - 1.2), 'text-anchor': 'middle' }, `gap ${round(p.rimGap, 2)}`));
    minY -= 6;

    if (p.tabDown != null) {
      const xd = minX - 2.5;
      const yt = Y(marks.ytt);
      dims.append(el('line', { x1: fmt(xd), y1: fmt(yTop), x2: fmt(xd), y2: fmt(yt) }));
      dims.append(el('line', { x1: fmt(xd - 1), y1: fmt(yt), x2: fmt(xd + 1), y2: fmt(yt) }));
      dims.append(el('line', { x1: fmt(xd - 1), y1: fmt(yTop), x2: fmt(xd + 1), y2: fmt(yTop) }));
      dims.append(el('text', { x: fmt(xd - 1.5), y: fmt((yTop + yt) / 2), 'text-anchor': 'end', 'dominant-baseline': 'middle' }, `tab ${round(p.tabDown, 2)}`));
      minX -= 11;
    }
  }

  const pad = 4;
  const vb = [minX - pad, minY - pad, maxX - minX + 2 * pad, maxY - minY + 2 * pad];
  $('svg').setAttribute('viewBox', vb.map(fmt).join(' '));

  const w = Math.max(...points.map((q) => q[0]));
  const h = Math.max(...points.map((q) => q[1]));
  return `${round(w, 2)} deep x ${round(h, 2)} tall x ${round(p.segLen, 1)} long mm; snap interference ${round((p.tagLipH - p.hookTipGap) / 2, 2)} mm per side`;
}

function writeHash(p, preset) {
  const q = new URLSearchParams();
  if (preset) q.set('preset', preset.id);
  else {
    for (const k of Object.keys(DEFAULTS)) {
      if (!same(p[k], DEFAULTS[k]) && !(p[k] == null)) q.set(k, String(p[k]));
    }
    if (p.rimGap == null) q.set('rimGap', 'none');
  }
  history.replaceState(null, '', '#' + q.toString());
}

function readHash() {
  const q = new URLSearchParams(location.hash.slice(1));
  if (q.has('preset')) {
    const pr = presets.find((x) => x.id === q.get('preset'));
    if (pr) return { params: pr.params, preset: pr };
  }
  if ([...q.keys()].length === 0) return null;
  const params = {};
  for (const k of Object.keys(DEFAULTS)) if (q.has(k)) params[k] = q.get(k) === 'none' ? null : Number(q.get(k));
  if (!q.has('rimGap')) params.rimGap = null;
  return { params, preset: null };
}

function update() {
  const p = readParams();
  const hookSet = useHook.closest('fieldset');
  hookSet.querySelectorAll('input[data-k]').forEach((e) => { e.disabled = !useHook.checked; });
  $('tabSet').disabled = !useHook.checked;
  $('tabSet').querySelectorAll('input[data-k]').forEach((e) => { e.disabled = !useTab.checked; });

  const preset = matchPreset(p);
  presetSel.value = preset ? preset.id : 'custom';
  $('note').textContent = preset ? preset.note : 'Custom values.';

  const errs = validate(p);
  const list = $('errors');
  list.replaceChildren(...errs.map((m) => Object.assign(document.createElement('li'), { textContent: m })));
  for (const e of inputs) e.removeAttribute('aria-invalid');
  for (const e of inputs) if (!e.disabled && e.value.trim() === '' && !e.hasAttribute('data-optional')) e.setAttribute('aria-invalid', 'true');

  $('download').disabled = errs.length > 0;
  if (errs.length === 0) {
    $('stats').textContent = draw(p);
    $('svg').style.opacity = '1';
  } else {
    $('svg').style.opacity = '0.3';
    $('stats').textContent = 'Fix the highlighted values to update the preview.';
  }
  writeHash(p, preset);
}

function download() {
  const p = readParams();
  if (validate(p).length) return;
  const blob = new Blob([stlBytes(p)], { type: 'model/stl' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename(p, matchPreset(p)) });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function init() {
  try {
    const res = await fetch('presets.json');
    presets = (await res.json()).presets;
  } catch (e) {
    presets = [];
    $('note').textContent = 'Could not load presets.json. Serve this folder over HTTP rather than opening the file directly.';
  }
  for (const pr of presets) presetSel.append(new Option(pr.name, pr.id));
  presetSel.append(new Option('Custom', 'custom'));

  presetSel.addEventListener('change', () => {
    const pr = presets.find((x) => x.id === presetSel.value);
    if (pr) { setFields(pr.params); update(); }
  });
  form.addEventListener('input', (e) => { if (e.target !== presetSel) update(); });
  form.addEventListener('submit', (e) => e.preventDefault());
  $('download').addEventListener('click', download);
  $('reset').addEventListener('click', () => {
    for (const e of form.querySelectorAll('details input[data-k]')) {
      const x = DEFAULTS[e.dataset.k];
      e.value = x == null ? '' : String(x);
    }
    update();
  });

  const fromHash = readHash();
  if (fromHash) setFields(fromHash.params);
  else if (presets.length) setFields(presets[0].params);
  else setFields({ rimGap: 12, hookLeg: 6 });
  update();
}

init();
