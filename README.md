# Cambers

> **Branch `ortho-prototype`:** fixed three-quarter orthographic camera (four headings,
> pixel-snapped), cel shading, hand-placed pixel textures, no aliens: cause trouble and
> evade the Met. `main` keeps the free-camera PC-98 version for reference.

A small browser game: wander the real streets of Camberwell (London SE5) as a
cartoon character. Streets, buildings, parks, trees, bus routes and shop/pub
names all come from OpenStreetMap.

- **Move:** drag on the left half of the screen (phone) or WASD/arrow keys.
  Push the stick all the way, or hold Shift, to run.
- **Look:** drag on the right half (or drag with the mouse). Pinch or scroll to zoom.
- **Fight:** hold FIRE (or Space, or click) to attack; tap the weapon chip
  (or F / 1-3) to switch between sword, blaster and shotgun. Attacks lock on
  to the nearest alien in front of you.
- **Goal:** saucers beam aliens down in waves. Survive as many waves as you can.
  Health regenerates when you're out of the fight. Buses and cars still hurt.
- **Look:** switch between Pixel (default), Chunky and Smooth rendering.
- **Places:** jump to landmarks such as Camberwell Green, Brunswick Park or
  Denmark Hill station.

Pedestrians and dogs stay around you and run from the aliens. You *can* hit adult
pedestrians, but every hit raises your wanted level (up to five stars) and the
Met sends officers after you; stars fade if you behave. Children and dogs can't
be hurt. Everyone knocked down becomes a six-part ragdoll (cannon.js).

The default look is a PC-98-style post-process: a fixed 48-colour palette,
2x2 checker dithering between palette pairs, violet shadows and navy outlines.

## Layout

| Path | What it is |
| --- | --- |
| `public/index.html` | The whole game (three.js from a CDN, no build step) |
| `public/camberwell.json` | Compact map data generated from OSM |
| `tools/build-map.mjs` | Converts an Overpass dump into `camberwell.json` |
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
