import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-600.css';
import './style.css';
import * as C from './calc.ts';
import type { AKey, Mode, Need, NearStop, Place, Project, StopRow, Zone } from './calc.ts';
import { T, type Lang } from './i18n.ts';
import { decode, empty, encode, KEYS, MAX, type State } from './state.ts';
import { RINGS, ringM, SiteMap } from './map.ts';
import accessUrl from '../data/access.json?url';
import districtsUrl from '../data/districts.json?url';
import modelUrl from '../data/model.json?url';
import placesUrl from '../data/places.json?url';
import stopsUrl from '../data/stops.json?url';
import streetsUrl from '../data/streets.json?url';

interface Data { model: C.Model; access: number[][]; districts: { nr: number; name: string; rings: [number, number][][] }[]; stops: { date: string; stops: StopRow[] }; places: { places: Record<string, Place[]> }; streets: [string, number, number, number][] }
const $ = <E extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<E>(sel)!;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

let lang: Lang = (store.get('lang') as Lang) || (navigator.language.startsWith('de') ? 'de' : 'en');
if (lang !== 'de' && lang !== 'en') lang = 'en';
let t = T[lang];
let D: Data;
let S: State = decode(location.hash);
let map: SiteMap;

const nf = (n: number, digits = 0) => new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-GB', { maximumFractionDigits: digits }).format(n);
/** Rounds estimates so they do not look more exact than they are. */
const rough = (n: number) => { const s = n < 20 ? 1 : n < 100 ? 5 : n < 1000 ? 10 : n < 5000 ? 50 : 100; return nf(Math.round(n / s) * s); };
const hasSite = () => Number.isFinite(S.lat);
const COLORS: Record<Mode, string> = { walk: '#008a5c', bike: '#e08a00', pt: '#257de0', car: '#b03a6f' };
const MODES = C.MODES;

// ---------- page skeleton: everything the user types into lives here and is not redrawn while typing ----------
const USES: (keyof Project)[] = ['flats', 'flatsFunded', 'flatsCity', 'flatSize', 'students', 'office', 'shop', 'children'];
const STEP: Record<keyof Project, number> = { flats: 5, flatsFunded: 5, flatsCity: 5, flatSize: 5, students: 10, office: 250, shop: 100, children: 25 };

function skeleton() {
  document.documentElement.lang = lang;
  document.title = `${t.title} ${t.city}`;
  $('#search').innerHTML = `<label class="sr" for="q">${t.search}</label><input id="q" type="search" autocomplete="off" spellcheck="false" placeholder="${t.search}" role="combobox" aria-expanded="false" aria-controls="hits" aria-autocomplete="list"><ul id="hits" role="listbox" hidden></ul>`;
  const field = (k: keyof Project) => `
    <div class="use${k === 'flatSize' ? ' sub' : ''}">
      <label for="u-${k}">${k === 'flatSize' ? t.flatSize : t.uses[k]}${t.hints[k] ? `<small>${t.hints[k]}</small>` : ''}</label>
      <div class="num"><button type="button" data-k="${k}" data-d="-1" aria-label="${t.uses[k] ?? t.flatSize}: ${t.less}">−</button><input id="u-${k}" data-k="${k}" inputmode="numeric" pattern="[0-9]*" maxlength="6" value="${S.project[k] || ''}" placeholder="0" aria-describedby="n-${k}"><button type="button" data-k="${k}" data-d="1" aria-label="${t.uses[k] ?? t.flatSize}: ${t.more}">+</button></div>
      <span class="unit" id="n-${k}">${t.units[k]}</span>
    </div>`;
  const assume = (Object.keys(C.ASSUMPTIONS) as AKey[]).map((k) => {
    const [label, unit, note] = t.assume[k];
    return `<div class="assume"><label for="a-${k}">${label}<small>${note}</small></label><span><input id="a-${k}" data-a="${k}" inputmode="decimal" maxlength="5" value="${aShow(k)}">${unit ? `<span>${unit}</span>` : ''}</span></div>`;
  }).join('');
  $('#panel').innerHTML = `
    <header class="top"><h1>${t.title} <span>${t.city}</span></h1><button type="button" id="lang" lang="${lang === 'de' ? 'en' : 'de'}">${t.otherLang}</button></header>
    <section id="intro"><p class="lead">${t.lead}</p><p>${t.start}</p><button type="button" class="primary" id="example">${t.example}</button></section>
    <p id="notice" role="status" hidden></p>
    <div id="work" hidden>
      <form id="uses" autocomplete="off"><h2>${t.what}</h2>${USES.map(field).join('')}</form>
      <article id="sheet">
        <div id="titleblock">
          <div class="tb-name"><label for="pname">${t.project}</label><input id="pname" maxlength="80" value="${esc(S.name)}" placeholder="${t.untitled}"></div>
          <div id="tb-facts"></div>
        </div>
        <div class="tools"><button type="button" id="share">${t.share}</button><button type="button" id="print">${t.print}</button><button type="button" id="csv">${t.csv}</button><button type="button" id="gis">${t.gis}</button></div>
        <section id="r-trips" aria-live="off"></section>
        <section id="r-peak"></section>
        <details id="bench"><summary>${t.benchH}</summary>${D ? benchTable() : ''}</details>
        <section id="r-pt"></section>
        <section id="r-foot"></section>
        <section id="r-park"></section>
        <section id="r-zone" class="zone"><label for="zone">${t.zoneLabel}</label><select id="zone">${(['auto', 'I', 'II'] as Zone[]).map((z) => `<option value="${z}"${z === S.zone ? ' selected' : ''}>${t.zones[z]}</option>`).join('')}</select><p id="zonetext"></p></section>
        <section id="r-flats"></section>
        <div id="costrow" class="assume"><label for="cost">${t.cost}</label><span><input id="cost" inputmode="numeric" maxlength="7" value="${S.cost || ''}" placeholder="0"><span>€</span></span><p id="costout"></p></div>
        <details id="assume"><summary>${t.assumeH}</summary><p>${t.assumeLead}</p>${assume}<button type="button" id="reset">${t.reset}</button></details>
        <details id="method"><summary>${t.methodH}</summary><div class="prose">${D ? t.method({ car: D.model.looError.car, r2: Math.round(D.model.carShareR2 * 100) }) : ''}</div></details>
      </article>
    </div>
    <a id="bar" href="#sheet" hidden></a>`;
  wire();
}
const aShow = (k: AKey) => { const v = S.a[k] * (C.ASSUMPTIONS[k].percent ? 100 : 1); return String(+v.toFixed(2)).replace('.', lang === 'de' ? ',' : '.'); };
const parse = (s: string) => Number(s.replace(',', '.'));

