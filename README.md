# Cambers

A small browser game: wander the real streets of Camberwell (London SE5) as a
cartoon character. Streets, buildings, parks, trees, bus routes and shop/pub
names all come from OpenStreetMap.

- **Walk:** drag on the left half of the screen (phone) or use WASD/arrow keys.
  Push the stick all the way, or hold Shift, to run (about 13 m/s).
- **Look:** drag on the right half (or drag with the mouse). Pinch or scroll to zoom.
- **Goal:** you're a courier. Collect 5 parcels at Camberwell Delivery Office
  (blue beam), then deliver each one to a real shop, pub or house (amber beam).
  Quick deliveries earn tips and build a streak; late ones pay £1. Getting hit
  by a bus or car damages the parcel and loses your streak.
- **Look:** switch between Pixel (default), Chunky and Smooth rendering.
- **Places:** jump to landmarks such as Camberwell Green, Camberwell Grove or
  Denmark Hill station.

## Layout

| Path | What it is |
| --- | --- |
| `public/index.html` | The whole game (three.js from a CDN, no build step) |
| `public/camberwell.json` | Compact map data generated from OSM |
| `tools/build-map.mjs` | Converts an Overpass dump into `camberwell.json` |
| `tools/kit.js`, `tools/game.js` | Readable copies of the building kit and the delivery/traffic code inlined in `index.html` |
| `raw/camberwell-osm.json` | The raw Overpass dump the map was built from |

## Rebuilding the map

```sh
B='51.4660,-0.1050,51.4800,-0.0830'   # south,west,north,east
curl -o raw/camberwell-osm.json --data-urlencode "data=[out:json][timeout:150];(way[\"building\"]($B);way[\"highway\"]($B);way[\"leisure\"]($B);way[\"landuse\"]($B);way[\"natural\"]($B);way[\"railway\"]($B);way[\"amenity\"]($B);node[\"amenity\"][\"name\"]($B);node[\"shop\"][\"name\"]($B);node[\"tourism\"][\"name\"]($B);node[\"natural\"=\"tree\"]($B);node[\"highway\"=\"bus_stop\"]($B););out geom;" https://overpass-api.de/api/interpreter
node tools/build-map.mjs raw/camberwell-osm.json public/camberwell.json
```

Widen the bounding box to grow the map.

## Running locally

Any static server works, e.g. `npx serve public` and open the printed URL.
On GitHub Pages, point Pages at the `public/` folder (or copy it to `docs/`).
The page includes a web app manifest, so it can be added to an iPhone home
screen from Safari's Share menu.

Map data © OpenStreetMap contributors, available under the ODbL.
