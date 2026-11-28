// Converts an Overpass API JSON dump (out geom) of Camberwell into the compact
// map file the game loads. Usage:
//   node tools/build-map.mjs raw/camberwell-osm.json public/camberwell.json
import fs from 'node:fs';

const [, , inPath, outPath] = process.argv;
const raw = JSON.parse(fs.readFileSync(inPath, 'utf8'));

// Local tangent-plane projection centred on Camberwell Green.
// +x = east, +z = south (three.js convention: north is -z). Units: metres.
const LAT0 = 51.4740, LON0 = -0.0925;
const KX = Math.cos(LAT0 * Math.PI / 180) * 111320;
const KZ = 110574;
const px = (lon) => Math.round((lon - LON0) * KX * 10) / 10;
const pz = (lat) => Math.round(-(lat - LAT0) * KZ * 10) / 10;
const flat = (geom) => geom.flatMap((g) => [px(g.lon), pz(g.lat)]);

// Carriageway widths kerb to kerb (metres), sized to typical inner-London streets.
const ROAD = {
  motorway: [12, 0], trunk: [10.5, 0], primary: [9.5, 0], secondary: [8.5, 0],
  tertiary: [7.5, 0], unclassified: [6.5, 0], residential: [6, 0], living_street: [5, 0],
  service: [3.5, 1], pedestrian: [5, 2], footway: [2, 3], path: [1.8, 3],
  cycleway: [2, 3], steps: [2, 3], track: [2.8, 3],
  primary_link: [6.5, 0], secondary_link: [6, 0], tertiary_link: [6, 0], trunk_link: [6.5, 0],
};
// kind 0 = carriageway (gets pavements), 1 = service, 2 = pedestrian plaza, 3 = footpath

const AREA = (t) => {
  if (['park', 'garden', 'recreation_ground', 'common', 'playground', 'pitch', 'nature_reserve'].includes(t.leisure)) return t.leisure === 'pitch' ? 'pitch' : 'park';
  if (['grass', 'recreation_ground', 'village_green', 'meadow', 'allotments', 'cemetery', 'flowerbed'].includes(t.landuse)) return 'park';
  if (t.amenity === 'grave_yard') return 'park';
  if (['wood', 'scrub', 'grassland'].includes(t.natural)) return 'wood';
  if (t.natural === 'water' || t.landuse === 'reservoir' || t.leisure === 'swimming_pool') return 'water';
  if (t.landuse === 'railway') return 'rail';
  if (t.amenity === 'parking' || t.landuse === 'garages') return 'paved';
  if (t.amenity === 'school' || t.amenity === 'college' || t.amenity === 'university' || t.amenity === 'hospital') return 'campus';
  return null;
};

const names = [];
const nameIx = new Map();
const nm = (s) => {
  if (!s) return -1;
  if (!nameIx.has(s)) { nameIx.set(s, names.length); names.push(s); }
  return nameIx.get(s);
};

let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const buildings = [], roads = [], areas = [], rails = [], trees = [], pois = [];
const seen = new Set();

for (const el of raw.elements) {
  const key = el.type + el.id;
  if (seen.has(key)) continue;
  seen.add(key);
  const t = el.tags || {};
  if (el.type === 'way' && el.geometry && el.geometry.length >= 2) {
    const g = el.geometry;
    const closed = g.length > 3 && g[0].lat === g[g.length - 1].lat && g[0].lon === g[g.length - 1].lon;
    if (t.building && closed) {
      if (t.location === 'underground' || t.layer < 0) continue;
      let h = parseFloat(t.height);
      const lv = parseFloat(t['building:levels']);
      if (!(h > 0)) h = lv > 0 ? lv * 3.1 + 1.2 : null;
      if (!h) {
        const ty = t.building;
        if (['garage', 'garages', 'shed', 'hut', 'roof', 'kiosk'].includes(ty)) h = 3 + rnd();
        else if (['house', 'terrace', 'semidetached_house', 'detached', 'residential'].includes(ty)) h = 7.5 + rnd() * 3;
        else if (['hospital', 'university', 'college', 'school', 'commercial', 'office'].includes(ty)) h = 12 + rnd() * 8;
        else if (ty === 'church') h = 14;
        else h = 7 + rnd() * 5;
      }
      const name = t.name || (t.amenity && t['addr:housename']) || '';
      buildings.push([Math.round(h * 10) / 10, nm(name), styleOf(t), flat(g.slice(0, -1)), nm(t.building === 'yes' ? '' : t.building), nm(t['roof:shape'] || '')]);
      continue;
    }
    if (t.highway && ROAD[t.highway]) {
      if (t.area === 'yes' && closed) { areas.push(['paved', flat(g.slice(0, -1))]); continue; }
      const [w, kind] = ROAD[t.highway];
      const lanes = parseInt(t.lanes, 10);
      const width = kind === 0 && lanes > 2 ? Math.max(w, lanes * 3.0) : w;
      roads.push([kind, width, nm(t.name), flat(g), t.highway]);
      continue;
    }
    if (t.railway && ['rail', 'light_rail'].includes(t.railway)) {
      rails.push([t.bridge === 'yes' ? 1 : t.tunnel === 'yes' ? -1 : 0, flat(g)]);
      continue;
    }
    const a = AREA(t);
    if (a && closed) areas.push([a, flat(g.slice(0, -1)), nm(t.name)]);
  } else if (el.type === 'node') {
    if (t.natural === 'tree') { trees.push(px(el.lon), pz(el.lat)); continue; }
    if (t.highway === 'bus_stop') { pois.push([t.name || 'Bus stop', 'bus', px(el.lon), pz(el.lat)]); continue; }
    if (t.name) {
      const kind = t.amenity || t.shop || 'place';
      pois.push([t.name, kind, px(el.lon), pz(el.lat)]);
    }
  }
}

