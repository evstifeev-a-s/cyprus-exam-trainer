import sys, math
sys.path.insert(0, sys.argv[1])
import osmxml
raw = sys.argv[2]
def km2(g): return g.area * 111.32**2 * math.cos(math.radians(35.1))
for rid in (3267302, 3267303, 3263909):
    tags, g = osmxml.polygon(f'{raw}/osm_rel_{rid}.xml', rid)
    print(rid, tags.get('name'), g.geom_type, len(getattr(g, 'geoms', [g])), 'area %.1f' % km2(g), g.bounds, g.is_valid)
    for p in getattr(g, 'geoms', [g]):
        print('   part %.2f km2, holes %d' % (km2(p), len(p.interiors)))
    t, o, i, other = osmxml.relation_geom(f'{raw}/osm_rel_{rid}.xml', rid)
    print('   ways outer', len(o), 'inner', len(i), 'other', len(other))
tags, L = osmxml.lines(f'{raw}/osm_rel_13562321.xml', 13562321)
print(13562321, tags, L.geom_type, len(getattr(L, 'geoms', [L])), L.bounds, 'len km %.1f' % (L.length*100))
for l in getattr(L, 'geoms', [L]):
    print('   seg', len(l.coords), l.coords[0], l.coords[-1], '%.1f km' % (l.length*100))
