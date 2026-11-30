# Cambers

> **Terrain:** real ground and building heights from Environment Agency LiDAR (1 m DTM and
> DSM, Open Government Licence v3). `python3 tools/lidar.py` rebuilds `public/terrain.json`
> and adds measured heights to `public/camberwell.json`. Also: a distant London skyline
> (approximate silhouettes), pixel faces, outfits and body types, weather, day and night,
> front gardens, zebra crossings with Belisha beacons, and several tree species.

A small browser game: wander the real streets of Camberwell (London SE5) as a
cartoon character. Streets, buildings, parks, trees, bus routes and shop/pub
names all come from OpenStreetMap.

- **Move:** drag on the left half of the screen (phone) or WASD/arrow keys.
  Push the stick all the way, or hold Shift, to run.
- **Look:** drag on the right half (or drag with the mouse). Pinch or scroll to zoom.
- **Fight:** hold FIRE (or Space, or click); tap the weapon chip (or F / 1-6) to cycle
  the weapons you own. You start with your fists.
- **Cash:** knocked-out adults and officers drop banknotes; walk over them to pocket
  them. Your cash (top right) is saved between sessions.
- **SE5 DIY Supplies** (fictional, in place of the DIY superstore on Camberwell Church
  Street, also in fast travel): tap BACK ROOM by the door to buy a cricket bat,
  machete, pistol, shotgun or SMG. The shopkeeper won't deal while you're wanted.
- **Drive:** GET IN (or V) next to a moped, a parked car (sets off the alarm) or a slow
  car in traffic (carjacking). Stick or WASD to drive, Shift to boost, GET OUT to leave.
  Adults and police go flying; children and dogs always jump clear. Crash a moped
  hard and you come off it.
- **Delivery riders** (fictional apps Grabbit, Munchr and Scoffr) race about on mopeds.
  Some are dealers: faster, weaving onto the pavement, knocking people over and pulling
  up for handovers. Knock a dealer off and nobody calls the police, and he drops a fair
  bit of cash; either way you can take the moped. They always swerve round children and dogs.
- **Day and night:** a 20-minute day (clock top right) with dusk skies, lit windows and
  sodium streetlight pools after dark. Menu → Time switches between Cycle, Day and Night.
- **Gangs** (fictional, satirical): The Flat Whites (Camberwell Grove), Big Puff Crew (by
  the Peckham Road vape shops) and The Camberwell Beauties (Camberwell Green). Their turf
  shows on the minimap. Hang about too long or hit one and the whole crew comes for you;
  some carry guns. Knock them out for cash: they hold a grudge, and their rivals respect you.
- **RPG** (back room, £1,200, or free with Weapons → All free): rockets explode with a
  fireball, smoke and scorch marks, throwing people, breaking street furniture and turning
  vehicles into burning wrecks that can go up in turn. Children and dogs just run.
- **Breakable street furniture:** lampposts topple, bins spill their rubbish, bus shelters
  shatter and collapse, and front railings come down, whether you hit them, shoot them or
  drive through them. Criminal damage adds a little heat.
- **Weapons setting:** Menu → Weapons switches between Shop and All free.
- **Vape shops** (fictional) with garish neon fronts on the high streets, clustered
  where Peckham Road meets Camberwell Church Street.
- **Wanted level:** hurting adults raises up to five stars and the Met gives chase,
  shouting as they come. Stars only fade after 8 s with no officer within 35 m.
  Stop your car near them and they'll drag you out. Baton hits knock you flying as a
  ragdoll. From four stars, armed response officers hold back at range, aim with a
  laser sight and fire bursts; keep moving and break line of sight. Get caught and
  you're Nicked.
- **Blood:** the Blood chip cycles Off (default), On (pixel splats and pools that stay)
  and Gore (heavier blood, spurting wounds, smear trails, severed limbs and heads).
  Children and dogs are never harmed.
