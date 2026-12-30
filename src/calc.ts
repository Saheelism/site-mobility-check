// All calculations. No page code here, so everything can be tested.
// Every constant names its source; the full list is in the "Sources" part of the report.

export type Mode = 'walk' | 'bike' | 'pt' | 'car';
export const MODES: Mode[] = ['walk', 'bike', 'pt', 'car'];
export type Split = Record<Mode, number>;
export interface District { nr: number; name: string; split: number[]; trips: number; persons: number; respondents: number; cars: number; reach: number }
export interface Model { b: Split; carOwnership: number; carShareR2: number; looError: Split; cityReach: number; reachPercentiles: number[]; districts: District[] }
export type StopRow = [name: string, kind: 'rail' | 'tram' | 'bus', lat: number, lon: number, day: number, evening: number, lines: [string, number][]];
export type Place = [name: string, lat: number, lon: number];

/** What will be built. Areas in m². */
export interface Project { flats: number; flatsFunded: number; flatsCity: number; flatSize: number; students: number; office: number; shop: number; children: number }
export type Zone = 'auto' | 'I' | 'II';
/** Values the user can change. Defaults and ranges are explained in ASSUMPTIONS. */
export type Assumptions = Record<AKey, number>;
export type AKey = 'personsFlat' | 'homeShare' | 'visitors' | 'areaPerDesk' | 'present' | 'deskTrips' | 'customers' | 'attendance';

// low and high give the low and high end of the trip range (not always the lower and higher number)
export const ASSUMPTIONS: Record<AKey, { value: number; low: number; high: number; percent?: boolean }> = {
  personsFlat: { value: 2.4, low: 2.2, high: 2.6 }, // people per new flat of 71 m²: 2.3 to 2.6 in four Munich traffic reports (BENCHMARKS)
  homeShare: { value: 0.85, low: 0.8, high: 0.9, percent: true }, // share of residents' trips that start or end at home: traffic reports deduct 10 to 20 %
  visitors: { value: 0.1, low: 0.05, high: 0.2, percent: true }, // trips by visitors on top: 8 to 20 % in the same reports, middle value 10 %
  areaPerDesk: { value: 20, low: 25, high: 15 }, // m² office space per employee: 19.5 (Office Report 2025), 25 (DZ HYP 2025)
  present: { value: 0.7, low: 0.6, high: 0.78, percent: true }, // 22 % work from home Mon-Fri (SrV 2023), about 10 % away; own estimate
  deskTrips: { value: 2.5, low: 2.2, high: 3 }, // trips to and from the office per person present; own estimate
  customers: { value: 1, low: 0.8, high: 1.3 }, // customers per m² sales area and day: 414,000 a year on about 1,360 m² (EHI 2024)
  attendance: { value: 0.85, low: 0.8, high: 0.95, percent: true }, // children present; own estimate
};
export const defaults = () => Object.fromEntries(Object.entries(ASSUMPTIONS).map(([k, v]) => [k, v.value])) as Assumptions;

// City survey SrV 2023, all days (figure 15) and working days (figure 16); working days Tue-Thu have 3.4 trips instead of 3.1.
const CITY: Split = { walk: 33, bike: 21, pt: 22, car: 24 };
const WORKDAY: Split = { walk: 32, bike: 23, pt: 24, car: 21 };
const WORKDAY_TRIPS = 3.4 / 3.1;
// SrV 2023, figure 22 (trip purposes) and figure 19 (age groups)
const SHOPPING: Split = { walk: 42, bike: 19, pt: 16, car: 23 };
const COMMUTE: Split = { walk: 12, bike: 26, pt: 36, car: 26 };
const ESCORT: Split = { walk: 27, bike: 27, pt: 10, car: 37 };
const SMALL_CHILD: Split = { walk: 40, bike: 27, pt: 9, car: 23 };
const AGE_18_29: Split = { walk: 28.5, bike: 17.5, pt: 35.5, car: 19 }; // mean of women and men
// MiD 2023 Bavaria, table 15: trips into Munich by people who live elsewhere (walking and cycling 15 % together, split evenly here)
const FROM_OUTSIDE: Split = { walk: 7.5, bike: 7.5, pt: 39, car: 47 };
const COMMUTERS_FROM_OUTSIDE = 464210 / 973428; // Federal Employment Agency via Statistisches Amt München, 2025
export const PERSONS_PER_CAR = 1.4; // SrV 2023
const COMPANY_CARS_PER_HOUSEHOLD = 0.09; // SrV 2023
export const NORMAL_FLAT = 71; // m² of living space, average Munich flat; the reports plan with 91 to 101 m² of gross floor area
/** People in one new flat. Smaller flats hold fewer people in proportion, larger ones up to a quarter more; own estimate. */
export const peoplePerFlat = (size: number, a: Assumptions) => Math.max(1, a.personsFlat * Math.min(1.25, size / NORMAL_FLAT));

