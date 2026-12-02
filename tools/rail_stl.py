#!/usr/bin/env python3
"""Parametric test rail for the SOLUM Newton PRO 2.6" (EL026F6W4A) rear lips.

Writes an ASCII STL of the rail cross-section extruded by --seg-len.
The profile lies in XY (x = depth, +x toward the tag face; y = vertical) and is
extruded along +Z, so it prints standing on its profile with no overhangs.

Same parameters as the Fusion user parameters in "Newton PRO 2.6 rail test".
"""
import argparse

p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
p.add_argument('--tag-lip-h', type=float, default=33.9, help='tag rear lip outer height (datasheet)')
p.add_argument('--tag-lip-t', type=float, default=1.7, help='tag rear lip thickness, front-to-back (datasheet)')
p.add_argument('--clr', type=float, default=0.25, help='fit clearance')
p.add_argument('--web-t', type=float, default=2.0, help='rail back web thickness')
p.add_argument('--wall-t', type=float, default=1.6, help='hook standoff wall thickness')
p.add_argument('--hook-lip-t', type=float, default=1.8, help='hook lip thickness; keep < groove width (~2.9, measure) - clr')
p.add_argument('--hook-tip-gap', type=float, default=32.4, help='distance between hook tips; snap interference = (tag_lip_h - this)/2 per side')
p.add_argument('--lead-in', type=float, default=0.6, help='snap lead-in chamfer on hook tips')
p.add_argument('--seg-len', type=float, default=20.0, help='segment length')
p.add_argument('--rim-gap', type=float, default=None, help='tank rim hook: inside gap, rail back to inner leg (thickest rim + clearance); omit for no hook')
p.add_argument('--hook-t', type=float, default=2.4, help='tank rim hook: bridge and inner leg thickness')
p.add_argument('--hook-rise', type=float, default=3.0, help='tank rim hook: rail top to bridge underside')
p.add_argument('--hook-leg', type=float, default=8.0, help='tank rim hook: inner leg length below the bridge')
p.add_argument('--tab-down', type=float, default=None, help='rim hook: tab on the rail back that catches under the rim bottom edge; top face this far below the bridge underside (rim height); omit for no tab')
p.add_argument('--tab-out', type=float, default=3.0, help='rim hook: tab protrusion from the rail back toward the tank')
p.add_argument('--tab-t', type=float, default=None, help='rim hook: tab thickness (default --hook-t)')
p.add_argument('--tab-chamfer', type=float, default=1.2, help='rim hook: 45 deg lead-in on the tab bottom outer corner so it snaps past the rim edge')
p.add_argument('-o', '--out', default='rail_test.stl')
p.add_argument('--json', action='store_true', help='print the profile polygon (mm, CCW) as JSON instead of writing an STL')
a = p.parse_args()

extended = False
cavity_h = a.tag_lip_h + 2 * a.clr
pocket_d = a.tag_lip_t + a.clr
wb = a.web_t / 2
xl = wb + pocket_d
xf = xl + a.hook_lip_t
H = cavity_h / 2 + a.wall_t
G = a.hook_tip_gap / 2
C = cavity_h / 2
assert G < C, 'hook_tip_gap must be smaller than cavity height'
lead_in = min(a.lead_in, 0.8 * (C - G), 0.8 * a.hook_lip_t)
if lead_in < a.lead_in:
    print(f'lead_in clamped to {lead_in:.2f} mm')
xc = xf - lead_in

top = [(-wb, H), (xf, H), (xf, G + lead_in), (xc, G), (xl, G), (xl, C), (wb, C)]
bottom = [(x, -y) for x, y in reversed(top)]
if a.rim_gap is not None:
    # Inverted U over the tank rim: the web rises past the rail top, bridges
    # toward the tank (-x) and drops an inner leg, so the rail back sits on the
    # outside of the rim and the tag faces away from the tank.
    yb = H + a.hook_rise
    yt = yb + a.hook_t
    xi = -wb - a.rim_gap
    xo = xi - a.hook_t
    top[0] = (wb, H)
    if a.tab_down is not None:
        # Tab on the rail back, below the rim's bottom edge, so the holder can't
        # swing away from the tank. Its top face catches the rim edge.
        tab_t = a.tab_t if a.tab_t is not None else a.hook_t
        ytt = yb - a.tab_down
        ytb = ytt - tab_t
        xt = -wb - a.tab_out
        ch = min(a.tab_chamfer, 0.8 * tab_t, 0.8 * a.tab_out)
        if ytb > -H:
            bottom += [(-wb, ytb), (xt + ch, ytb), (xt, ytb + ch), (xt, ytt), (-wb, ytt)]
        else:
            # Tall rim: the tab sits at or below the rail bottom, so extend the
            # back web down past the rail to carry it.
            assert ytt > -H - 20, 'tab too far below the rail'
            bottom[-1] = (wb, -H)
            extended = True
            bottom += [(wb, ytb), (xt + ch, ytb), (xt, ytb + ch), (xt, ytt), (-wb, ytt)]
    bottom += [(-wb, yb), (xi, yb), (xi, yb - a.hook_leg), (xo, yb - a.hook_leg), (xo, yt), (wb, yt)]