function wire() {
  $('#lang').onclick = () => { lang = lang === 'de' ? 'en' : 'de'; t = T[lang]; store.set('lang', lang); skeleton(); update(); if (hasSite()) map.place(S.lat, S.lon, t.min, false); };
  $('#example').onclick = () => {
    S = { ...empty(), lat: 48.13335, lon: 11.5046, zone: 'auto' };
    Object.assign(S.project, { flats: 60, flatsFunded: 40, flatSize: 70, shop: 700, children: 50 });
    skeleton(); update(); map.place(S.lat, S.lon, t.min, true);
  };
  $('#uses').onsubmit = (e) => e.preventDefault();
  $('#uses').oninput = (e) => {
    const i = e.target as HTMLInputElement, k = i.dataset.k as keyof Project;
    const digits = i.value.replace(/\D/g, '');
    const n = Math.min(MAX[k], Number(digits));
    if (i.value !== digits || Number(digits) > MAX[k]) i.value = digits ? String(n) : '';
    S.project[k] = k === 'flatSize' && n < 15 ? 71 : n;
    update();
  };
  $('#uses').onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-d]');
    if (!b) return;
    const k = b.dataset.k as keyof Project, d = Number(b.dataset.d) * STEP[k];
    const min = k === 'flatSize' ? 15 : 0;
    S.project[k] = Math.max(min, Math.min(MAX[k], d > 0 ? Math.floor(S.project[k] / STEP[k]) * STEP[k] + d : Math.ceil(S.project[k] / STEP[k]) * STEP[k] + d));
    $<HTMLInputElement>(`#u-${k}`).value = S.project[k] ? String(S.project[k]) : '';
    update();
  };
  $<HTMLInputElement>('#pname').oninput = (e) => { S.name = (e.target as HTMLInputElement).value; save(); };
  $<HTMLSelectElement>('#zone').onchange = (e) => { S.zone = (e.target as HTMLSelectElement).value as Zone; update(); };
  $<HTMLInputElement>('#cost').oninput = (e) => { const i = e.target as HTMLInputElement; i.value = i.value.replace(/\D/g, ''); S.cost = Math.min(500000, Number(i.value)); update(); };
  $('#assume').oninput = (e) => {
    const i = e.target as HTMLInputElement, k = i.dataset.a as AKey, p = C.ASSUMPTIONS[k].percent;
    const v = parse(i.value), ok = i.value.trim() !== '' && Number.isFinite(v) && v >= 0 && v <= 100 && (p || v > 0);
    i.toggleAttribute('aria-invalid', !ok);
    if (ok) { S.a[k] = p ? v / 100 : v; update(); }
  };
  $('#reset').onclick = () => { S.a = C.defaults(); for (const k of Object.keys(S.a) as AKey[]) { const i = $<HTMLInputElement>(`#a-${k}`); i.value = aShow(k); i.removeAttribute('aria-invalid'); } update(); };
  $('#print').onclick = () => print();
  $('#csv').onclick = () => download('csv');
  $('#gis').onclick = () => download('geojson');
  $('#share').onclick = async (e) => {
    const b = e.target as HTMLElement;
    try { await navigator.clipboard.writeText(location.href); b.textContent = t.copied; } catch { b.textContent = t.copyFail; }
    setTimeout(() => { b.textContent = t.share; }, 2500);
  };
  $('#bar').onclick = (e) => { e.preventDefault(); $('#sheet').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  wireSearch();
}

