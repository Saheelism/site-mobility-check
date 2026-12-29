import * as maplibregl from 'maplibre-gl';
import type { GeoJSONSource, Map as GlMap, Marker, StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

maplibregl.setWorkerUrl(workerUrl);

const PLAIN: StyleSpecification = { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#dfe6e4' } }] };
export const RINGS = [5, 10, 15]; // walking minutes
export const ringM = (min: number) => (min * 80) / 1.3;
const LAT = 111195, LON = 111195 * Math.cos((48.14 * Math.PI) / 180);

export class SiteMap {
  map: GlMap | null = null;
  private pin: Marker | null = null;
  private labels: Marker[] = [];
  private at: [number, number] | null = null;

  constructor(el: HTMLElement, private onPick: (lat: number, lon: number) => void) {
    try {
      this.map = new maplibregl.Map({ container: el, style: 'https://tiles.openfreemap.org/styles/positron', center: [11.566, 48.145], zoom: 10.8, minZoom: 9.5, maxBounds: [[11.1, 47.9], [12.0, 48.4]], attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false });
    } catch { return; } // no WebGL 2: the rest of the page works without the map
    const m = this.map;
    m.touchZoomRotate.disableRotation();
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    let styled = false;
    const plain = setTimeout(() => { if (!styled) m.setStyle(PLAIN); }, 9000);
    m.on('style.load', () => { styled = true; clearTimeout(plain); this.addRings(); });
    m.on('error', () => { if (!styled) { styled = true; clearTimeout(plain); m.setStyle(PLAIN); } });
    m.on('click', (e) => this.onPick(e.lngLat.lat, e.lngLat.lng));
  }

  private rings(): GeoJSON.FeatureCollection {
    if (!this.at) return { type: 'FeatureCollection', features: [] };
    const [lat, lon] = this.at;
    return { type: 'FeatureCollection', features: RINGS.map((min) => ({ type: 'Feature', properties: { min }, geometry: { type: 'LineString', coordinates: Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * 2 * Math.PI, r = ringM(min); return [lon + (r * Math.sin(a)) / LON, lat + (r * Math.cos(a)) / LAT]; }) } })) };
  }
  private addRings() {
    const m = this.map!;
    if (m.getSource('rings')) return;
    m.addSource('rings', { type: 'geojson', data: this.rings(), tolerance: 0 });
    m.addLayer({ id: 'rings', type: 'line', source: 'rings', paint: { 'line-color': '#143d35', 'line-width': 1.6, 'line-opacity': 0.75 } });
  }

  place(lat: number, lon: number, minText: string, fly: boolean) {
    const m = this.map;
    this.at = [lat, lon];
    if (!m) return;
    if (!this.pin) {
      const el = document.createElement('div');
      el.className = 'pin';
      this.pin = new maplibregl.Marker({ element: el, draggable: true }).setLngLat([lon, lat]).addTo(m);
      this.pin.on('dragend', () => { const p = this.pin!.getLngLat(); this.onPick(p.lat, p.lng); });
    }
    this.pin.setLngLat([lon, lat]);
    (m.getSource('rings') as GeoJSONSource | undefined)?.setData(this.rings());
    this.labels.forEach((l) => l.remove());
    this.labels = RINGS.map((min) => {
      const el = document.createElement('div');
      el.className = 'ringlabel'; el.textContent = `${min} ${minText}`;
      return new maplibregl.Marker({ element: el }).setLngLat([lon, lat + ringM(min) / LAT]).addTo(m);
    });
    if (fly) {
      m.resize(); // the map gets smaller on phones once a site is set
      const r = ringM(15) * 1.08;
      m.fitBounds([[lon - r / LON, lat - r / LAT], [lon + r / LON, lat + r / LAT]], { padding: { top: 70, bottom: 20, left: 20, right: 20 }, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900 });
    }
  }
}
