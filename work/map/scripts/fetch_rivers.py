"""River lines from OSM via Nominatim (all ways with the river's name), middle point of the longest merged line.
Writes scripts/rivers.json: el -> {lat, lon, len_km, src}."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapely.geometry import shape, box, Point
from shapely.ops import linemerge, unary_union
import fetch_nominatim as N

# el name -> (query variants, bbox lon0, lat0, lon1, lat1 that the river must lie in)
RIVERS = {
    'Γιαλιάς': (['Γιαλιάς', 'Yialias', 'Gialias'], (33.2, 34.85, 34.0, 35.25)),
    'Κούρης': (['Κούρης', 'Kouris', 'Ποταμός Κούρης', 'Kouris River', 'Kouris river'], (32.75, 34.6, 33.05, 34.98)),
    'Πεδιαίος': (['Πεδιαίος', 'Pedieos', 'Pediaios', 'Kanlıdere'], (33.0, 34.9, 34.0, 35.25)),
    'Σερράχης': (['Σερράχης', 'Serrachis', 'Serrakhis'], (32.8, 34.95, 33.2, 35.25)),
    'Έζουσα': (['Έζουσα', 'Ezousa'], (32.35, 34.7, 32.75, 35.0)),
    'Διάριζος': (['Διάριζος', 'Diarizos'], (32.45, 34.65, 32.85, 34.95)),
    'Καργώτης': (['Καρκώτης', 'Καργώτης', 'Karkotis', 'Karyotis'], (32.8, 34.9, 33.05, 35.25)),
    'Ξερός Ποταμός': (['Ξερός', 'Xeros', 'Ξερός Ποταμός'], (32.4, 34.65, 32.85, 34.95)),
    'Οβγός': (['Οβγός', 'Ovgos'], (32.85, 35.05, 33.35, 35.25)),
    'Βασιλικός': (['Βασιλικός', 'Vasilikos'], (33.15, 34.7, 33.4, 34.95)),
    'Γαρύλλης': (['Γαρύλλης', 'Garyllis'], (32.9, 34.65, 33.1, 34.9)),
    'Κρυός': (['Κρυός', 'Kryos'], (32.75, 34.65, 33.0, 34.95)),
    'Λιμνάτης': (['Λιμνάτης', 'Limnatis'], (32.9, 34.65, 33.2, 34.9)),
    'Πεντάσχοινος': (['Πεντάσχοινος', 'Pentaschoinos'], (33.2, 34.7, 33.45, 34.95)),
    'Ποταμός Γερμασόγειας': (['Ποταμός Γερμασόγειας', 'Γερμασόγεια', 'Germasogeia'], (32.95, 34.68, 33.2, 34.9)),
    'Ποταμός Χρυσοχούς (Σταυρός της Ψώκας)': (['Χρυσοχού', 'Ποταμός Χρυσοχούς', 'Chrysochou', 'Σταυρός της Ψώκας'], (32.35, 34.9, 32.7, 35.1)),
    'Σέτραχος (ποταμός της Μαραθάσας)': (['Σέτραχος', 'Setrachos'], (32.75, 34.9, 32.95, 35.2)),
    'Τρέμιθος': (['Τρέμιθος', 'Tremithos'], (33.3, 34.8, 33.65, 35.05)),
}


def main():
    out = {}
    for el, (variants, bb) in RIVERS.items():
        B = box(*bb)
        segs, ids = [], []
        for q in variants:
            res = N.query(q, polygon=True, extra={'limit': 40}) or []
            for r in res:
                if r.get('category') != 'waterway' or 'geojson' not in r:
                    continue
                g = shape(r['geojson'])
                if g.geom_type not in ('LineString', 'MultiLineString') or not B.contains(g.centroid):
                    continue
                key = (r['osm_type'], r['osm_id'])
                if key in ids:
                    continue
                ids.append(key)
                segs.append(g)
        if not segs:
            print('!!', el, 'nothing')
            continue
        U = unary_union(segs)
        lines = list(getattr(U, 'geoms', [U]))
        try:
            m = linemerge(U) if U.geom_type == 'MultiLineString' else U
            lines = list(getattr(m, 'geoms', [m]))
        except ValueError:
            pass
        ends = [Point(l.coords[0]) for l in lines] + [Point(l.coords[-1]) for l in lines]
        a, b = max(((p, q) for i, p in enumerate(ends) for q in ends[i + 1:]), key=lambda pq: pq[0].distance(pq[1]))
        target = Point((a.x + b.x) / 2, (a.y + b.y) / 2)
        from shapely.ops import nearest_points
        mid = nearest_points(U, target)[0]
        tot = sum(l.length for l in lines) * 100
        best = max(lines, key=lambda l: l.length)
        out[el] = {'lat': round(mid.y, 5), 'lon': round(mid.x, 5), 'len_km': round(tot, 1),
                   'src': 'OSM waterway (%d ways: %s), point on the river nearest to the middle between its two far ends' % (
                       len(ids), ', '.join('%s/%s' % k for k in ids[:3]) + (' …' if len(ids) > 3 else ''))}
        print('%-40s ways=%2d longest=%.1f km total=%.1f km ends %.3f,%.3f - %.3f,%.3f mid=%.4f,%.4f' % (el, len(ids), best.length * 100, tot, a.y, a.x, b.y, b.x, mid.y, mid.x))
    json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rivers.json'), 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
