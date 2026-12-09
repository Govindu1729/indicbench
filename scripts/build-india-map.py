#!/usr/bin/env python3
"""
Build simplified India state polygons for the IndicBench map component.

Reads a full-resolution state GeoJSON (FARS/gadm style), merges features
per state, simplifies rings with Douglas-Peucker, projects lon/lat to an
800x940 SVG viewBox (equirectangular with cos-latitude scaling), and writes
a compact JSON to src/data/india-states.json.

Usage:
  python3 scripts/build-india-map.py /path/to/india_state.geojson

Source: geoBoundaries India ADM1 (CC BY 2.5 India), current state
boundaries including Telangana:
  https://www.geoboundaries.org/api/current/gbOpen/IND/ADM1/
"""

import json
import math
import sys

VIEW_W = 800.0
VIEW_H = 940.0
PAD = 12.0
SIMPLIFY_TOL_DEG = 0.045   # ~5 km at India's latitude
MIN_RING_POINTS = 6
DECIMALS = 1

# States to drop (tiny island groups that render as specks)
SKIP = {"Andaman & Nicobar", "Lakshadweep"}


def perp_distance(p, a, b):
    """Perpendicular distance from point p to segment a-b (degree space)."""
    px, py = p
    ax, ay = a
    bx, by = b
    dx, dy = bx - ax, by - ay
    if dx == 0 and dy == 0:
        return math.hypot(px - ax, py - ay)
    t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)
    t = max(0.0, min(1.0, t))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))


def rdp(points, tol):
    """Douglas-Peucker simplification."""
    if len(points) < 3:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        i0, i1 = stack.pop()
        dmax, idx = 0.0, -1
        for i in range(i0 + 1, i1):
            d = perp_distance(points[i], points[i0], points[i1])
            if d > dmax:
                dmax, idx = d, i
        if dmax > tol and idx > 0:
            keep[idx] = True
            stack.append((i0, idx))
            stack.append((idx, i1))
    return [p for p, k in zip(points, keep) if k]


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else "/tmp/india-state.json"
    with open(src) as f:
        geo = json.load(f)

    # Merge rings per state name
    states = {}
    for feat in geo["features"]:
        props = feat["properties"]
        name = props.get("shapeName") or props.get("NAME_1") or props.get("st_name")
        if not name or name in SKIP:
            continue
        geom = feat["geometry"]
        polys = []
        if geom["type"] == "Polygon":
            polys = [geom["coordinates"]]
        elif geom["type"] == "MultiPolygon":
            polys = geom["coordinates"]
        rings = []
        for poly in polys:
            for ring in poly:  # outer ring is index 0
                if len(ring) < 4:
                    continue
                rings.append(ring)
        entry = states.setdefault(name, {"rings": []})
        entry["rings"].extend(rings)

    # Compute combined bounds for projection
    xs, ys = [], []
    for st in states.values():
        for ring in st["rings"]:
            for x, y in ring:
                xs.append(x)
                ys.append(y)
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)

    # Equirectangular with cos-latitude correction at mid latitude
    midlat = math.radians((miny + maxy) / 2)
    kx = math.cos(midlat)

    span_x = (maxx - minx) * kx
    span_y = maxy - miny
    scale = min((VIEW_W - 2 * PAD) / span_x, (VIEW_H - 2 * PAD) / span_y)

    def project(x, y):
        px = PAD + (x - minx) * kx * scale
        py = VIEW_H - PAD - (y - miny) * scale
        return round(px, DECIMALS), round(py, DECIMALS)

    out = []
    for name, st in states.items():
        paths = []
        for ring in st["rings"]:
            simp = rdp([(x, y) for x, y in ring], SIMPLIFY_TOL_DEG)
            if len(simp) < MIN_RING_POINTS:
                continue
            pts = [project(x, y) for x, y in simp]
            if len(pts) < 4:
                continue
            d = "M" + "L".join(f"{x} {y}" for x, y in pts) + "Z"
            paths.append(d)
        if paths:
            out.append({"name": name, "paths": paths})

    out.sort(key=lambda s: s["name"])
    payload = {
        "viewBox": f"0 0 {VIEW_W:.0f} {VIEW_H:.0f}",
        "source": "geohacker/india (FARS/gadm state boundaries), simplified",
        "states": out,
    }
    dest = "src/data/india-states.json"
    with open(dest, "w") as f:
        json.dump(payload, f, separators=(",", ":"))

    total_paths = sum(len(s["paths"]) for s in out)
    import os
    print(f"wrote {dest}: {len(out)} states, {total_paths} paths, {os.path.getsize(dest)//1024} KB")


if __name__ == "__main__":
    main()
