import sys, json, math
sys.path.insert(0, sys.argv[1])
import osmxml
from shapely.geometry import shape, Point
from shapely.ops import unary_union
import shapely
raw = sys.argv[2]
def km2(g): return g.area * 111.32**2 * math.cos(math.radians(35.1))
d = json.load(open(f'{raw}/gb_cyp_adm1.geojson'))
dist = {f['properties']['shapeName']: shape(f['geometry']) for f in d['features']}
U = unary_union(list(dist.values()))
print('districts coverage valid:', shapely.coverage_is_valid(list(dist.values())))
for rid in (3267302, 3267303):
    _, s = osmxml.polygon(f'{raw}/osm_rel_{rid}.xml', rid)
    ov = s.intersection(U)
    print(rid, 'overlap with districts km2 %.3f' % km2(ov), 'sba area %.2f' % km2(s))
    full = unary_union([U, s])
    # gaps: holes in union near the SBA
    holes = [shapely.Polygon(i) for p in getattr(full, 'geoms', [full]) for i in p.interiors]
    print('   holes after union:', len(holes), ['%.4f' % km2(h) for h in holes][:10])
    # boundary match: fraction of SBA boundary within 5 m of district boundary
    sb = s.boundary
    n = 400; near = 0
    for i in range(n):
        p = sb.interpolate(i / n, normalized=True)
        if U.boundary.distance(p) * 111000 < 5: near += 1
    print('   SBA boundary within 5 m of district boundary: %d/%d' % (near, n))