// London-ish facade palettes. 0 London stock brick (yellow), 1 red brick,
// 2 white stucco, 3 modern grey/glass, 4 church stone, 5 shopfront terrace.
function styleOf(t) {
  const b = t.building;
  if (b === 'church' || t.amenity === 'place_of_worship') return 4;
  if (['hospital', 'university', 'college', 'commercial', 'office', 'retail', 'industrial', 'warehouse'].includes(b)) return 3;
  if (t.shop || b === 'retail') return 5;
  const r = rnd();
  return r < 0.45 ? 0 : r < 0.75 ? 1 : r < 0.92 ? 2 : 3;
}

// Chain named carriageways into long routes for buses.
const routes = [];
for (const want of ['Camberwell Church Street', 'Denmark Hill', 'Camberwell Road', 'Camberwell New Road', 'Peckham Road', 'Coldharbour Lane', 'Camberwell Green', 'Camberwell Station Road']) {
  const ix = nameIx.get(want);
  if (ix === undefined) continue;
  const segs = roads.filter((r) => r[2] === ix && r[0] === 0).map((r) => r[3].slice());
  while (segs.length) {
    let chain = segs.shift();
    let grew = true;
    while (grew) {
      grew = false;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const eq = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz) < 0.5;
        const cl = chain.length, sl = s.length;
        if (eq(chain[cl - 2], chain[cl - 1], s[0], s[1])) chain = chain.concat(s.slice(2));
        else if (eq(chain[cl - 2], chain[cl - 1], s[sl - 2], s[sl - 1])) chain = chain.concat(rev(s).slice(2));
        else if (eq(chain[0], chain[1], s[sl - 2], s[sl - 1])) chain = s.concat(chain.slice(2));
        else if (eq(chain[0], chain[1], s[0], s[1])) chain = rev(s).concat(chain.slice(2));
        else continue;
        segs.splice(i, 1); grew = true; break;
      }
    }
    let len = 0;
    for (let i = 2; i < chain.length; i += 2) len += Math.hypot(chain[i] - chain[i - 2], chain[i + 1] - chain[i - 1]);
    if (len > 200) routes.push([nm(want), chain]);
  }
}
function rev(f) { const o = []; for (let i = f.length - 2; i >= 0; i -= 2) o.push(f[i], f[i + 1]); return o; }

// Deduplicate POIs by name, keep the most useful.
const poiSeen = new Set();
const poisOut = pois.filter((p) => {
  const k = p[0] + '|' + Math.round(p[2] / 30) + '|' + Math.round(p[3] / 30);
  if (poiSeen.has(k)) return false;
  poiSeen.add(k); return true;
});

const out = {
  v: 1,
  origin: [LAT0, LON0],
  attribution: '© OpenStreetMap contributors (ODbL)',
  fetched: new Date().toISOString().slice(0, 10),
  names, buildings, roads, areas, rails, trees, pois: poisOut, routes,
};
fs.writeFileSync(outPath, JSON.stringify(out));
console.log({
  buildings: buildings.length, roads: roads.length, areas: areas.length, rails: rails.length,
  trees: trees.length / 2, pois: poisOut.length, routes: routes.length,
  bytes: fs.statSync(outPath).size,
});