// Delivery vehicles a day (arriving and leaving counted separately), from the traffic reports for development plans 2113, 2119 and 2127
const GOODS = { person: 0.05, desk: 0.1, shopM2: 0.005, nursery: 2 };
/** Vehicles in the traffic reports divided by this tool's survey-based value for the same people. Middle value of the comparisons;
 *  homes: 5 housing areas (1.6 to 2.0), offices: 3 (1.2 to 3.7), shops: 2 (2.6), nurseries: 3 (0.9 to 1.3). */
export const CAUTIOUS = { flats: 1.7, students: 1.7, office: 2.6, shop: 2.6, nursery: 1.2 };
/** Share of the day's arrivals [morning in, morning out, evening in, evening out], report for development plan 2113 (2023). */
export const PEAK: Record<PeakKey, [number, number, number, number]> = {
  residents: [0.02, 0.15, 0.14, 0.08], visitors: [0.03, 0.03, 0.08, 0.12], office: [0.25, 0.03, 0.03, 0.17],
  shop: [0.087, 0.081, 0.127, 0.13], nursery: [0.375, 0.363, 0.225, 0.238], goods: [0.05, 0.05, 0.05, 0.05],
};
export type PeakKey = 'residents' | 'visitors' | 'office' | 'shop' | 'nursery' | 'goods';

export const norm = (s: Split): Split => { const t = MODES.reduce((a, m) => a + s[m], 0); return { walk: s.walk / t, bike: s.bike / t, pt: s.pt / t, car: s.car / t }; };
const mix = (a: Split, b: Split, w: number): Split => { const x = norm(a), y = norm(b); return { walk: x.walk * (1 - w) + y.walk * w, bike: x.bike * (1 - w) + y.bike * w, pt: x.pt * (1 - w) + y.pt * w, car: x.car * (1 - w) + y.car * w }; };

/** Incremental logit: moves observed shares from the place where they were measured to the plot. */
export function pivot(s: Split, model: Model, from: number, to: number): Split {
  const r = to / from;
  return norm({ walk: s.walk * r ** model.b.walk, bike: s.bike * r ** model.b.bike, pt: s.pt * r ** model.b.pt, car: s.car });
}

export function distM(aLat: number, aLon: number, bLat: number, bLon: number) {
  const y = (aLat - bLat) * 111195, x = (aLon - bLon) * 111195 * Math.cos((48.14 * Math.PI) / 180);
  return Math.hypot(x, y);
}
/** Walking minutes for a straight-line distance: detour factor 1.3, 4.8 km/h. */
export const walkMin = (m: number) => (m * 1.3) / 80;

