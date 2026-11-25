import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import osmxml, common
from shapely.geometry import shape
RAW = common.RAW
def km2(g): return g.area * 111.32**2 * math.cos(math.radians(35.1))
gb = json.load(open(os.path.join(RAW, 'gb_cyp_adm1.geojson')))
names = {'Nicosia': 'lefkosia', 'Limassol': 'lemesos', 'Larnaca': 'larnaka', 'Paphos': 'pafos', 'Famagusta': 'ammochostos', 'Kyrenia': 'keryneia'}
G = {names[f['properties']['shapeName']]: shape(f['geometry']).buffer(0) for f in gb['features']}
cur = {'larnaka': 2087229, 'ammochostos': 3264447, 'lefkosia': 3264382, 'lemesos': 2087230, 'pafos': 3263729}
C = {}
for k, rid in cur.items():
    tags, g = osmxml.polygon(os.path.join(RAW, f'osm_rel_{rid}.xml'), rid)
    C[k] = g.buffer(0)
    print(k, tags.get('name'), tags.get('admin_level'), 'area %.0f' % km2(C[k]), 'valid', g.is_valid)
for k, c in C.items():
    for j, g in G.items():
        a = km2(c.intersection(g))
        if a > 0.5:
            print('  current %-12s ∩ gb %-12s = %7.1f km2' % (k, j, a))
from shapely.geometry import Point
_, dhe = osmxml.polygon(os.path.join(RAW, 'osm_rel_3267303.xml'), 3267303)
for nm, lat, lon in [('Xylofagou', 34.9767, 33.8496), ('Ormideia', 34.9918, 33.7772), ('Xylotymbou', 34.99, 33.74), ('CapePyla', 34.943, 33.857), ('Avgorou', 35.035, 33.85), ('Achna old', 35.05, 33.80)]:
    p = Point(lon, lat)
    print(nm, 'current:', [k for k, c in C.items() if c.contains(p)], 'gb:', [k for k, g in G.items() if g.contains(p)], 'dhekelia:', dhe.contains(p),
          'nearest current', min(C, key=lambda k: C[k].distance(p)), round(min(c.distance(p) for c in C.values())*111, 2))
# where does current larnaka extend east of 33.75?
from shapely.geometry import box
east = C['larnaka'].intersection(box(33.75, 34.9, 34.1, 35.1))
print('current larnaka east of 33.75: %.1f km2' % km2(east), east.bounds)
gbF = G['ammochostos'].intersection(box(33.75, 34.9, 33.95, 35.0))
print('gb famagusta in xylofagou box: %.1f km2' % km2(gbF), gbF.bounds)
print('gb larnaka in box: %.1f' % km2(G['larnaka'].intersection(box(33.75, 34.9, 33.95, 35.0))))
