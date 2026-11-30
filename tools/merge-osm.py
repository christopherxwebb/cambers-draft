"""Append OSM API extracts (XML, from /api/0.6/map?bbox=...) to the Overpass-style dump.

Usage: python3 tools/merge-osm.py raw/camberwell-osm.json raw/south_*.osm
Keeps the same features the Overpass query fetches and appends them after the existing
elements, so features already in the dump keep their order (and their generated styles).
"""
import json, sys, xml.etree.ElementTree as ET

dump_path, extracts = sys.argv[1], sys.argv[2:]
dump = json.load(open(dump_path))
seen = {(e['type'], e['id']) for e in dump['elements']}
WAY_KEYS = ('building', 'highway', 'leisure', 'landuse', 'natural', 'railway', 'amenity')
added = 0
for path in extracts:
    root = ET.parse(path).getroot()
    nodes = {}
    for n in root.iter('node'):
        tags = {t.get('k'): t.get('v') for t in n.iter('tag')}
        nodes[n.get('id')] = (float(n.get('lat')), float(n.get('lon')))
        keep = (tags.get('name') and (tags.get('amenity') or tags.get('shop') or tags.get('tourism'))) or tags.get('natural') == 'tree' or tags.get('highway') == 'bus_stop'
        key = ('node', int(n.get('id')))
        if keep and key not in seen:
            seen.add(key); added += 1
            dump['elements'].append({'type': 'node', 'id': key[1], 'lat': nodes[n.get('id')][0], 'lon': nodes[n.get('id')][1], 'tags': tags})
    for w in root.iter('way'):
        tags = {t.get('k'): t.get('v') for t in w.iter('tag')}
        if not any(k in tags for k in WAY_KEYS): continue
        key = ('way', int(w.get('id')))
        if key in seen: continue
        refs = [nd.get('ref') for nd in w.iter('nd')]
        if not all(r in nodes for r in refs): continue  # a way that leaves the extract: skip rather than half-draw it
        geom = [{'lat': nodes[r][0], 'lon': nodes[r][1]} for r in refs]
        seen.add(key); added += 1
        dump['elements'].append({'type': 'way', 'id': key[1], 'nodes': [int(r) for r in refs], 'geometry': geom, 'tags': tags})
json.dump(dump, open(dump_path, 'w'))
print('added', added, 'elements; total', len(dump['elements']))
