// Cross-section math for the Newton PRO 2.6" rim holder, ported from
// tools/rail_stl.py. Keep the two in step: tools/check_web_port.mjs compares
// this module's profile and STL triangles with the Python script's output.
//
// Profile lies in XY (x = depth, +x toward the tag face; y = vertical) and is
// extruded along +Z. All units mm.

export const DEFAULTS = {
  tagLipH: 33.9,    // tag rear lip outer height (datasheet)
  tagLipT: 1.7,     // tag rear lip thickness, front to back (datasheet)
  clr: 0.25,        // fit clearance
  webT: 2.0,        // rail back web thickness
  wallT: 1.6,       // hook standoff wall thickness
  hookLipT: 1.8,    // hook lip thickness
  hookTipGap: 32.4, // distance between hook tips
  leadIn: 0.6,      // snap lead-in chamfer on hook tips
  segLen: 20.0,     // extrusion length
  rimGap: null,     // rim hook inside gap; null = rail only
  hookT: 2.4,       // rim hook bridge and inner leg thickness
  hookRise: 3.0,    // rail top to bridge underside
  hookLeg: 8.0,     // inner leg length below the bridge
  tabDown: null,    // catch tab top face below the bridge underside; null = no tab
  tabOut: 3.0,      // tab protrusion toward the tank
  tabT: null,       // tab thickness; null = hookT
  tabChamfer: 1.2,  // 45 deg lead-in on the tab bottom outer corner
};

// How far below the rail bottom the extended web may carry the tab
// (rail_stl.py: assert ytt > -H - 20).
export const TAB_BELOW_RAIL_LIMIT = 20;

const MIN_WALL = 0.8; // thinnest printable wall we accept, mm

// Returns a list of human-readable problems; empty means the inputs are safe
// to build. Checks run before any geometry so the outline can't fold over.
export function validate(params) {
  const p = { ...DEFAULTS, ...params };
  const errs = [];
  const num = (k) => Number.isFinite(p[k]);
  const need = (k, label) => { if (!num(k)) errs.push(`${label} must be a number.`); return num(k); };

  const minWall = (k, label) => {
    if (need(k, label) && p[k] < MIN_WALL) errs.push(`${label} is ${p[k]} mm; walls under ${MIN_WALL} mm won't print reliably.`);
  };
  minWall('webT', 'Web thickness');
  minWall('wallT', 'Standoff wall thickness');
  minWall('hookLipT', 'Hook lip thickness');
  if (need('tagLipH', 'Tag lip height') && p.tagLipH <= 0) errs.push('Tag lip height must be positive.');
  if (need('tagLipT', 'Tag lip thickness') && p.tagLipT <= 0) errs.push('Tag lip thickness must be positive.');
  if (need('clr', 'Clearance') && p.clr < 0) errs.push('Clearance cannot be negative.');
  if (need('leadIn', 'Lead-in') && p.leadIn < 0) errs.push('Lead-in cannot be negative.');
  if (need('segLen', 'Segment length') && (p.segLen < 1 || p.segLen > 300)) errs.push('Segment length must be between 1 and 300 mm.');
  if (need('hookTipGap', 'Hook tip gap')) {
    const cavity = p.tagLipH + 2 * p.clr;
    if (p.hookTipGap <= 0) errs.push('Hook tip gap must be positive.');
    else if (p.hookTipGap >= cavity) errs.push(`Hook tip gap (${p.hookTipGap}) must be smaller than the cavity height (${round(cavity, 2)} = tag lip height + 2 x clearance).`);
  }

  if (p.rimGap != null) {
    if (need('rimGap', 'Rim gap') && p.rimGap <= 0) errs.push('Rim gap must be positive.');
    minWall('hookT', 'Hook thickness');
    if (need('hookRise', 'Hook rise') && p.hookRise < 0) errs.push('Hook rise cannot be negative (the bridge would sit inside the rail).');
    if (need('hookLeg', 'Inner leg length') && p.hookLeg < 0) errs.push('Inner leg length cannot be negative.');

    if (p.tabDown != null) {
      const tabT = p.tabT ?? p.hookT;
      if (need('tabDown', 'Tab depth') && p.tabDown <= 0) errs.push('Tab depth must be below the bridge underside (greater than 0).');
      if (need('tabOut', 'Tab protrusion') && p.tabOut <= 0) errs.push('Tab protrusion must be positive.');
      if (!Number.isFinite(tabT)) errs.push('Tab thickness must be a number.');
      else if (tabT < MIN_WALL) errs.push(`Tab thickness is ${tabT} mm; walls under ${MIN_WALL} mm won't print reliably.`);
      if (need('tabChamfer', 'Tab chamfer') && p.tabChamfer < 0) errs.push('Tab chamfer cannot be negative.');
      if (num('tabOut') && num('rimGap') && p.tabOut >= p.rimGap) errs.push(`Tab protrusion (${p.tabOut}) must be less than the rim gap (${p.rimGap}), or it runs into the inner leg.`);
      if (errs.length === 0) {
        const H = (p.tagLipH + 2 * p.clr) / 2 + p.wallT;
        const yb = H + p.hookRise;
        const ytt = yb - p.tabDown;
        const maxDown = yb + H + TAB_BELOW_RAIL_LIMIT;
        if (!(ytt > -H - TAB_BELOW_RAIL_LIMIT)) errs.push(`Tab depth ${p.tabDown} is too far below the rail; the limit is under ${round(maxDown, 2)} mm (${TAB_BELOW_RAIL_LIMIT} mm past the rail bottom).`);
      }
    }
  } else if (p.tabDown != null) {
    errs.push('The catch tab needs the rim hook.');
  }

  if (errs.length === 0) {
    // Belt and braces: the rules above should rule this out.
    const { points } = profile(p);
    if (selfIntersects(points)) errs.push('These values make the outline cross itself.');
  }
  return errs;
}

