import sys
sys.path.insert(0, sys.argv[1])
import osmxml
from shapely.geometry import Point
raw = sys.argv[2]
_, bz = osmxml.polygon(f'{raw}/osm_rel_3263909.xml', 3263909)
_, L = osmxml.lines(f'{raw}/osm_rel_13562321.xml', 13562321)
_, dh = osmxml.polygon(f'{raw}/osm_rel_3267303.xml', 3267303)
b = bz.boundary
for seg in L.geoms:
    n = len(seg.coords); on = 0; north = south = 0
    for t in [i / 50 for i in range(1, 50)]:
        p = seg.interpolate(t, normalized=True)
        d = b.distance(p) * 111000
        if d < 20:
            on += 1
            pn = Point(p.x, p.y + 0.002); ps = Point(p.x, p.y - 0.002)
            north += bz.contains(pn); south += bz.contains(ps)
        else:
            pass
    inside = sum(bz.contains(seg.interpolate(t, normalized=True)) for t in [i/50 for i in range(1,50)])
    print('seg len %.1f km: on boundary %d/49, bz to north %d, to south %d, inside bz %d' % (seg.length*100, on, north, south, inside))
# polygon parts
for p in bz.geoms:
    print('bz part', p.bounds, 'touches dhekelia', p.distance(dh)*111000)
