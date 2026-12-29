import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../src/calc.ts';

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const model = read('model'), stops = read('stops').stops, access = read('access'), places = read('places').places, districts = read('districts');
const none = { flats: 0, flatsFunded: 0, flatsCity: 0, flatSize: 70, students: 0, office: 0, shop: 0, children: 0 };
const A = C.defaults();
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const district = (nr) => model.districts.find((d) => d.nr === nr);
const siteAt = (nr) => ({ district: district(nr), reach: district(nr).reach });

test('parking follows the bylaw of 1 October 2025', () => {
  const p = { ...none, flats: 100, flatsFunded: 41, flatsCity: 30, office: 900, shop: 500, children: 100 };
  const by = (zone) => Object.fromEntries(C.parking(p, zone).rows.map((r) => [r.use, r.cars]));
  assert.deepEqual(by('base'), { flats: 100, flatsFunded: 21, flatsCity: 24, office: 20, shop: 10, children: 3 });
  assert.deepEqual(by('I'), { flats: 100, flatsFunded: 21, flatsCity: 24, office: 10, shop: 5, children: 2 });
  assert.deepEqual(by('II'), { flats: 100, flatsFunded: 21, flatsCity: 24, office: 15, shop: 7, children: 3 });
  assert.deepEqual(by('near'), by('II'));
});

test('minimum numbers and large shops', () => {
  assert.equal(C.parking({ ...none, shop: 20 }, 'I').cars, 1);
  assert.equal(C.parking({ ...none, children: 12 }, 'base').cars, 1);
  assert.equal(C.parking({ ...none, children: 20 }, 'I').cars, 1);
  assert.equal(C.parking({ ...none, shop: 1200 }, 'base').cars, 30);
  assert.equal(C.parking({ ...none, students: 52 }, 'base').cars, 10);
});

test('bicycle parking follows the bylaw of 1 October 2020', () => {
  assert.equal(C.parking({ ...none, flats: 100 }, 'base').bikes, 175); // 7,000 m² / 40
  assert.equal(C.parking({ ...none, flats: 10, flatSize: 30 }, 'base').bikes, 10); // at least one per flat
  assert.equal(C.parking({ ...none, students: 80 }, 'base').bikes, 80);
  assert.equal(C.parking({ ...none, shop: 400 }, 'base').bikes, 5);
  assert.equal(C.parking({ ...none, shop: 800 }, 'base').bikes, 8);
  assert.equal(C.parking({ ...none, children: 60 }, 'base').bikes, 6);
});

test('mobility concept needs 10 flats and keeps at least 0.3 spaces per flat', () => {
  assert.equal(C.parking({ ...none, flats: 9 }, 'base').concept, null);
  assert.deepEqual(C.parking({ ...none, flats: 100 }, 'base').concept, { standard: 80, least: 30, bikes: 233 });
  const funded = C.parking({ ...none, flatsFunded: 100 }, 'base').concept;
  assert.deepEqual([funded.standard, funded.least], [40, 30]);
});

test('share of non-residential spaces that must be built', () => {
  const p = { ...none, office: 4500 };
  assert.deepEqual(['base', 'II', 'I'].map((z) => C.parking(p, z).mustBuildOther), [100, 56, 25]);
  assert.equal(C.parkingZone('auto', 600, 900), 'near');
  assert.equal(C.parkingZone('auto', 601, 400), 'near');
  assert.equal(C.parkingZone('auto', 601, 401), 'base');
});

test('stop categories and access classes follow the Swiss method', () => {
  assert.deepEqual([4, 5, 10, 20, 40, 61].map((m) => C.category(true, m)), [1, 2, 3, 4, 5, 0]);
  assert.deepEqual([4, 5, 10, 20, 40, 61].map((m) => C.category(false, m)), [2, 3, 4, 5, 5, 0]);
  assert.deepEqual([299, 300, 750, 1000, 1001].map((d) => C.klass(1, d)), ['A', 'A', 'B', 'C', '-']);
  assert.deepEqual([299, 500, 501].map((d) => C.klass(4, d)), ['C', 'D', '-']);
  assert.equal(C.klass(0, 10), '-');
});

test('real places get plausible access classes', () => {
  assert.equal(C.transit(48.1374, 11.5755, stops).best, 'A'); // Marienplatz
  const stusta = C.transit(48.1837, 11.6081, stops);
  assert.ok(stusta.us < 150);
  assert.ok(stusta.near.some((s) => s.kind === 'rail' && s.lines.includes('U6') && s.interval > 4 && s.interval < 8));
  assert.ok(C.reachAt(48.1374, 11.5755, access) > 700000);
  assert.ok(C.reachAt(48.1951, 11.4567, access) < 350000); // Allach
  assert.equal(C.reachAt(47.9, 11.5, access), null);
});