// The cross-section, CCW, shifted so min x and min y are 0. Mirrors
// rail_stl.py line for line so floating point matches exactly.
export function profile(params) {
  const a = { ...DEFAULTS, ...params };
  let extended = false;
  const cavityH = a.tagLipH + 2 * a.clr;
  const pocketD = a.tagLipT + a.clr;
  const wb = a.webT / 2;
  const xl = wb + pocketD;
  const xf = xl + a.hookLipT;
  const H = cavityH / 2 + a.wallT;
  const G = a.hookTipGap / 2;
  const C = cavityH / 2;
  if (!(G < C)) throw new Error('hook_tip_gap must be smaller than cavity height');
  const leadIn = Math.min(a.leadIn, 0.8 * (C - G), 0.8 * a.hookLipT);
  const xc = xf - leadIn;

  const top = [[-wb, H], [xf, H], [xf, G + leadIn], [xc, G], [xl, G], [xl, C], [wb, C]];
  let bottom = top.slice().reverse().map(([x, y]) => [x, -y]);
  const marks = { H, wb };
  if (a.rimGap != null) {
    const yb = H + a.hookRise;
    const yt = yb + a.hookT;
    const xi = -wb - a.rimGap;
    const xo = xi - a.hookT;
    top[0] = [wb, H];
    Object.assign(marks, { yb, xi });
    if (a.tabDown != null) {
      const tabT = a.tabT ?? a.hookT;
      const ytt = yb - a.tabDown;
      const ytb = ytt - tabT;
      const xt = -wb - a.tabOut;
      const ch = Math.min(a.tabChamfer, 0.8 * tabT, 0.8 * a.tabOut);
      Object.assign(marks, { ytt, ytb, xt });
      if (ytb > -H) {
        bottom.push([-wb, ytb], [xt + ch, ytb], [xt, ytb + ch], [xt, ytt], [-wb, ytt]);
      } else {
        if (!(ytt > -H - TAB_BELOW_RAIL_LIMIT)) throw new Error('tab too far below the rail');
        bottom[bottom.length - 1] = [wb, -H];
        extended = true;
        bottom.push([wb, ytb], [xt + ch, ytb], [xt, ytb + ch], [xt, ytt], [-wb, ytt]);
      }
    }
    bottom.push([-wb, yb], [xi, yb], [xi, yb - a.hookLeg], [xo, yb - a.hookLeg], [xo, yt], [wb, yt]);
  }
  let poly = top.concat(bottom);
  // drop zero-length edges (Python compares with poly[i - 1], which wraps)
  poly = poly.filter((pt, i) => {
    const q = poly[(i - 1 + poly.length) % poly.length];
    return !(pt[0] === q[0] && pt[1] === q[1]);
  });
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length];
    s += x0 * y1 - x1 * y0;
  }
  if (s < 0) poly.reverse();

  let mx = Infinity, my = Infinity;
  for (const [x, y] of poly) { if (x < mx) mx = x; if (y < my) my = y; }
  const points = poly.map(([x, y]) => [x - mx, y - my]);
  return { points, extended, offset: [mx, my], marks };
}

function cross(o, a, b) {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}

