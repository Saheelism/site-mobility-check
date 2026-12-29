"""How strongly does access by public transport shape car use? Fitted on Munich's 25 districts.

Input:  data/districts.csv (city survey SrV 2023 and car register) and the number of residents that can be reached
        within 30 minutes from every 200 m square (result of github.com/Saheelism/munich-transit-scenarios).
Output: data/model.json (coefficients, district means, quality of fit) and data/access.json (the grid).

Model: log-ratios of the mode shares against the car, linear in ln(access), weighted by survey respondents.
The tool then moves from the district's observed shares to the plot with an incremental logit:
share_m(plot) is proportional to share_m(district) x (access_plot / access_district) ^ b_m.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from shapely.geometry import Point, Polygon
from shapely.prepared import prep

MODES = ["walk", "bike", "pt", "car"]


def fit(x, y, w):
    """Weighted least squares line; returns intercept, slope, standard error of the slope, R2."""
    a, s = np.column_stack([np.ones(len(x)), x]), np.sqrt(w)
    c = np.linalg.lstsq(a * s[:, None], y * s, rcond=None)[0]
    r = y - a @ c
    xm, ym = np.average(x, weights=w), np.average(y, weights=w)
    se = np.sqrt((w * r**2).sum() / (len(x) - 2) / (w * (x - xm) ** 2).sum())
    return c[0], c[1], se, 1 - (w * r**2).sum() / (w * (y - ym) ** 2).sum()


def main(zones_csv: Path, data: Path):
    d = pd.read_csv(data / "districts.csv").set_index("nr")
    polys = [(p["nr"], prep(Polygon(r))) for p in json.loads((data / "districts.json").read_text()) for r in p["rings"]]
    z = pd.read_csv(zones_csv)
    z["reach"] = z.today_30
    city = z[z.city == 1].copy()
    city["nr"] = [next((n for n, p in polys if p.contains(Point(a, b))), 0) for a, b in zip(city.lon, city.lat)]
    city = city[city.nr > 0]
    mean = city.groupby("nr")[["reach", "pop"]].apply(lambda g: np.average(g.reach, weights=g["pop"]))
    x, w = np.log(mean.reindex(d.index).to_numpy()), d.respondents.to_numpy(float)
    share = d[MODES].div(d[MODES].sum(axis=1), axis=0)

    b, stats = {"car": 0.0}, {}
    for m in MODES[:3]:
        _, b[m], se, r2 = fit(x, np.log(share[m] / share.car).to_numpy(), w)
        stats[m] = {"slope": round(b[m], 3), "se": round(se, 3), "r2": round(r2, 2)}
    _, slope, se, r2 = fit(x, np.log(share.car / (1 - share.car)).to_numpy(), w)
    # leave one district out, predict its shares from the others
    err = []
    for k in range(len(x)):
        o = np.arange(len(x)) != k
        u = {"car": 1.0}
        for m in MODES[:3]:
            i, s, *_ = fit(x[o], np.log(share[m] / share.car).to_numpy()[o], w[o])
            u[m] = np.exp(i + s * x[k])
        err.append([100 * (u[m] / sum(u.values()) - share[m].iloc[k]) for m in MODES])
    mae = dict(zip(MODES, np.abs(err).mean(axis=0).round(1).tolist()))
    _, own, own_se, own_r2 = fit(x, np.log(d.private_cars_per_100 / 100).to_numpy(), w)
    print("log-ratio slopes", stats, "| car share R2", round(r2, 2), "| leave-one-out error, points", mae)
    print("cars per person: exponent", round(own, 3), "se", round(own_se, 3), "R2", round(own_r2, 2))

    pop, reach = city["pop"].to_numpy(float), city.reach.to_numpy(float)
    order = np.argsort(reach)
    cum = np.cumsum(pop[order]) / pop.sum()
    pct = [int(reach[order][min(np.searchsorted(cum, q / 100), len(order) - 1)]) for q in range(0, 101, 5)]
    model = {"b": {m: round(b[m], 3) for m in MODES}, "carOwnership": round(own, 3), "carShareR2": round(r2, 2), "looError": mae, "ownershipR2": round(own_r2, 2),
             "cityReach": round(float(np.exp(np.average(np.log(reach), weights=pop)))), "reachPercentiles": pct,
             "districts": [{"nr": int(n), "name": r["name"], "split": [int(r[m]) for m in MODES], "trips": r.trips_per_day, "persons": r.persons_per_household,
                            "respondents": int(r.respondents), "cars": r.private_cars_per_100 / 100, "reach": round(mean[n])} for n, r in d.iterrows()]}
    (data / "model.json").write_text(json.dumps(model, ensure_ascii=False, separators=(",", ":")))
    keep = z[(z.city == 1) | z.lat.between(48.05, 48.26) & z.lon.between(11.34, 11.74)]
    (data / "access.json").write_text(json.dumps([[round(a, 4), round(o, 4), round(r / 100), int(p)] for a, o, r, p in zip(keep.lat, keep.lon, keep.reach, keep["pop"])], separators=(",", ":")))
    print(len(keep), "squares; district reach", int(mean.min()), "to", int(mean.max()), "; plot percentiles", pct)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