test('districts are found', () => {
  const at = (lat, lon) => districts.find((d) => C.inRings(lat, lon, d.rings))?.nr;
  assert.equal(at(48.1374, 11.5755), 1);
  assert.equal(at(48.1837, 11.6081), 12);
  assert.equal(at(48.1497, 11.4613), 21);
  assert.equal(at(48.2494, 11.6522), undefined); // Garching is another town
});

test('at the district average the model returns the surveyed shares', () => {
  for (const d of model.districts) {
    const s = C.pivot(C.norm({ walk: d.split[0], bike: d.split[1], pt: d.split[2], car: d.split[3] }), model, d.reach, d.reach);
    near(s.car * 100, (100 * d.split[3]) / d.split.reduce((a, b) => a + b), 0.01);
  }
});

test('better access means fewer car trips and fewer cars', () => {
  const d = district(12), low = { district: d, reach: d.reach * 0.6 }, high = { district: d, reach: d.reach * 1.5 };
  assert.ok(C.residentSplit(model, low).car > C.residentSplit(model, high).car + 0.05);
  const p = { ...none, flats: 100 };
  assert.ok(C.expectedCars(p, model, low) > C.expectedCars(p, model, high));
});

test('applying the model to all residents reproduces the city survey', () => {
  // weight every populated square by its residents: the car share must come out near the city value for working days (21 %)
  let n = 0, car = 0;
  for (const [lat, lon, r, pop] of access) {
    const d = districts.find((x) => C.inRings(lat, lon, x.rings));
    if (!d) continue;
    const dd = district(d.nr);
    car += pop * dd.trips * C.residentSplit(model, { district: dd, reach: r * 100 }).car; n += pop * dd.trips;
  }
  near((100 * car) / n, 21, 1.5);
});

test('trips of 100 flats, worked out by hand', () => {
  const d = district(12); // 3.1 trips, 1.8 persons
  const [u] = C.trips({ ...none, flats: 100 }, A, model, siteAt(12));
  near(u.people, 180, 1e-9);
  near(u.trips, 180 * 3.1 * (3.4 / 3.1) * 0.8 * 1.05, 0.01); // 514
  assert.ok(u.low < u.trips && u.trips < u.high);
  near(u.vehicles, (u.trips * u.split.car) / 1.4, 1e-9);
});

test('office, shop and nursery', () => {
  const list = C.trips({ ...none, office: 2000, shop: 800, children: 50 }, A, model, siteAt(8));
  const by = Object.fromEntries(list.map((u) => [u.use, u]));
  near(by.office.trips, 100 * 0.7 * 2.5, 1e-6);
  near(by.shop.trips, 1600, 1e-6);
  near(by.nursery.trips, 50 * 0.85 * 6, 1e-6);
  for (const u of list) { near(C.MODES.reduce((s, m) => s + u.split[m], 0), 1, 1e-9); assert.ok(u.low < u.trips && u.trips < u.high); }
  const t = C.total(list);
  near(C.MODES.reduce((s, m) => s + t.byMode[m], 0), t.trips, 1e-6);
});

test('an empty project gives zero everywhere', () => {
  assert.deepEqual(C.trips(none, A, model, siteAt(1)), []);
  assert.equal(C.parking(none, 'base').cars, 0);
  assert.equal(C.expectedCars(none, model, siteAt(1)), 0);
});

test('everyday needs are found on foot', () => {
  const n = C.needs(48.1374, 11.5755, places);
  assert.ok(n.find((x) => x.kind === 'pharmacy').min < 6);
  near(C.walkMin(800), 13, 1e-9);
});

test('a shared link brings back the same project, and bad links do no harm', async () => {
  const { decode, encode, empty } = await import('../src/state.ts');
  const s = empty();
  Object.assign(s, { lat: 48.1355, lon: 11.5019, name: 'Hof & Garten #2', zone: 'II', cost: 45000 });
  Object.assign(s.project, { flats: 80, shop: 900 }); s.a.homeShare = 0.7;
  assert.deepEqual(decode('#' + encode(s)), s);
  const bad = decode('#p=1,2&f=-5&fs=0&s=1e99&a.present=abc&z=X&a.areaPerDesk=0');
  assert.ok(Number.isNaN(bad.lat)); assert.equal(bad.project.flats, 0); assert.equal(bad.project.shop, 5000); assert.equal(bad.zone, 'auto');
  assert.deepEqual(bad.a, empty().a);
});
