"""District borders, street names and everyday destinations from OpenStreetMap (ODbL). One Overpass request each, only when run by hand."""
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from shapely.geometry import LineString, Point, mapping
from shapely.ops import polygonize, unary_union
from shapely.prepared import prep

URL = "https://overpass-api.de/api/interpreter"
AREA = "area(3600062428)->.m;"  # City of Munich
KINDS = {
    "supermarket": 'nwr[shop=supermarket](area.m);',
    "bakery": 'nwr[shop=bakery](area.m);',
    "pharmacy": 'nwr[amenity=pharmacy](area.m);',
    "doctor": 'nwr[amenity~"^(doctors|clinic)$"](area.m);',
    "nursery": 'nwr[amenity=kindergarten](area.m);',
    "school": 'nwr[amenity=school](area.m);',
    "playground": 'nwr[leisure=playground](area.m);',
    "park": 'nwr[leisure=park][name](area.m);',
    "carshare": 'nwr[amenity=car_sharing](area.m);',
}


def ask(q: str) -> list:
    for attempt in range(4):
        try:
            req = urllib.request.Request(URL, urllib.parse.urlencode({"data": f"[out:json][timeout:180];{q}"}).encode(),
                                         {"User-Agent": "site-mobility-check (https://github.com/Saheelism/site-mobility-check)"})
            return json.load(urllib.request.urlopen(req, timeout=240))["elements"]
        except Exception as e:  # busy server: wait and try again
            print("  retry:", e)
            time.sleep(45 * (attempt + 1))
    raise SystemExit("Overpass did not answer")


def main(out: Path):
    # districts (Stadtbezirke)
    els = ask(AREA + 'rel[boundary=administrative][admin_level=9](area.m);out geom;')
    districts = []
    for r in els:
        lines = [LineString([(p["lon"], p["lat"]) for p in m["geometry"]]) for m in r["members"] if m["type"] == "way" and m["role"] in ("outer", "")]
        poly = unary_union(list(polygonize(unary_union(lines)))).simplify(0.0001)
        t = r["tags"]
        nr = re.search(r"\d+", t.get("ref", "") or t.get("name:prefix", "") or t["name"])
        districts.append((int(nr.group()) if nr else None, t["name"], poly))
        print(districts[-1][:2], {k: v for k, v in t.items() if k in ("ref", "name:prefix", "ref:DE:gkz")})
    parts = [{"nr": n, "name": name, "rings": [[[round(x, 5), round(y, 5)] for x, y in g.exterior.coords] for g in (p.geoms if p.geom_type == "MultiPolygon" else [p])]} for n, name, p in districts]
    (out / "districts.json").write_text(json.dumps(sorted(parts, key=lambda d: d["nr"] or 99), ensure_ascii=False, separators=(",", ":")))
    inside = [(n, prep(p)) for n, _, p in districts]
    time.sleep(10)

    # streets: one entry per name and district, at the way closest to the middle of its pieces
    els = ask(AREA + 'way[highway][name][highway!~"^(motorway|motorway_link|trunk_link|platform|bus_stop)$"](area.m);out tags center;')
    groups = {}
    for e in els:
        lat, lon = e["center"]["lat"], e["center"]["lon"]
        nr = next((n for n, p in inside if p.contains(Point(lon, lat))), None)
        if nr:
            groups.setdefault((e["tags"]["name"], nr), []).append((lat, lon))
    streets = []
    for (name, nr), pts in groups.items():
        cy, cx = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
        lat, lon = min(pts, key=lambda p: (p[0] - cy) ** 2 + ((p[1] - cx) * 0.667) ** 2)
        streets.append([name, nr, round(lat, 5), round(lon, 5)])
    streets.sort()
    (out / "streets.json").write_text(json.dumps(streets, ensure_ascii=False, separators=(",", ":")))
    print(len(streets), "street entries")
    time.sleep(10)

    places = {}
    for k, q in KINDS.items():
        seen, rows = set(), []
        for e in ask(AREA + q + "out tags center;"):
            c = e.get("center", e)
            key = (round(c["lat"], 4), round(c["lon"], 4))
            if key in seen or e["tags"].get("access") == "private":
                continue
            seen.add(key)
            rows.append([e["tags"].get("name", ""), round(c["lat"], 5), round(c["lon"], 5)])
        places[k] = rows
        print(k, len(rows))
        time.sleep(8)
    (out / "places.json").write_text(json.dumps({"date": time.strftime("%Y-%m-%d"), "places": places}, ensure_ascii=False, separators=(",", ":")))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