// Ear clipping, ported from rail_stl.py ear_clip(). `closed` counts a vertex on
// an ear's edge as blocking it (needed when the extended web is collinear with
// the pocket face). Returns index triples.
export function earClip(pts, closed = false) {
  const idx = pts.map((_, i) => i);
  const tris = [];
  const same = (p, q) => p[0] === q[0] && p[1] === q[1];
  const inside = (pt, a, b, c) => {
    if (!closed) return cross(a, b, pt) > 1e-9 && cross(b, c, pt) > 1e-9 && cross(c, a, pt) > 1e-9;
    if (same(pt, a) || same(pt, b) || same(pt, c)) return false;
    return cross(a, b, pt) >= -1e-9 && cross(b, c, pt) >= -1e-9 && cross(c, a, pt) >= -1e-9;
  };
  while (idx.length > 3) {
    const n = idx.length;
    let clipped = false;
    for (let k = 0; k < n; k++) {
      const i0 = idx[(k - 1 + n) % n], i1 = idx[k], i2 = idx[(k + 1) % n];
      const A = pts[i0], B = pts[i1], Cc = pts[i2];
      if (cross(A, B, Cc) <= 1e-12) continue;
      if (idx.some((j) => j !== i0 && j !== i1 && j !== i2 && inside(pts[j], A, B, Cc))) continue;
      tris.push([i0, i1, i2]);
      idx.splice(k, 1);
      clipped = true;
      break;
    }
    if (clipped) continue;
    // Stuck on a straight-through (collinear) vertex: drop it, no triangle.
    let dropped = false;
    for (let k = 0; k < n; k++) {
      const A = pts[idx[(k - 1 + n) % n]], B = pts[idx[k]], Cc = pts[idx[(k + 1) % n]];
      if (Math.abs(cross(A, B, Cc)) <= 1e-12 && (B[0] - A[0]) * (Cc[0] - B[0]) + (B[1] - A[1]) * (Cc[1] - B[1]) > 0) {
        idx.splice(k, 1);
        dropped = true;
        break;
      }
    }
    if (!dropped) throw new Error('triangulation failed');
  }
  tris.push(idx.slice());
  return tris;
}

// Facets in the same order and winding as rail_stl.py: per cap triangle the
// bottom (reversed) then the top, then two per side wall edge.
export function facets(points, segLen, extended) {
  const L = segLen;
  const out = [];
  for (const [i0, i1, i2] of earClip(points, extended)) {
    const b = [i0, i1, i2].map((i) => [points[i][0], points[i][1], 0]);
    const t = [i0, i1, i2].map((i) => [points[i][0], points[i][1], L]);
    out.push([b[0], b[2], b[1]]);
    out.push([t[0], t[1], t[2]]);
  }
  for (let k = 0; k < points.length; k++) {
    const [x0, y0] = points[k], [x1, y1] = points[(k + 1) % points.length];
    out.push([[x0, y0, 0], [x1, y1, 0], [x1, y1, L]]);
    out.push([[x0, y0, 0], [x1, y1, L], [x0, y0, L]]);
  }
  return out.map((v) => ({ n: normal(v), v }));
}

function normal([v0, v1, v2]) {
  const ux = v1[0] - v0[0], uy = v1[1] - v0[1], uz = v1[2] - v0[2];
  const wx = v2[0] - v0[0], wy = v2[1] - v0[1], wz = v2[2] - v0[2];
  const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
  const m = Math.hypot(...n) || 1;
  return n.map((c) => c / m);
}

// Binary STL bytes for the extruded profile.
export function stlBytes(params) {
  const p = { ...DEFAULTS, ...params };
  const { points, extended } = profile(p);
  const tris = facets(points, p.segLen, extended);
  const buf = new ArrayBuffer(84 + 50 * tris.length);
  const dv = new DataView(buf);
  const header = 'Newton PRO 2.6 rim holder, binary STL, mm';
  for (let i = 0; i < header.length; i++) dv.setUint8(i, header.charCodeAt(i));
  dv.setUint32(80, tris.length, true);
  let o = 84;
  for (const { n, v } of tris) {
    for (const c of n) { dv.setFloat32(o, c, true); o += 4; }
    for (const vert of v) for (const c of vert) { dv.setFloat32(o, c, true); o += 4; }
    o += 2; // attribute byte count = 0
  }
  return new Uint8Array(buf);
}

// Proper crossings or touching between non-adjacent edges.
export function selfIntersects(pts) {
  const n = pts.length;
  const eps = 1e-9;
  const onSeg = (p, q, r) => Math.min(p[0], r[0]) - eps <= q[0] && q[0] <= Math.max(p[0], r[0]) + eps &&
    Math.min(p[1], r[1]) - eps <= q[1] && q[1] <= Math.max(p[1], r[1]) + eps;
  const sgn = (v) => (v > eps ? 1 : v < -eps ? -1 : 0);
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    for (let j = i + 1; j < n; j++) {
      if (j === i || (j + 1) % n === i || (i + 1) % n === j) continue; // adjacent edges share a vertex
      const c = pts[j], d = pts[(j + 1) % n];
      const d1 = sgn(cross(a, b, c)), d2 = sgn(cross(a, b, d)), d3 = sgn(cross(c, d, a)), d4 = sgn(cross(c, d, b));
      if (d1 * d2 < 0 && d3 * d4 < 0) return true;
      if (d1 === 0 && onSeg(a, c, b)) return true;
      if (d2 === 0 && onSeg(a, d, b)) return true;
      if (d3 === 0 && onSeg(c, a, d)) return true;
      if (d4 === 0 && onSeg(c, b, d)) return true;
    }
  }
  return false;
}

export function round(v, d = 4) {
  const f = 10 ** d;
  return Math.round(v * f) / f;
}