// ---------- search in the street and stop list; nothing is sent anywhere ----------
const fold = (s: string) => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/\p{M}/gu, '').replace(/str(\.|asse\b)/g, 'str').replace(/[^a-z0-9]+/g, ' ').trim();
let index: { name: string; key: string; note: string; lat: number; lon: number }[] = [];
function buildIndex() {
  const seen = new Set<string>();
  index = D.streets.map(([name, nr, lat, lon]) => ({ name, key: fold(name), note: D.model.districts[nr - 1]?.name ?? '', lat, lon }));
  for (const [name, , lat, lon] of D.stops.stops) if (!seen.has(name)) { seen.add(name); index.push({ name, key: fold(name), note: '', lat, lon }); }
}
function wireSearch() {
  const q = $<HTMLInputElement>('#q'), ul = $('#hits');
  let hits: typeof index = [], sel = -1;
  const close = () => { ul.hidden = true; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); sel = -1; };
  const mark = () => { [...ul.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === sel))); if (sel >= 0) { q.setAttribute('aria-activedescendant', `h${sel}`); ul.children[sel].scrollIntoView({ block: 'nearest' }); } };
  const choose = (i: number) => { const h = hits[i]; if (!h) return; q.value = h.name; close(); q.blur(); pick(h.lat, h.lon, true); };
  q.oninput = () => {
    const k = fold(q.value.replace(/\s+\d+\s*[a-z]?$/i, ''));
    if (k.length < 2) return close();
    const starts = index.filter((x) => x.key.startsWith(k)), rest = index.filter((x) => !x.key.startsWith(k) && x.key.includes(k));
    hits = [...starts.sort((a, b) => a.key.length - b.key.length), ...rest].slice(0, 7);
    sel = hits.length ? 0 : -1;
    ul.innerHTML = hits.length ? hits.map((h, i) => `<li role="option" id="h${i}" data-i="${i}">${esc(h.name)} <small>${esc(h.note || t.stopWord)}</small></li>`).join('') : `<li class="none">${t.noHit}</li>`;
    ul.hidden = false; q.setAttribute('aria-expanded', 'true'); mark();
  };
  q.onkeydown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) { sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; mark(); } }
    else if (e.key === 'Enter') { e.preventDefault(); if (!ul.hidden) choose(Math.max(0, sel)); }
    else if (e.key === 'Escape') close();
  };
  ul.onpointerdown = (e) => { e.preventDefault(); };
  ul.onclick = (e) => { const li = (e.target as HTMLElement).closest<HTMLElement>('li[data-i]'); if (li) choose(Number(li.dataset.i)); };
  q.onblur = () => setTimeout(close, 120);
}

function pick(lat: number, lon: number, fly: boolean) {
  const first = !hasSite();
  S.lat = lat; S.lon = lon;
  if (first && KEYS.every((k) => k === 'flatSize' || !S.project[k])) { S.project.flats = 50; $<HTMLInputElement>('#u-flats').value = '50'; }
  update();
  map.place(lat, lon, t.min, fly || first);
}

// ---------- results ----------
let saving = 0;
function save() { clearTimeout(saving); saving = window.setTimeout(() => history.replaceState(null, '', `#${encode(S)}`), 200); }

const shareBar = (label: string, note: string, s: C.Split, small = false) => {
  // whole percentages that always add up to 100
  const pct = MODES.map((m) => s[m] * 100), out = pct.map(Math.floor);
  pct.map((p, i) => [p - out[i], i]).sort((a, b) => b[0] - a[0]).slice(0, 100 - out.reduce((a, b) => a + b, 0)).forEach(([, i]) => out[i]++);
  return `<div class="modes${small ? ' small' : ''}" role="img" aria-label="${label}: ${MODES.map((m, i) => `${t.modes[m]} ${out[i]} %`).join(', ')}"><div class="mlabel">${label}${note ? ` <small>${note}</small>` : ''}</div><div class="mbar">${MODES.map((m, i) => `<span class="m-${m}" style="flex-grow:${out[i]}" title="${t.modes[m]} ${out[i]} %">${out[i] >= 5 ? `${out[i]} %` : ''}</span>`).join('')}</div></div>`;
};