export function inRings(lat: number, lon: number, rings: [number, number][][]) {
  let inside = false;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Residents within 30 minutes by public transport at a point: distance-weighted mean of the squares nearby. */
export function reachAt(lat: number, lon: number, grid: number[][]) {
  let sum = 0, w = 0, near = Infinity, nearest = 0;
  for (const [a, o, r] of grid) {
    if (Math.abs(a - lat) > 0.03) continue;
    const d = distM(lat, lon, a, o);
    if (d < near) { near = d; nearest = r; }
    if (d < 400) { const k = 1 / (d + 50) ** 2; sum += r * k; w += k; }
  }
  return near > 2500 ? null : (w ? sum / w : nearest) * 100;
}

// ---------- public transport ----------
export type Klass = 'A' | 'B' | 'C' | 'D' | '-';
/** Mean minutes between services in one direction, 06:00 to 20:00. */
export const interval = (calls: number) => 840 / (calls / 2);
/** Swiss federal method (ARE): stop category from the kind of transport and the interval. Rail here includes U-Bahn and S-Bahn. */
export function category(rail: boolean, min: number) {
  const step = min < 5 ? 0 : min < 10 ? 1 : min < 20 ? 2 : min < 40 ? 3 : min <= 60 ? 4 : 5;
  return (rail ? [1, 2, 3, 4, 5, 0] : [2, 3, 4, 5, 5, 0])[step];
}
export function klass(cat: number, dist: number): Klass {
  const col = dist < 300 ? 0 : dist <= 500 ? 1 : dist <= 750 ? 2 : dist <= 1000 ? 3 : 4;
  return (({ 1: 'AABC', 2: 'ABCD', 3: 'BCD-', 4: 'CD--', 5: 'D---' }) as Record<number, string>)[cat]?.[col] as Klass ?? '-';
}
export interface NearStop { name: string; kind: 'rail' | 'tram' | 'bus'; dist: number; interval: number; evening: number; lines: string[]; klass: Klass; lat: number; lon: number }
export function transit(lat: number, lon: number, stops: StopRow[]) {
  const near: NearStop[] = [];
  for (const [name, kind, a, o, day, eve, lines] of stops) {
    const dist = distM(lat, lon, a, o);
    if (dist > 1000) continue;
    const i = interval(day);
    near.push({ name, kind, dist, interval: i, evening: eve ? 240 / (eve / 2) : Infinity, lines: lines.filter(([, n]) => n > 7).map(([l]) => l), klass: klass(category(kind === 'rail', i), dist), lat: a, lon: o });
  }
  // tram and bus at the same stop share passengers and count together, as in the Swiss method
  for (const s of near) if (s.kind !== 'rail') {
    const other = near.find((x) => x !== s && x.kind !== 'rail' && x.name === s.name && Math.abs(x.dist - s.dist) < 200);
    if (other) { const k = klass(category(false, 1 / (1 / s.interval + 1 / other.interval)), Math.min(s.dist, other.dist)); if (k < s.klass || s.klass === '-') s.klass = k; }
  }
  near.sort((a, b) => a.dist - b.dist);
  const order = 'ABCD-';
  const best = near.reduce<Klass>((k, s) => (order.indexOf(s.klass) < order.indexOf(k) ? s.klass : k), '-');
  const us = Math.min(Infinity, ...near.filter((s) => s.kind === 'rail' && s.lines.some((l) => /^[US]\d/.test(l))).map((s) => s.dist));
  const tram = Math.min(Infinity, ...near.filter((s) => s.kind === 'tram').map((s) => s.dist));
  return { near, best, us, tram };
}

// ---------- everyday needs on foot ----------
export interface Need { kind: string; name: string; dist: number; min: number; lat: number; lon: number }
export function needs(lat: number, lon: number, places: Record<string, Place[]>): Need[] {
  return Object.entries(places).map(([kind, list]) => {
    let best: Need = { kind, name: '', dist: Infinity, min: Infinity, lat, lon };
    for (const [name, a, o] of list) { const d = distM(lat, lon, a, o); if (d < best.dist) best = { kind, name, dist: d, min: walkMin(d), lat: a, lon: o }; }
    return best;
  });
}

// ---------- trips ----------
export interface UseTrips { use: 'flats' | 'students' | 'office' | 'shop' | 'nursery'; people: number; trips: number; low: number; high: number; split: Split; vehicles: number; cautious: number; flows: { key: PeakKey; likely: number; cautious: number }[] }
export interface Site { district: District; reach: number }

export function residentSplit(model: Model, site: Site): Split {
  const d = site.district.split;
  const day = norm({ walk: (d[0] * WORKDAY.walk) / CITY.walk, bike: (d[1] * WORKDAY.bike) / CITY.bike, pt: (d[2] * WORKDAY.pt) / CITY.pt, car: (d[3] * WORKDAY.car) / CITY.car });
  return pivot(day, model, site.district.reach, limitReach(model, site.reach));
}
/** Keeps the model inside the range it was fitted on. */
export function limitReach(model: Model, r: number) {
  const all = model.districts.map((d) => d.reach);
  return Math.max(Math.min(...all), Math.min(Math.max(...all), r));
}

export function trips(p: Project, a: Assumptions, model: Model, site: Site): UseTrips[] {
  const out: UseTrips[] = [];
  const reach = limitReach(model, site.reach);
  const lim = (k: AKey, end: 'low' | 'high') => {
    // the range moves with the user's own value
    const d = ASSUMPTIONS[k];
    return a[k] * (d[end] / d.value);
  };
  /** cars: car journeys by group of people; deliveries come on top and are the same in the cautious case */
  const add = (use: UseTrips['use'], people: number, f: (v: (k: AKey) => number) => number, split: Split, cars: (n: number, s: Split) => [PeakKey, number][], goods: number) => {
    if (people <= 0) return;
    const n = f((k) => a[k]);
    const flows = [...cars(n, split).map(([key, x]) => ({ key, likely: x, cautious: x * CAUTIOUS[use] })), { key: 'goods' as PeakKey, likely: goods, cautious: goods }];
    out.push({ use, people, trips: n, low: f((k) => lim(k, 'low')), high: f((k) => lim(k, 'high')), split, flows, vehicles: flows.reduce((x, y) => x + y.likely, 0), cautious: flows.reduce((x, y) => x + y.cautious, 0) });
  };
  const byCar = (n: number, s: Split) => (n * s.car) / PERSONS_PER_CAR;
  const daily = site.district.trips * WORKDAY_TRIPS;
  const flats = p.flats + p.flatsFunded + p.flatsCity;
  const home = (people: (v: (k: AKey) => number) => number) => (v: (k: AKey) => number) => people(v) * daily * Math.min(1, v('homeShare')) * (1 + v('visitors'));
  const homeCars = (n: number, s: Split): [PeakKey, number][] => { const x = byCar(n, s), own = x / (1 + a.visitors); return [['residents', own], ['visitors', x - own]]; };
  const residents = flats * peoplePerFlat(p.flatSize, a);
  add('flats', residents, home((v) => (residents * v('personsFlat')) / a.personsFlat), residentSplit(model, site), homeCars, residents * GOODS.person);
  add('students', p.students, home(() => p.students), pivot(AGE_18_29, model, model.cityReach, reach), homeCars, p.students * GOODS.person);
  const desks = (v: (k: AKey) => number) => p.office / v('areaPerDesk'), nDesks = desks((k) => a[k]);
  add('office', nDesks, (v) => desks(v) * Math.min(1, v('present')) * v('deskTrips'), pivot(mix(COMMUTE, FROM_OUTSIDE, COMMUTERS_FROM_OUTSIDE), model, model.cityReach, reach), (n, s) => [['office', byCar(n, s)]], nDesks * GOODS.desk);
  add('shop', p.shop * a.customers, (v) => p.shop * v('customers') * 2, pivot(SHOPPING, model, model.cityReach, reach), (n, s) => [['shop', byCar(n, s)]], p.shop * GOODS.shopM2);
  if (p.children > 0) {
    // per child and day: the child arrives and leaves (2), an adult comes and goes twice (4); each adult by car is one car movement per trip
    const child = pivot(SMALL_CHILD, model, model.cityReach, reach), adult = pivot(ESCORT, model, model.cityReach, reach);
    add('nursery', p.children, (v) => p.children * Math.min(1, v('attendance')) * 6, mix(child, adult, 2 / 3), (n) => [['nursery', ((n * 4) / 6) * adult.car]], GOODS.nursery);
  }
  return out;
}

export interface Hour { in: number; out: number }
export type Peak = Record<'morning' | 'evening', Record<'likely' | 'cautious', Hour>>;
/** Vehicles in the busiest hour. Half of the day's vehicles arrive, half leave; PEAK says how many of them fall into one hour. */
export function peak(list: UseTrips[]): Peak {
  const sum = (c: 'likely' | 'cautious', i: number) => list.reduce((x, u) => x + u.flows.reduce((y, f) => y + (f[c] / 2) * PEAK[f.key][i], 0), 0);
  const hour = (i: number) => ({ likely: { in: sum('likely', i), out: sum('likely', i + 1) }, cautious: { in: sum('cautious', i), out: sum('cautious', i + 1) } });
  return { morning: hour(0), evening: hour(2) };
}

/** Housing areas in published Munich traffic reports: vehicles a day for the same uses this tool covers. */
export const BENCHMARKS: { name: string; year: number; url: string; lat: number; lon: number; district: number; flats: number; children: number; people: number; vehicles: number }[] = [
  { name: 'Fauststraße 90', year: 2021, url: 'https://lhm.muenchen.swm.de/dam/jcr:8b151713-1cea-4fb8-b546-b6f529751640/Verkerhsuntersuchung_Faustst_20220215.pdf', lat: 48.0995, lon: 11.6794, district: 15, flats: 77, children: 0, people: 177, vehicles: 315 },
  { name: 'Hirmerei, Eversbuschstraße', year: 2022, url: 'https://stadt.muenchen.de/dam/jcr:b7b12285-5cf7-4d42-96dc-a6d4ee671723/BP2164_Verkehrsuntersuchung.pdf', lat: 48.1975, lon: 11.469, district: 23, flats: 233, children: 0, people: 559, vehicles: 756 },
  { name: 'Freisinger Landstraße, Nord', year: 2023, url: 'https://stadt.muenchen.de/dam/jcr:f9a02123-06a3-42c7-9266-440bf1fb7b23/20230817_BP2113_Verkehrsuntersuchung.pdf', lat: 48.2005, lon: 11.6165, district: 12, flats: 254, children: 74, people: 660, vehicles: 1140 },
  { name: 'Freisinger Landstraße, Süd', year: 2023, url: 'https://stadt.muenchen.de/dam/jcr:f9a02123-06a3-42c7-9266-440bf1fb7b23/20230817_BP2113_Verkehrsuntersuchung.pdf', lat: 48.1975, lon: 11.6165, district: 12, flats: 342, children: 111, people: 890, vehicles: 1550 },
  { name: 'Truderinger Straße 58', year: 2022, url: 'https://lhm.muenchen.swm.de/dam/jcr:a0d494cb-e75b-448b-b525-d60f7d9bde7f/24_Verkehrsgutachten.pdf', lat: 48.1322, lon: 11.64, district: 14, flats: 820, children: 369, people: 1968, vehicles: 2334 },
];
export function benchmark(model: Model, grid: number[][]) {
  return BENCHMARKS.map((b) => {
    const p: Project = { flats: b.flats, flatsFunded: 0, flatsCity: 0, flatSize: NORMAL_FLAT, students: 0, office: 0, shop: 0, children: b.children };
    const t = total(trips(p, defaults(), model, { district: model.districts.find((d) => d.nr === b.district)!, reach: reachAt(b.lat, b.lon, grid)! }));
    return { ...b, likely: t.vehicles, cautious: t.cautious };
  });
}

export function total(list: UseTrips[]) {
  const t = { trips: 0, low: 0, high: 0, vehicles: 0, cautious: 0, byMode: { walk: 0, bike: 0, pt: 0, car: 0 } as Split };
  for (const u of list) {
    t.trips += u.trips; t.low += u.low; t.high += u.high; t.vehicles += u.vehicles; t.cautious += u.cautious;
    for (const m of MODES) t.byMode[m] += u.trips * u.split[m];
  }
  return t;
}

/** Cars the residents are likely to own. Low: as many per household as in the district. High: as many per person, with more people in a new flat. */
export function expectedCars(p: Project, a: Assumptions, model: Model, site: Site) {
  const flats = p.flats + p.flatsFunded + p.flatsCity;
  const own = site.district.cars * (limitReach(model, site.reach) / site.district.reach) ** model.carOwnership;
  const ends = [site.district.persons, peoplePerFlat(p.flatSize, a)].map((n) => flats * (n * own + COMPANY_CARS_PER_HOUSEHOLD));
  return { low: Math.min(...ends), high: Math.max(...ends) };
}

// ---------- parking rules ----------
export const round = (x: number) => Math.floor(x + 0.5 + 1e-9); // "kaufmännisch"
export interface ParkingRow { use: string; rule: string; cars: number; bikes: number; bikeRule: string }

/** Where the plot lies for uses other than housing (Stellplatzsatzung § 4 (3) and annex 1). */
export function parkingZone(zone: Zone, us: number, tram: number): 'I' | 'II' | 'near' | 'base' {
  if (zone !== 'auto') return zone;
  return us <= 600 || tram <= 400 ? 'near' : 'base';
}

export function parking(p: Project, zone: 'I' | 'II' | 'near' | 'base') {
  const col = zone === 'I' ? 1 : zone === 'base' ? 0 : 2;
  const rows: ParkingRow[] = [];
  const area = (n: number) => n * p.flatSize;
  // housing: annex 1, no. 1.1 a-c and 1.3; bicycles: FabS annex 1.1 (1 per 40 m² of all flats, at least one each) and 1.3
  const flats = (n: number, per: number, use: string) => { if (n > 0) rows.push({ use, rule: String(per), cars: round(n * per), bikes: Math.max(n, round(area(n) / 40)), bikeRule: '40' }); };
  flats(p.flats, 1, 'flats'); flats(p.flatsFunded, 0.5, 'flatsFunded'); flats(p.flatsCity, 0.8, 'flatsCity');
  if (p.students > 0) rows.push({ use: 'students', rule: '1/5', cars: round(p.students / 5), bikes: p.students, bikeRule: '1' });
  if (p.office > 0) { const per = [45, 90, 60][col]; rows.push({ use: 'office', rule: `1/${per}`, cars: round(p.office / per), bikes: Math.max(1, round(p.office / 120)), bikeRule: '120' }); }
  if (p.shop > 0) {
    // shops up to 800 m² of sales area: no. 3.1; larger food stores count as large-scale retail: no. 3.2
    const big = p.shop > LARGE_SHOP, per = (big ? [40, 80, 53] : [50, 100, 67])[col], bike = p.shop <= 400 ? 75 : 100;
    rows.push({ use: 'shop', rule: `1/${per}`, cars: Math.max(big ? 0 : 1, round(p.shop / per)), bikes: Math.max(1, round(p.shop / bike)), bikeRule: String(bike) });
  }
  if (p.children > 0) {
    const small = p.children <= 12, per = [30, 60, 40][col];
    rows.push({ use: 'children', rule: small ? '1' : `1/${per}`, cars: small ? 1 : Math.max(1, round(p.children / per)), bikes: small ? 2 : Math.max(2, 2 * Math.ceil(p.children / GROUP)), bikeRule: 'group' });
  }
  const housing = rows.filter((r) => ['flats', 'flatsFunded', 'flatsCity', 'students'].includes(r.use)).reduce((a, r) => a + r.cars, 0);
  const other = rows.reduce((a, r) => a + r.cars, 0) - housing;
  const share = zone === 'I' ? 0.5 : zone === 'base' ? 1 : 0.75;
  const nFlats = p.flats + p.flatsFunded + p.flatsCity, flatCars = rows.filter((r) => r.use.startsWith('flats')).reduce((a, r) => a + r.cars, 0);
  // mobility concept: from 10 flats; factor 0.8 as the standard case, at least 0.3 built spaces per flat; bicycles then 1 per 30 m²
  const concept = nFlats >= 10 ? { standard: Math.min(flatCars, Math.max(round(flatCars * 0.8), Math.ceil(nFlats * 0.3 - 1e-9))), least: Math.min(flatCars, Math.ceil(nFlats * 0.3 - 1e-9)), bikes: Math.max(nFlats, round(area(nFlats) / 30)) } : null;
  return { rows, housing, other, cars: housing + other, bikes: rows.reduce((a, r) => a + r.bikes, 0), share, mustBuildOther: round(other * share), flatCars, nFlats, concept };
}
export const LARGE_SHOP = 800;
export const GROUP = 25; // children per nursery group, for the bicycle rule
