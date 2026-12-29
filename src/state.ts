import { ASSUMPTIONS, defaults, type AKey, type Assumptions, type Project, type Zone } from './calc.ts';
export interface State { lat: number; lon: number; name: string; project: Project; a: Assumptions; zone: Zone; cost: number }
export const KEYS: (keyof Project)[] = ['flats', 'flatsFunded', 'flatsCity', 'flatSize', 'students', 'office', 'shop', 'children'];
export const MAX: Record<keyof Project, number> = { flats: 5000, flatsFunded: 5000, flatsCity: 5000, flatSize: 300, students: 5000, office: 300000, shop: 5000, children: 500 };
const SHORT: Record<keyof Project, string> = { flats: 'f', flatsFunded: 'ff', flatsCity: 'fc', flatSize: 'fs', students: 'st', office: 'o', shop: 's', children: 'c' };
export const empty = (): State => ({ lat: NaN, lon: NaN, name: '', project: { flats: 0, flatsFunded: 0, flatsCity: 0, flatSize: 71, students: 0, office: 0, shop: 0, children: 0 }, a: defaults(), zone: 'auto', cost: 0 });

/** The whole project sits in the part of the address behind #, which browsers never send to a server. */
export function encode(s: State) {
  const q = new URLSearchParams();
  if (Number.isFinite(s.lat)) q.set('p', `${s.lat.toFixed(5)},${s.lon.toFixed(5)}`);
  if (s.name) q.set('n', s.name);
  for (const k of KEYS) if (s.project[k] && !(k === 'flatSize' && s.project[k] === 71)) q.set(SHORT[k], String(s.project[k]));
  if (s.zone !== 'auto') q.set('z', s.zone);
  if (s.cost) q.set('k', String(s.cost));
  for (const [k, v] of Object.entries(ASSUMPTIONS)) if (s.a[k as AKey] !== v.value) q.set(`a.${k}`, String(s.a[k as AKey]));
  return q.toString();
}
export function decode(hash: string): State {
  const s = empty(), q = new URLSearchParams(hash.replace(/^#/, ''));
  const num = (v: string | null, max: number) => { const n = Number(v); return v !== null && Number.isFinite(n) && n >= 0 ? Math.min(n, max) : null; };
  const [lat, lon] = (q.get('p') ?? '').split(',').map(Number);
  if (lat > 47.9 && lat < 48.4 && lon > 11.2 && lon < 11.9) { s.lat = lat; s.lon = lon; }
  s.name = (q.get('n') ?? '').slice(0, 80);
  for (const k of KEYS) { const n = num(q.get(SHORT[k]), MAX[k]); if (n !== null) s.project[k] = Math.round(n); }
  if (s.project.flatSize < 15) s.project.flatSize = 71;
  const z = q.get('z'); if (z === 'I' || z === 'II') s.zone = z;
  s.cost = num(q.get('k'), 500000) ?? 0;
  for (const [k, d] of Object.entries(ASSUMPTIONS)) { const n = num(q.get(`a.${k}`), d.percent ? 1 : 100); if (n !== null && n > 0 || n === 0 && d.percent) s.a[k as AKey] = n!; }
  return s;
}