function update() {
  const work = $('#work'), notice = $('#notice');
  notice.hidden = true;
  $('#intro').hidden = hasSite();
  $('#bar').hidden = true;
  document.body.classList.toggle('placed', hasSite());
  if (!hasSite()) { work.hidden = true; if (!map.map) { notice.hidden = false; notice.textContent = t.noMap; } return; }
  save();
  const d = D.districts.find((x) => C.inRings(S.lat, S.lon, x.rings));
  const reach = d ? C.reachAt(S.lat, S.lon, D.access) : null;
  if (!d || reach === null) { work.hidden = true; notice.hidden = false; notice.textContent = t.outside; return; }
  work.hidden = false;
  const model = D.model, site: C.Site = { district: model.districts.find((x) => x.nr === d.nr)!, reach };
  const pt = C.transit(S.lat, S.lon, D.stops.stops), foot = C.needs(S.lat, S.lon, D.places.places);
  const list = C.trips(S.project, S.a, model, site), sum = C.total(list);
  const zone = C.parkingZone(S.zone, pt.us, pt.tram), park = C.parking(S.project, zone);
  const any = list.length > 0;

  const near = pt.near[0]?.name;
  $('#tb-facts').innerHTML = [[t.district, `${d.nr} ${esc(d.name)}`], [t.plot, `${nf(S.lat, 4)} N, ${nf(S.lon, 4)} E${near ? `, ${t.near} ${esc(near)}` : ''}`], [t.date, date(new Date())], [t.timetable, date(new Date(D.stops.date.replace(/^(\d{4})(\d\d)(\d\d)$/, '$1-$2-$3')))]].map(([k, v]) => `<div><span>${k}</span>${v}</div>`).join('');

  $('#r-trips').innerHTML = `<h2>${t.tripsH}</h2>` + (!any ? `<p class="hint">${t.empty}</p>` : `
    <p class="lead">${t.tripsLead(rough(sum.trips), rough(sum.low), rough(sum.high))} ${t.carLead(rough(sum.vehicles), rough(sum.cautious))}</p>
    <ul class="legend">${MODES.map((m) => `<li><i class="m-${m}"></i>${t.modes[m]}</li>`).join('')}</ul>
    ${shareBar(t.thisSite, '', C.norm(sum.byMode))}${shareBar(t.cityAvg, t.cityNote, C.norm({ walk: 32, bike: 23, pt: 24, car: 21 }), true)}
    <table><thead><tr><th>${t.colUse}</th><th>${t.colTrips}</th><th>${t.colCars}</th><th>${t.colCautious}</th></tr></thead><tbody>${list.map((u) => `<tr><th>${t.useNames[u.use]}<small>${rough(u.people)} ${t.people[u.use]}</small></th><td>${rough(u.trips)}</td><td>${rough(u.vehicles)}</td><td>${rough(u.cautious)}</td></tr>`).join('')}</tbody>${list.length > 1 ? `<tfoot><tr><th>${t.sum}</th><td>${rough(sum.trips)}</td><td>${rough(sum.vehicles)}</td><td>${rough(sum.cautious)}</td></tr></tfoot>` : ''}</table>
    ${park.nFlats ? `<p class="note">${t.peopleNote(nf(C.peoplePerFlat(S.project.flatSize, S.a), 1), nf(site.district.persons, 1))}</p>` : ''}`);

  $('#r-peak').hidden = $('#bench').hidden = !any;
  $('#r-peak').innerHTML = any ? peakHtml(C.peak(list)) : '';
  current = { d, list, peak: C.peak(list), pt, foot, park, reach };

  // public transport
  const pc = model.reachPercentiles;
  let p = 0; while (p < 20 && pc[p + 1] <= reach) p++;
  const percentile = Math.min(99, Math.round(5 * (p + (p < 20 ? (reach - pc[p]) / (pc[p + 1] - pc[p]) : 0))));
  // show the two nearest stops of each kind, trains first; the rest can be opened
  const stops = (['rail', 'tram', 'bus'] as const).flatMap((k) => pt.near.filter((s) => s.kind === k).slice(0, 2)), others = pt.near.filter((s) => !stops.includes(s));
  const row = (s: NearStop) => `<li><span class="sq ${s.kind}">${t.kinds[s.kind]}</span><div><b>${esc(s.name)}</b><span class="lines">${s.lines.slice(0, 7).map((l) => `<span>${esc(l)}</span>`).join('')}${s.lines.length > 7 ? `<span>+${s.lines.length - 7}</span>` : ''}</span></div><div class="right">${t.walk(Math.max(1, Math.round(C.walkMin(s.dist))))}<small>${s.interval > 60 ? t.rare : t.every(nf(s.interval, s.interval < 5 ? 1 : 0))}</small></div></li>`;
  $('#r-pt').innerHTML = `<h2>${t.ptH}</h2>
    <div class="klass"><span class="grade" aria-label="${t.klassLabel} ${pt.best}">${pt.best === '-' ? '–' : pt.best}</span><div><b>${t.klassText[pt.best]}</b><ol class="scale" aria-hidden="true">${[...'ABCD'].map((k) => `<li${k === pt.best ? ' class="on"' : ''}>${k}</li>`).join('')}</ol></div></div>
    <p>${t.reach(roughReach(reach), percentile)}</p>
    ${stops.length ? `<ul class="stops">${stops.map(row).join('')}</ul>${others.length ? `<details class="plain"><summary>${t.moreStops(others.length)}</summary><ul class="stops">${others.map(row).join('')}</ul></details>` : ''}<p class="note">${t.stopNote}</p>` : `<p>${t.noStops}</p>`}`;

  // on foot
  const sorted = [...foot].sort((a, b) => a.dist - b.dist), within = foot.filter((x) => x.min <= 10).length;
  $('#r-foot').innerHTML = `<h2>${t.footH}</h2><p>${t.footLead(within, foot.length)}</p>
    <figure class="plan">${plan(sorted, pt.near)}<figcaption>${t.planNote}</figcaption></figure>
    <ol class="needs">${sorted.map((n) => { const m = Math.max(1, Math.round(n.min)); return `<li><span class="nname">${t.needs[n.kind]}${n.name && !fold(n.name).startsWith(fold(t.needs[n.kind])) ? `<small>${esc(n.name)}</small>` : ''}</span><span class="track" aria-hidden="true"><i style="width:${Math.min(100, (n.min / 20) * 100)}%"${n.min > 10 ? ' class="far"' : ''}></i></span><span class="nmin">${n.min > 20 ? t.over : m} ${t.min}</span></li>`; }).join('')}</ol>`;

  // parking
  const parkAny = park.rows.length > 0, hasOther = park.other > 0;
  $('#r-park').hidden = $('#r-flats').hidden = !parkAny;
  $('#r-zone').hidden = !hasOther;
  $('#r-park').innerHTML = `<h2>${t.parkH}</h2><div class="pair"><p><b>${nf(park.cars)}</b> ${t.carsReq}</p><p><b>${nf(park.bikes)}</b> ${t.bikesReq}</p></div>
    <table><caption>${t.perUse}</caption><thead><tr><th>${t.colUse}</th><th>${t.rule}</th><th>${t.cars}</th><th>${t.bikes}</th></tr></thead><tbody>${park.rows.map((r) => `<tr><th>${t.uses[r.use]}</th><td>${t.ruleText(r.use, r.rule)}</td><td>${nf(r.cars)}</td><td>${nf(r.bikes)}</td></tr>`).join('')}</tbody></table>
    ${hasOther && park.mustBuildOther < park.other ? `<p class="note">${t.mustOther(nf(park.mustBuildOther), nf(park.other))}</p>` : ''}`;
  $('#zonetext').innerHTML = `${t.zoneFound[zone]} ${t.zoneMaps}`;
  const con = park.concept, saves = con ? park.flatCars - con.standard : 0;
  $('#costrow').hidden = !(con && saves > 0);
  if (!park.nFlats) $('#r-flats').innerHTML = '';
  else {
    const exp = C.expectedCars(S.project, S.a, model, site), more = park.flatCars - exp.high, less = exp.low - park.flatCars;
    const rows: [string, number, string][] = [['req', park.flatCars, ''], ['exp', Math.round(exp.low), 'car']];
    if (con) rows.push(['std', con.standard, ''], ['least', con.least, '']);
    const max = Math.max(...rows.map((r) => r[1]), exp.high, 1), range = rough(exp.low) === rough(exp.high) ? rough(exp.low) : `${rough(exp.low)}\u2013${rough(exp.high)}`;
    const good = 'ABC'.includes(pt.best) && foot.find((x) => x.kind === 'supermarket')!.min <= 10;
    $('#r-flats').innerHTML = `<h3>${t.flatsH}</h3><p>${more >= 3 ? t.more_(rough(more)) : less >= 3 ? t.fewer(rough(less)) : t.even}</p>
      <dl class="bars">${rows.map(([k, n, c]) => `<div><dt>${t.bars[k]}</dt><dd><i class="${c}" style="width:${(n / max) * 100}%"></i>${k === 'exp' ? `<i class="to" style="width:${((exp.high - n) / max) * 100}%"></i>` : ''}<b>${k === 'exp' ? range : nf(n)}</b></dd></div>`).join('')}</dl>
      <p>${con ? (saves > 0 ? `${t.concept(nf(saves), nf(con.bikes))} ` : '') + (good ? t.conceptLow : t.conceptWeak) : t.conceptSmall}</p>`;
    $('#costout').innerHTML = S.cost && saves > 0 ? t.costOut(new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(S.cost * saves)) : '';
  }
  const bar = $('#bar');
  bar.hidden = !any;
  bar.innerHTML = `<span><b>${rough(sum.trips)}</b> ${t.tripsShort}</span><span><b>${pt.best === '-' ? '–' : pt.best}</b> ${t.klassShort}</span><span><b>${nf(park.cars)}</b> ${t.spacesShort}</span><span class="sr">${t.toResults}</span>`;
}
/** Four bars per hour: solid for the likely value, light up to the cautious one. */
function peakHtml(k: C.Peak) {
  const all = (h: C.Hour) => h.in + h.out, top = all(k.morning.likely) > all(k.evening.likely) ? 'morning' : 'evening';
  const n = all(k[top].likely), c = all(k[top].cautious), max = Math.max(...(['morning', 'evening'] as const).flatMap((h) => [k[h].cautious.in, k[h].cautious.out]), 1);
  const num = (x: number) => (x < 100 ? nf(Math.round(x)) : rough(x)), gap = 60 / Math.max(n, 0.1);
  const every = n < 1 ? '' : gap < 1.5 ? t.everySec(nf(Math.round((gap * 60) / 5) * 5 || 5)) : t.everyMin(nf(Math.round(gap)));
  const bar = (h: 'morning' | 'evening', w: 'in' | 'out') => { const a = k[h].likely[w], b = k[h].cautious[w]; return `<div><dt>${w === 'in' ? t.arriving : t.leaving}</dt><dd><i class="car" style="width:${(a / max) * 100}%"></i><i class="to" style="width:${((b - a) / max) * 100}%"></i><b>${num(a)}<span>${num(b)}</span></b></dd></div>`; };
  return `<h2>${t.peakH}</h2><p>${t.peakLead(top, num(n), num(c), every)}</p>
    <ul class="legend"><li><i class="m-car"></i>${t.likely}</li><li><i class="to"></i>${t.cautious}</li></ul>
    <div class="hours">${(['morning', 'evening'] as const).map((h) => `<div><h3>${t[h]}</h3><dl class="bars">${bar(h, 'out')}${bar(h, 'in')}</dl></div>`).join('')}</div>
    <p class="note">${t.peakStreet}</p>`;
}

