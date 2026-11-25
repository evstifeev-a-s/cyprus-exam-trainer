"""Print Nominatim results for queries given one per line on stdin. Prefix 'P:' to request geometry."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fetch_nominatim as N
from shapely.geometry import shape
for line in sys.stdin:
    q = line.strip()
    if not q:
        continue
    poly = q.startswith('P:')
    q = q[2:] if poly else q
    res = N.query(q, polygon=poly) or []
    print('==', q, len(res))
    for r in res[:5]:
        extra = ''
        if poly and 'geojson' in r:
            g = shape(r['geojson']); extra = ' geom=%s len=%.1fkm' % (g.geom_type, g.length * 100)
        print('   %.5f %.5f %s/%s %s=%s | %s%s' % (float(r['lat']), float(r['lon']), r['osm_type'], r['osm_id'], r['category'], r['type'], r['display_name'][:90], extra))