- **Menu (❚❚, Esc or P):** pauses the game. Holds fast travel (Camberwell Green,
  Brunswick Park, Denmark Hill station…, locked while you're wanted) and settings:
  Look (PC-98, Pixel, Smooth), Blood (Off, On, Gore), Weather and Player (Classic, or a
  trial taller, more realistic body).
- Police batons and stray bullets can hit adult bystanders (no heat for you).

Everyone knocked down becomes a six-part ragdoll (cannon.js) that stays where it falls.
The `ortho-prototype` branch has a fixed three-quarter pixel-art camera version.

<<<<<<< HEAD
## Story (branch `chapter-1`)

The title screen has three save slots (progress is per slot; settings are shared), **Continue**
or **Free roam**, and **New story**. Chapter 1, *Last Order*: Frank is back in Camberwell, his
nan's flat is being "regenerated", and Tony at SE5 DIY Supplies has a job: tail a Munchr rider
from the Peckham Road vape shops, take the bag, lose the police and Big Puff, and bring it
back. Visual-novel panels with pixel portraits, an objective line, a marker beam and minimap
blip, and checkpoints (die and you retry from the last one).

Chapter 2, *Community Engagement*: Cllr D, Cabinet Member for Regeneration, Placemaking and Joy,
wants the Grove Lane Residents' Association petition against "Camberwell Yards" to disappear.
Take Philippa's cargo bike (Brenda) and the petition to the recycling point on Camberwell Station
Road. Camberwell Yards turns out to be Nan's estate.
=======
## Map editor

Menu → Map editor. Aim the crosshair and tap Select: trees, lampposts, bins, bus stops and
railings can be removed on the spot; buildings removed, road lines set (none, single yellow,
double yellow, double red), ground flattened and trees planted take effect when the map next
loads (Reload map). Edits are kept on the device; Export shows them as JSON to paste back, and
shipped edits live in `public/overrides.json` (`{ "edits": [...] }`), applied on top of the
generated map every time it's built.
>>>>>>> main

## Layout

| Path | What it is |
| --- | --- |
| `public/index.html` | The whole game (three.js from a CDN, no build step) |
| `public/camberwell.json` | Compact map data generated from OSM |
| `tools/build-map.mjs` | Converts an Overpass dump into `camberwell.json` |
| `raw/camberwell-osm.json` | The raw Overpass dump the map was built from |

## Rebuilding the map

```sh
B='51.4660,-0.1050,51.4800,-0.0830'   # south,west,north,east (later extended south to 51.4598 with tools/merge-osm.py)
curl -o raw/camberwell-osm.json --data-urlencode "data=[out:json][timeout:150];(way[\"building\"]($B);way[\"highway\"]($B);way[\"leisure\"]($B);way[\"landuse\"]($B);way[\"natural\"]($B);way[\"railway\"]($B);way[\"amenity\"]($B);node[\"amenity\"][\"name\"]($B);node[\"shop\"][\"name\"]($B);node[\"tourism\"][\"name\"]($B);node[\"natural\"=\"tree\"]($B);node[\"highway\"=\"bus_stop\"]($B););out geom;" https://overpass-api.de/api/interpreter
node tools/build-map.mjs raw/camberwell-osm.json public/camberwell.json
```

Widen the bounding box to grow the map. When Overpass is unavailable, download extracts from the OSM API
(`https://api.openstreetmap.org/api/0.6/map?bbox=w,s,e,n`) and append them with
`python3 tools/merge-osm.py raw/camberwell-osm.json raw/extract.osm`, then rebuild and rerun `tools/lidar.py`.
The map's edge is closed with Southwark Council road-closed barriers.

## Running locally

Any static server works, e.g. `npx serve public` and open the printed URL.
On GitHub Pages, point Pages at the `public/` folder (or copy it to `docs/`).
The page includes a web app manifest, so it can be added to an iPhone home
screen from Safari's Share menu.

Map data © OpenStreetMap contributors, available under the ODbL.