function benchTable() {
  const rows = C.benchmark(D.model, D.access), off = rows.map((b) => Math.round(Math.abs(b.cautious / b.vehicles - 1) * 100));
  return `<p>${t.benchLead(String(Math.min(...off)), String(Math.max(...off)))}</p><table><thead><tr>${t.benchCols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map((b) => `<tr><th><a href="${b.url}" target="_blank" rel="noopener">${b.name}</a><small>${t.benchFlats(nf(b.flats), nf(b.children))}, ${b.year}</small></th><td>${nf(b.vehicles)}</td><td>${rough(b.likely)}</td><td>${rough(b.cautious)}</td></tr>`).join('')}</tbody></table><p class="note">${t.benchNote}</p>`;
}

// ---------- downloads: made in the browser ----------
let current: { d: { nr: number; name: string }; list: C.UseTrips[]; peak: C.Peak; pt: ReturnType<typeof C.transit>; foot: Need[]; park: ReturnType<typeof C.parking>; reach: number } | null = null;
function download(kind: 'csv' | 'geojson') {
  if (!current) return;
  const c = current, sum = C.total(c.list), int = Math.round;
  let text: string;
  if (kind === 'geojson') {
    const pt = (lat: number, lon: number, properties: object) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties });
    text = JSON.stringify({ type: 'FeatureCollection', name: S.name || 'site-mobility-check', features: [
      pt(S.lat, S.lon, { layer: 'site', name: S.name || t.untitled, district: c.d.name, trips_day: int(sum.trips), vehicles_day: int(sum.vehicles), vehicles_day_cautious: int(sum.cautious), morning_out: int(c.peak.morning.likely.out), morning_in: int(c.peak.morning.likely.in), evening_out: int(c.peak.evening.likely.out), evening_in: int(c.peak.evening.likely.in), access_class: c.pt.best, residents_30min: int(c.reach / 1000) * 1000, car_spaces: c.park.cars, bike_spaces: c.park.bikes }),
      ...c.pt.near.map((s) => pt(s.lat, s.lon, { layer: 'stop', name: s.name, kind: s.kind, lines: s.lines.join(', '), minutes_between: Math.round(s.interval * 10) / 10, distance_m: int(s.dist), access_class: s.klass })),
      ...c.foot.map((n) => pt(n.lat, n.lon, { layer: 'daily_need', name: n.name, kind: n.kind, distance_m: int(n.dist), walk_min: int(n.min) }))] });
  } else {
    // semicolons and a mark at the start, so that German and English Excel both open it in columns
    const cell = (v: string | number) => { const x = typeof v === 'number' ? (lang === 'de' ? String(v).replace('.', ',') : String(v)) : v.replace(/\u00ad/g, '').replace(/^[=+\-@]/, "'$&"); return /[;"\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
    const rows: (string | number)[][] = [[t.project, S.name || t.untitled], [t.district, c.d.name], [t.plot, `${S.lat.toFixed(5)}, ${S.lon.toFixed(5)}`], [t.date, date(new Date())], [],
      [t.colUse, t.colPeople, t.colTrips, ...MODES.map((m) => `${t.modes[m]} %`), t.colCars, t.colCautious],
      ...c.list.map((u) => [t.useNames[u.use], int(u.people), int(u.trips), ...MODES.map((m) => int(u.split[m] * 100)), int(u.vehicles), int(u.cautious)]),
      [t.sum, '', int(sum.trips), ...MODES.map((m) => int((sum.byMode[m] / (sum.trips || 1)) * 100)), int(sum.vehicles), int(sum.cautious)], [],
      [t.peakH, `${t.leaving} (${t.likely})`, `${t.arriving} (${t.likely})`, `${t.leaving} (${t.cautious})`, `${t.arriving} (${t.cautious})`],
      ...(['morning', 'evening'] as const).map((h) => [t[h], int(c.peak[h].likely.out), int(c.peak[h].likely.in), int(c.peak[h].cautious.out), int(c.peak[h].cautious.in)]), [],
      [t.parkH, t.cars, t.bikes], ...c.park.rows.map((r) => [t.uses[r.use], r.cars, r.bikes]), [t.sum, c.park.cars, c.park.bikes], [],
      [t.klassLabel, c.pt.best], [t.footH, t.min], ...c.foot.map((n) => [t.needs[n.kind], int(n.min)]), [],
      [t.assumeH], ...(Object.keys(C.ASSUMPTIONS) as AKey[]).map((k) => [t.assume[k][0], aShow(k) + (t.assume[k][1] ? ` ${t.assume[k][1]}` : '')])];
    text = '\ufeff' + rows.map((r) => r.map(cell).join(';')).join('\r\n');
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: kind === 'csv' ? 'text/csv;charset=utf-8' : 'application/geo+json' }));
  a.download = `site-mobility-check.${kind}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

const roughReach = (n: number) => nf(Math.round(n / 10000) * 10000);
const date = (d: Date) => new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(d);

/** Site plan drawn from the data: rings of walking time, stops and the nearest everyday places at their true positions. */
function plan(needs: Need[], near: NearStop[]) {
  const R = 300, k = R / ringM(15), c = 320;
  const xy = (lat: number, lon: number) => [c + (lon - S.lon) * 111195 * Math.cos((48.14 * Math.PI) / 180) * k, c - (lat - S.lat) * 111195 * k];
  const pts: { x: number; y: number; ax: number; ay: number; r: number; svg: (x: number, y: number) => string }[] = [];
  const seen = new Set<string>();
  for (const s of [...near].sort((a, b) => 'rail tram bus'.indexOf(a.kind) - 'rail tram bus'.indexOf(b.kind) || a.dist - b.dist)) {
    if (seen.has(s.name) || s.dist > ringM(15)) continue;
    seen.add(s.name);
    const row = D.stops.stops.filter((x) => x[0] === s.name && x[1] === s.kind).sort((a, b) => C.distM(S.lat, S.lon, a[2], a[3]) - C.distM(S.lat, S.lon, b[2], b[3]))[0];
    const [x, y] = xy(row[2], row[3]);
    const label = s.kind === 'rail' ? s.lines.filter((l) => /^[US]\d/.test(l)).slice(0, 3).join(' ') : '';
    pts.push(s.kind === 'bus' ? { x, y, ax: x, ay: y, r: 7, svg: (x, y) => `<rect class="s-bus" x="${x - 5}" y="${y - 5}" width="10" height="10"/>` }
      : { x, y, ax: x, ay: y, r: label ? 17 : 10, svg: (x, y) => (label ? `<rect class="s-rail" x="${x - 6 - label.length * 5.2}" y="${y - 12}" width="${12 + label.length * 10.4}" height="24" rx="3"/><text class="s-text" x="${x}" y="${y + 5.5}">${esc(label)}</text>` : `<rect class="s-${s.kind}" x="${x - 7}" y="${y - 7}" width="14" height="14"/>`) });
  }
  needs.forEach((n, i) => {
    if (n.dist > ringM(15)) return;
    const row = D.places.places[n.kind].reduce((b, p) => (C.distM(S.lat, S.lon, p[1], p[2]) < C.distM(S.lat, S.lon, b[1], b[2]) ? p : b));
    const [x, y] = xy(row[1], row[2]);
    pts.push({ x, y, ax: x, ay: y, r: 14, svg: (x, y) => `<circle class="p-need" cx="${x}" cy="${y}" r="13"/><text class="p-text" x="${x}" y="${y + 5.5}">${i + 1}</text>` });
  });
  // push overlapping symbols apart, keep the site itself free; a thin line leads back to the true position
  for (let it = 0; it < 120; it++) for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const apart = (bx: number, by: number, need: number, both?: typeof a) => {
      let dx = a.x - bx, dy = a.y - by, d = Math.hypot(dx, dy);
      if (d >= need) return;
      if (d < 0.01) { dx = Math.cos(i * 2.4); dy = Math.sin(i * 2.4); d = 1; }
      const f = (need - Math.min(d, need)) / 2 / d;
      a.x += dx * f; a.y += dy * f;
      if (both) { both.x -= dx * f; both.y -= dy * f; }
    };
    for (let j = i + 1; j < pts.length; j++) apart(pts[j].x, pts[j].y, a.r + pts[j].r + 2, pts[j]);
    apart(c, c, a.r + 14);
  }
  return `<svg viewBox="0 0 640 640" role="img" aria-label="${t.planTitle}">
    ${RINGS.map((m) => `<circle class="ring" cx="${c}" cy="${c}" r="${ringM(m) * k}"/>`).join('')}
    <path class="axis" d="M${c} 12V628M12 ${c}H628"/>
    ${pts.filter((p) => Math.hypot(p.x - p.ax, p.y - p.ay) > 6).map((p) => `<path class="lead-line" d="M${p.ax} ${p.ay}L${p.x} ${p.y}"/><circle class="true" cx="${p.ax}" cy="${p.ay}" r="2"/>`).join('')}
    ${RINGS.map((m) => { const r = ringM(m) * k, x = c + r * 0.7071, y = c + r * 0.7071; return `<text class="rtext" x="${x}" y="${y + 5}">${m} ${t.min}</text>`; }).join('')}
    ${pts.map((p) => p.svg(Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10)).join('')}
    <rect class="site" x="${c - 9}" y="${c - 9}" width="18" height="18"/>
    <g class="north"><path d="M600 24l-8 26 8-6 8 6z"/><text x="600" y="68">N</text></g></svg>`;
}

// ---------- start ----------
async function start() {
  map = new SiteMap($('#map'), (lat, lon) => { if (D) pick(lat, lon, false); });
  if (!map.map) document.body.classList.add('nomap');
  skeleton();
  try {
    const load = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.json(); };
    const [model, access, districts, stops, places, streets] = await Promise.all([modelUrl, accessUrl, districtsUrl, stopsUrl, placesUrl, streetsUrl].map(load));
    D = { model, access, districts, stops, places, streets };
  } catch {
    const n = $('#notice'); n.hidden = false; n.innerHTML = `${t.loadFail} <button type="button" id="reload">${t.reload}</button>`; $('#reload').onclick = () => location.reload();
    return;
  }
  buildIndex();
  skeleton();
  update();
  if (hasSite()) map.place(S.lat, S.lon, t.min, true);
  addEventListener('hashchange', () => { S = decode(location.hash); skeleton(); update(); if (hasSite()) map.place(S.lat, S.lon, t.min, true); });
}
// the printed report always carries method, sources and limits, and the assumptions if they were changed
addEventListener('beforeprint', () => {
  const m = document.querySelector<HTMLDetailsElement>('#method'), a = document.querySelector<HTMLDetailsElement>('#assume');
  if (!m || !a) return;
  const was = [m.open, a.open];
  m.open = true; a.open = true;
  a.classList.toggle('changed', Object.entries(C.ASSUMPTIONS).some(([k, v]) => S.a[k as AKey] !== v.value));
  addEventListener('afterprint', () => { [m.open, a.open] = was; }, { once: true });
});
start();
