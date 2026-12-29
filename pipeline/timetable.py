"""Stops with their weekday service, from the MVV timetable (GTFS).

One row per station and kind of transport (rail = U-Bahn, S-Bahn and regional trains; tram; bus):
position, lines, departures 06:00-20:00 and 20:00-24:00 on one normal working day.
"""
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

import pandas as pd

BOX = dict(lat=(48.05, 48.26), lon=(11.34, 11.74))  # Munich plus 1 km
DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]


def services(gtfs: Path, date: str) -> set:
    cal = pd.read_csv(gtfs / "calendar.txt", dtype=str)
    on = set(cal[(cal.start_date <= date) & (cal.end_date >= date) & (cal[DAYS[pd.Timestamp(date).dayofweek]] == "1")].service_id)
    ex = pd.read_csv(gtfs / "calendar_dates.txt", dtype=str)
    ex = ex[ex.date == date]
    return (on | set(ex[ex.exception_type == "1"].service_id)) - set(ex[ex.exception_type == "2"].service_id)


def kind(route_type: str, line: str) -> str:
    """The MVV feed files the S-Bahn under trams, so its line names decide."""
    t = int(route_type)
    if re.fullmatch(r"S\d+", line) or t in (1, 2) or 100 <= t < 200 or 400 <= t < 500:
        return "rail"
    return "tram" if t == 0 or 900 <= t < 1000 else "bus"


def main(gtfs: Path, out: Path, date: str):
    s = pd.read_csv(gtfs / "stops.txt", dtype=str)
    names = dict(zip(s.stop_id, s.stop_name))
    s["lat"], s["lon"] = s.stop_lat.astype(float), s.stop_lon.astype(float)
    s = s[s.lat.between(*BOX["lat"]) & s.lon.between(*BOX["lon"])]
    s["station"] = s.parent_station.map(names).fillna(s.stop_name).str.replace(r"^München[,\s-]+", "", regex=True).str.strip()
    trips = pd.read_csv(gtfs / "trips.txt", dtype=str)
    trips = trips[trips.service_id.isin(services(gtfs, date))]
    routes = pd.read_csv(gtfs / "routes.txt", dtype=str)
    routes["line"] = routes.route_short_name.fillna("?").str.strip()
    routes["kind"] = [kind(t, n) for t, n in zip(routes.route_type, routes.line)]
    trips = trips.merge(routes[["route_id", "line", "kind"]], on="route_id").set_index("trip_id")[["line", "kind"]]
    ids, keep, parts = set(trips.index), set(s.stop_id), []
    for c in pd.read_csv(gtfs / "stop_times.txt", dtype=str, usecols=["trip_id", "departure_time", "stop_id", "stop_sequence"], chunksize=1_000_000):
        parts.append(c[c.trip_id.isin(ids)])
    st = pd.concat(parts)
    st["seq"] = st.stop_sequence.astype(int)
    st = st[st.seq < st.groupby("trip_id").seq.transform("max")]  # the last stop of a trip has no departure
    st = st[st.stop_id.isin(keep)].merge(s[["stop_id", "station", "lat", "lon"]], on="stop_id").join(trips, on="trip_id")
    p = st.departure_time.str.split(":", expand=True).astype(int)
    st["min"] = p[0] * 60 + p[1]
    rows = []
    for (station, k), g in st.groupby(["station", "kind"]):
        # the same name can exist twice far apart: split into clusters of 400 m
        left = g.drop_duplicates("stop_id")[["stop_id", "lat", "lon"]]
        while len(left):
            a = left.iloc[0]
            near = ((left.lat - a.lat) * 111195) ** 2 + ((left.lon - a.lon) * 74200) ** 2 < 400 ** 2
            c = g[g.stop_id.isin(left[near].stop_id)]
            pos = left[near]
            left = left[~near]
            day, eve = c[c["min"].between(360, 1199)], c[c["min"].between(1200, 1439)]
            if len(day) < 2:
                continue
            lines = day.line.value_counts()
            rows.append([station, k, round(pos.lat.mean(), 5), round(pos.lon.mean(), 5), len(day), len(eve), [[n, int(v)] for n, v in lines.items()][:12]])
    rows.sort(key=lambda r: (r[1], r[0]))
    (out / "stops.json").write_text(json.dumps({"date": date, "stops": rows}, ensure_ascii=False, separators=(",", ":")))
    print(len(rows), "stations;", {k: sum(r[1] == k for r in rows) for k in ("rail", "tram", "bus")})
    for r in rows:
        if r[0] in ("Studentenstadt", "Marienplatz", "Laimer Platz", "Sendlinger Tor"):
            print(r)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3])