poly = top + bottom
poly = [pt for i, pt in enumerate(poly) if pt != poly[i - 1]]  # drop zero-length edges
if sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1])) < 0:
    poly.reverse()  # ear clipping and facet winding expect counter-clockwise


def ear_clip(pts, closed=False):
    idx = list(range(len(pts)))
    tris = []

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    def inside(pt, a, b, c):
        # closed: a vertex on an ear's edge blocks it (needed when the extended web is
        # collinear with the pocket face); open test kept for the original profiles.
        if not closed:
            return cross(a, b, pt) > 1e-9 and cross(b, c, pt) > 1e-9 and cross(c, a, pt) > 1e-9
        if pt in (a, b, c):
            return False
        return cross(a, b, pt) >= -1e-9 and cross(b, c, pt) >= -1e-9 and cross(c, a, pt) >= -1e-9

    while len(idx) > 3:
        for k in range(len(idx)):
            i0, i1, i2 = idx[k - 1], idx[k], idx[(k + 1) % len(idx)]
            A, B, Cc = pts[i0], pts[i1], pts[i2]
            if cross(A, B, Cc) <= 1e-12:
                continue
            if any(inside(pts[j], A, B, Cc) for j in idx if j not in (i0, i1, i2)):
                continue
            tris.append((i0, i1, i2))
            idx.pop(k)
            break
        else:
            # Stuck on a straight-through (collinear) vertex: drop it, no triangle.
            for k in range(len(idx)):
                A, B, Cc = pts[idx[k - 1]], pts[idx[k]], pts[idx[(k + 1) % len(idx)]]
                if abs(cross(A, B, Cc)) <= 1e-12 and (B[0] - A[0]) * (Cc[0] - B[0]) + (B[1] - A[1]) * (Cc[1] - B[1]) > 0:
                    idx.pop(k)
                    break
            else:
                raise RuntimeError('triangulation failed')
    tris.append(tuple(idx))
    return tris


def facet(f, v0, v1, v2):
    ux, uy, uz = (v1[i] - v0[i] for i in range(3))
    wx, wy, wz = (v2[i] - v0[i] for i in range(3))
    n = (uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx)
    m = sum(c * c for c in n) ** 0.5 or 1
    f.write('facet normal %g %g %g\n outer loop\n' % tuple(c / m for c in n))
    for v in (v0, v1, v2):
        f.write('  vertex %.4f %.4f %.4f\n' % v)
    f.write(' endloop\nendfacet\n')


# shift so the part sits at x>=0, y>=0, z>=0 for slicers
x0, y0 = min(x for x, _ in poly), min(y for _, y in poly)
poly = [(x - x0, y - y0) for x, y in poly]
L = a.seg_len
if a.json:
    import json
    print(json.dumps([[round(x, 4), round(y, 4)] for x, y in poly]))
    raise SystemExit
with open(a.out, 'w') as f:
    f.write('solid rail_test\n')
    for i0, i1, i2 in ear_clip(poly, closed=extended):
        b = [poly[i] + (0.0,) for i in (i0, i1, i2)]
        t = [poly[i] + (L,) for i in (i0, i1, i2)]
        facet(f, b[0], b[2], b[1])
        facet(f, t[0], t[1], t[2])
    for k in range(len(poly)):
        (x0, y0), (x1, y1) = poly[k], poly[(k + 1) % len(poly)]
        facet(f, (x0, y0, 0), (x1, y1, 0), (x1, y1, L))
        facet(f, (x0, y0, 0), (x1, y1, L), (x0, y0, L))
    f.write('endsolid rail_test\n')

print(f'{a.out}: {max(x for x, _ in poly):.2f} deep x {max(y for _, y in poly):.2f} tall x {L:.1f} long; '
      f'hook tips {a.hook_tip_gap} apart, snap interference {(a.tag_lip_h - a.hook_tip_gap) / 2:.2f}/side')
