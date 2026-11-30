"""Environment Agency LiDAR → game terrain and building heights.

Downloads the 1 m LiDAR composite DTM (bare ground) and first-return DSM (with
roofs and trees) for the map area via the EA WCS service, then writes:
  public/terrain.json  grid metadata plus base64 Int16 heights (decimetres) on a 2 m grid
and adds measured heights to every building in public/camberwell.json:
  [.., lidarTop (p95 of DSM-DTM inside the footprint), lidarMid (p50)]
Data: Environment Agency, Open Government Licence v3.
Usage: python3 tools/lidar.py
"""
import io, json, math, os, sys, urllib.request
import numpy as np, tifffile
from pyproj import Transformer

LAYERS = {
  'dtm': ('lidar-composite-digital-terrain-model-dtm-1m', '13787b9a-26a4-4775-8523-806d13af58fc__Lidar_Composite_Elevation_DTM_1m'),
  'dsm': ('lidar-composite-digital-surface-model-first-return-dsm-1m', 'df4e3ec3-315e-48aa-aaaf-b5ae74d7b2bb__Lidar_Composite_Elevation_FZ_DSM_1m'),
}
E0, E1, N0, N1, TILE = 531500, 533400, 175100, 177600, 500
RAW = 'raw/lidar'

def fetch(layer, e0, n0):
    path = f'{RAW}/{layer}_{e0}_{n0}.tif'
    if not os.path.exists(path):
        svc, cov = LAYERS[layer]
        url = (f'https://environment.data.gov.uk/spatialdata/{svc}/wcs?service=WCS&version=2.0.1&request=GetCoverage'
               f'&coverageId={cov}&format=image/tiff&subset=E({e0},{e0 + TILE})&subset=N({n0},{n0 + TILE})')
        for attempt in range(4):
            try:
                with urllib.request.urlopen(url, timeout=180) as r: data = r.read()
                if data[:2] in (b'II', b'MM'): open(path, 'wb').write(data); break
                print('not a tiff', layer, e0, n0, data[:200])
            except Exception as ex: print('retry', layer, e0, n0, ex)
    return tifffile.imread(path).astype(np.float32)

def mosaic(layer):
    W, H = E1 - E0, N1 - N0
    out = np.full((H, W), np.nan, np.float32)
    for e in range(E0, E1, TILE):
        for n in range(N0, N1, TILE):
            a = fetch(layer, e, n)
            a[(a < -100) | (a > 1000)] = np.nan            # nodata
            h, w = a.shape
            r0 = N1 - (n + TILE)                            # row 0 is the northern edge
            out[r0:r0 + h, e - E0:e - E0 + w] = a[:min(h, H - r0), :min(w, W - (e - E0))]
            print(layer, e, n, 'ok', np.nanmin(a), np.nanmax(a))
    # fill gaps from neighbours
    for _ in range(30):
        m = np.isnan(out)
        if not m.any(): break
        p = np.pad(out, 1, mode='edge'); s = np.zeros_like(out); c = np.zeros_like(out)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                v = p[1 + dy:1 + dy + out.shape[0], 1 + dx:1 + dx + out.shape[1]]; ok = ~np.isnan(v)
                s[ok] += v[ok]; c[ok] += 1
        out[m & (c > 0)] = (s / np.maximum(c, 1))[m & (c > 0)]
    return out

def sampler(grid):
    def f(E, N):
        x = np.clip(E - E0 - 0.5, 0, grid.shape[1] - 1.001); y = np.clip(N1 - N - 0.5, 0, grid.shape[0] - 1.001)
        x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = x - x0; fy = y - y0
        return (grid[y0, x0] * (1 - fx) * (1 - fy) + grid[y0, x0 + 1] * fx * (1 - fy) + grid[y0 + 1, x0] * (1 - fx) * fy + grid[y0 + 1, x0 + 1] * fx * fy)
    return f

def main():
    os.makedirs(RAW, exist_ok=True)
    dtm, dsm = mosaic('dtm'), mosaic('dsm')
    D = json.load(open('public/camberwell.json'))
    LAT0, LON0 = D['origin']; KX = math.cos(math.radians(LAT0)) * 111320; KZ = 110574
    to_bng = Transformer.from_crs('EPSG:4326', 'EPSG:27700', always_xy=True)
    def game_to_bng(x, z): return to_bng.transform(LON0 + np.asarray(x) / KX, LAT0 - np.asarray(z) / KZ)
    sdtm, sdsm = sampler(dtm), sampler(dsm)
    # terrain grid in game coordinates (2 m), heights relative to the ground at the origin
    X0, X1, Z0, Z1, S = -900, 700, -700, 1580, 2.0
    xs = np.arange(X0, X1 + S, S); zs = np.arange(Z0, Z1 + S, S)
    GX, GZ = np.meshgrid(xs, zs)
    E, N = game_to_bng(GX.ravel(), GZ.ravel())
    H = sdtm(E, N).reshape(GX.shape)
    E00, N00 = game_to_bng(0, 0); ref = float(sdtm(np.array([E00]), np.array([N00]))[0])
    rel = H - ref
    import base64
    data = base64.b64encode(np.round(rel * 10).astype('<i2').tobytes()).decode()
    json.dump({ 'x0': X0, 'z0': Z0, 'step': S, 'nx': len(xs), 'nz': len(zs), 'ref': round(ref, 2), 'scale': 0.1,
                'source': 'Environment Agency LiDAR Composite DTM/DSM 1m, Open Government Licence v3', 'data': data },
              open('public/terrain.json', 'w'), separators=(',', ':'))
    print('terrain', rel.shape, 'min', rel.min(), 'max', rel.max(), 'ref AOD', ref)
    # building heights: DSM - DTM sampled on a 1 m lattice inside each footprint
    nb = 0
    for b in D['buildings']:
        f = b[3]; P = np.array(f, dtype=np.float64).reshape(-1, 2)
        minx, minz = P.min(0); maxx, maxz = P.max(0)
        gx, gz = np.meshgrid(np.arange(minx + 0.5, maxx, 1.0), np.arange(minz + 0.5, maxz, 1.0))
        px, pz = gx.ravel(), gz.ravel()
        if len(px) == 0: px, pz = np.array([P[:, 0].mean()]), np.array([P[:, 1].mean()])
        # point-in-polygon (even-odd)
        inside = np.zeros(len(px), bool); j = len(P) - 1
        for i in range(len(P)):
            xi, zi, xj, zj = P[i, 0], P[i, 1], P[j, 0], P[j, 1]
            cond = ((zi > pz) != (zj > pz)) & (px < (xj - xi) * (pz - zi) / ((zj - zi) + 1e-12) + xi)
            inside ^= cond; j = i
        if inside.sum() < 2: inside[:] = True
        e, n = game_to_bng(px[inside], pz[inside])
        nd = sdsm(e, n) - sdtm(e, n)
        top, mid = float(np.percentile(nd, 95)), float(np.percentile(nd, 50))
        while len(b) < 6: b.append(-1)
        b[6:] = [round(top, 1), round(mid, 1)]
        nb += 1
    D['lidar'] = 'Environment Agency LiDAR Composite 1m (OGL v3)'
    json.dump(D, open('public/camberwell.json', 'w'), separators=(',', ':'))
    tops = [b[6] for b in D['buildings']]
    print('buildings measured', nb, 'median top', np.median(tops), 'max', max(tops))

if __name__ == '__main__': main()
