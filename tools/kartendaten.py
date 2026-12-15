# Baut daten/welt.json und daten/flughaefen.json aus den Rohdaten (Natural Earth 50m, OurAirports). Beide gemeinfrei.
import json, csv, sys
ROH, ZIEL = sys.argv[1], sys.argv[2]
TOL = 0.06

def dp(pts, tol):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; dmax, idx = 0, 0
    ax, ay = a; bx, by = b; dx, dy = bx-ax, by-ay; n = (dx*dx+dy*dy) ** .5
    for i in range(1, len(pts)-1):
        px, py = pts[i]
        d = abs(dy*px - dx*py + bx*ay - by*ax)/n if n else ((px-ax)**2+(py-ay)**2) ** .5
        if d > dmax: dmax, idx = d, i
    if dmax > tol: return dp(pts[:idx+1], tol)[:-1] + dp(pts[idx:], tol)
    return [a, b]

def ring(r):
    s = dp(r, TOL)
    if len(s) < 4: s = r if len(r) <= 8 else r[::max(1, len(r)//6)] + [r[0]]
    out = []
    for x, y in s:
        q = (round(x*100), round(y*100))
        if not out or out[-1] != q: out.extend(q) if False else out.append(q)
    return [v for p in out for v in p]

g = json.load(open(ROH + '/welt.geojson', encoding='utf-8'))
laender = {}
for f in g['features']:
    p = f['properties']
    cid = p['ISO_A2_EH'] if p['ISO_A2_EH'] not in ('-99', None) else p['ADM0_A3']
    name = p.get('NAME_DE') or p['NAME']
    geo = f['geometry']
    polys = geo['coordinates'] if geo['type'] == 'MultiPolygon' else [geo['coordinates']]
    e = laender.setdefault(cid, {'id': cid, 'name': name, 'r': []})
    if p['ISO_A2_EH'] == cid and p.get('NAME_DE'): e['name'] = p['NAME_DE'] if len(e['r']) == 0 else e['name']
    for poly in polys:
        e['r'].append(ring(poly[0]))   # nur Außenrand, Löcher (Seen) weglassen
json.dump({'quelle': 'Natural Earth 1:50m (gemeinfrei), vereinfacht. Koordinaten x100: lon,lat,lon,lat…', 'laender': list(laender.values())},
          open(ZIEL + '/welt.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

namen = {l['id']: l['name'] for l in laender.values()}
fl = []
for a in csv.DictReader(open(ROH + '/airports.csv', encoding='utf-8')):
    if not a['iata_code'] or a['scheduled_service'] != 'yes': continue
    if a['type'] not in ('large_airport', 'medium_airport', 'small_airport', 'seaplane_base'): continue
    fl.append([a['iata_code'], a['name'], a['municipality'], a['iso_country'], round(float(a['latitude_deg']), 3), round(float(a['longitude_deg']), 3), 2 if a['type'] == 'large_airport' else 1 if a['type'] == 'medium_airport' else 0])
json.dump({'quelle': 'OurAirports (gemeinfrei). [IATA, Name, Stadt, Land, Breite, Länge, Größe 2/1/0]', 'laenderNamen': namen, 'flughaefen': fl},
          open(ZIEL + '/flughaefen.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(laender), 'Länder', len(fl), 'Flughäfen')
