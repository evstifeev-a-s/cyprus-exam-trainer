"""Build cyprus-map.json: outline, 6 districts, buffer zone, occupied-area line, bases (SVG paths)."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import shapely
from shapely.geometry import shape, Point, Polygon, MultiPolygon, LineString, MultiLineString
from shapely.ops import unary_union, linemerge, polylabel
import common, osmxml

RAW = common.RAW
TOL = float(os.environ.get('TOL', '0.6'))      # coverage simplification tolerance, px
LTOL = float(os.environ.get('LTOL', '0.4'))    # line simplification tolerance, px

DIST = {
    'Nicosia': ('lefkosia', 'Λευκωσία', 'Никосия'),
    'Limassol': ('lemesos', 'Λεμεσός', 'Лимасол'),
    'Larnaca': ('larnaka', 'Λάρνακα', 'Ларнака'),
    'Paphos': ('pafos', 'Πάφος', 'Пафос'),
    'Famagusta': ('ammochostos', 'Αμμόχωστος', 'Фамагуста'),
    'Kyrenia': ('keryneia', 'Κερύνεια', 'Кирения'),
}
ORDER = ['lefkosia', 'lemesos', 'larnaka', 'pafos', 'ammochostos', 'keryneia']
CUR = {'larnaka': 2087229, 'ammochostos': 3264447, 'lefkosia': 3264382, 'lemesos': 2087230, 'pafos': 3263729}


def to_px(g):
    return shapely.transform(g, lambda c: np.column_stack([(c[:, 0] - common.LON0) * common.COSPHI * common.K,
                                                            (common.LAT0 - c[:, 1]) * common.K]))


def parts(g):
    return list(getattr(g, 'geoms', [g]))


def clean_poly(g, min_area=4.0, min_hole=4.0):
    out = []
    for p in parts(g):
        if p.geom_type != 'Polygon' or p.area < min_area:
            continue
        holes = [h for h in p.interiors if Polygon(h).area >= min_hole]
        out.append(Polygon(p.exterior, holes))
    return MultiPolygon(out) if len(out) > 1 else out[0]


def fmt(v):
    s = ('%.1f' % v).rstrip('0').rstrip('.')
    if s == '-0':
        s = '0'
    if s.startswith('0.'):
        s = s[1:]
    elif s.startswith('-0.'):
        s = '-' + s[2:]
    return s


def ring_d(coords, close=True):
    pts = [(round(x, 1), round(y, 1)) for x, y in coords]
    if close and pts[0] == pts[-1]:
        pts = pts[:-1]
    # drop consecutive duplicates after rounding
    q = [pts[0]]
    for p in pts[1:]:
        if p != q[-1]:
            q.append(p)
    out = ['M%s %s' % (fmt(q[0][0]), fmt(q[0][1]))]
    rel = []
    for (x0, y0), (x1, y1) in zip(q, q[1:]):
        dx, dy = round(x1 - x0, 1), round(y1 - y0, 1)
        a, b = fmt(dx), fmt(dy)
        rel.append(a + ('' if b.startswith('-') else ' ') + b)
    s = out[0] + ('l' + ' '.join(rel) if rel else '')
    # compact: a space before a negative number is unnecessary
    s = s.replace(' -', '-')
    return s + ('z' if close else '')


def poly_d(g):
    d = []
    for p in parts(g):
        d.append(ring_d(p.exterior.coords))
        for h in p.interiors:
            d.append(ring_d(h.coords))
    return ''.join(d)


def line_d(g):
    return ''.join(ring_d(l.coords, close=False) for l in parts(g))


def main():
    gb = json.load(open(os.path.join(RAW, 'gb_cyp_adm1.geojson')))
    gbd = {}
    for f in gb['features']:
        gbd[DIST[f['properties']['shapeName']][0]] = shape(f['geometry']).buffer(0)
    # current OSM (2026) districts of the free area; they include the UN buffer zone
    cur = {}
    for i, rid in CUR.items():
        _, g = osmxml.polygon(os.path.join(RAW, 'osm_rel_%d.xml' % rid), rid)
        cur[i] = g.buffer(0)
    _, akr = osmxml.polygon(os.path.join(RAW, 'osm_rel_3267302.xml'), 3267302)
    _, dhe = osmxml.polygon(os.path.join(RAW, 'osm_rel_3267303.xml'), 3267303)
    _, bz = osmxml.polygon(os.path.join(RAW, 'osm_rel_3263909.xml'), 3263909)
    akr, dhe = akr.buffer(0), dhe.buffer(0)
    # bases first; free-area districts minus bases (no overlaps)
    sba = {'akrotiri': akr, 'dhekelia': dhe.difference(akr)}
    for i in cur:
        cur[i] = cur[i].difference(akr).difference(dhe)
    south = unary_union(list(cur.values()) + [akr, dhe])
    print('buffer zone outside free districts: %.3f km2' % (bz.difference(south).area * 111.32**2 * 0.818))
    # occupied area: geoBoundaries (de jure districts) minus the free area and bases
    north = unary_union(list(gbd.values())).difference(south)
    north = north.buffer(-0.0006, join_style='mitre').buffer(0.0006, join_style='mitre').intersection(
        unary_union(list(gbd.values())).difference(south))
    north = unary_union([p for p in parts(north) if p.area * 111.32**2 * 0.818 > 0.3])
    dist = {}
    for i in ORDER:
        pieces = [gbd[i].intersection(north)]
        if i in cur:
            pieces.append(cur[i])
        dist[i] = unary_union(pieces).buffer(0)
    # gaps: land that is neither a free district, a base nor geoBoundaries land (the 2017 base outline was larger);
    # give each gap to the neighbouring district with the longest shared edge, and to the occupied area if it borders it
    free_u = unary_union(list(cur.values()))
    U0 = unary_union(list(dist.values()) + list(sba.values()))
    for p in parts(U0):
        for h in p.interiors:
            hp = Polygon(h)
            best = max(ORDER, key=lambda i: hp.boundary.intersection(dist[i].buffer(1e-6)).length)
            dist[best] = unary_union([dist[best], hp]).buffer(0)
            sn = hp.boundary.intersection(north.buffer(1e-6)).length
            sf = hp.boundary.intersection(free_u.buffer(1e-6)).length
            if sn > 0 and sn >= sf:
                north = unary_union([north, hp]).buffer(0)
            print('gap %.2f km2 at %.4f %.4f -> %s%s' % (hp.area * 111.32**2 * 0.818, hp.centroid.y, hp.centroid.x, best,
                                                        ' (occupied)' if sn > 0 and sn >= sf else ''))
    full = unary_union(list(dist.values()) + list(sba.values())).buffer(0)
    occ = north
    occ_line = linemerge(occ.boundary.difference(full.boundary.buffer(0.0015)))
    occ_line = MultiLineString([l for l in parts(occ_line) if l.length > 0.003])
    # occupied area in sea-extended form, to be clipped by the simplified outline
    occ_px = shapely.make_valid(to_px(occ)).buffer(0)
    # project and simplify districts + bases as one coverage (shared edges stay shared)
    ids = ORDER + ['akrotiri', 'dhekelia']
    geoms = [to_px(dist[i]) for i in ORDER] + [to_px(sba['akrotiri']), to_px(sba['dhekelia'])]
    print('coverage valid before:', shapely.coverage_is_valid(geoms))
    simp = shapely.coverage_simplify(geoms, TOL, simplify_boundary=True)
    simp = [clean_poly(g) for g in simp]
    cov = dict(zip(ids, simp))
    outline = clean_poly(unary_union(simp).buffer(0), min_area=4, min_hole=50)
    island_px = shapely.make_valid(to_px(full)).buffer(0)
    occ_draw = outline.intersection(unary_union([occ_px, occ_px.buffer(15).difference(island_px)])).buffer(0)
    occ_draw = clean_poly(occ_draw.simplify(0.2), min_area=4, min_hole=4)
    bz_px = clean_poly(to_px(bz.intersection(full)).simplify(LTOL), min_area=1, min_hole=1)
    line_px = to_px(occ_line).simplify(LTOL)
    minx, miny, maxx, maxy = outline.bounds
    H = int(math.ceil(maxy + 26))
    districts = []
    for i in ORDER:
        g = cov[i]
        main_part = max(parts(g), key=lambda p: p.area)
        lp = polylabel(main_part, tolerance=0.5)
        name = [v for v in DIST.values() if v[0] == i][0]
        districts.append({'id': i, 'el': name[1], 'ru': name[2], 'd': poly_d(g),
                          'labelX': round(lp.x, 1), 'labelY': round(lp.y, 1)})
    bases = []
    for bid, el, ru in (('akrotiri', 'Βάση Ακρωτηρίου', 'британская база Акротири'),
                        ('dhekelia', 'Βάση Δεκέλειας', 'британская база Декелия')):
        g = cov[bid]
        main_part = max(parts(g), key=lambda p: p.area)
        lp = polylabel(main_part, tolerance=0.5)
        bases.append({'id': bid, 'el': el, 'ru': ru, 'd': poly_d(g), 'cx': round(lp.x, 1), 'cy': round(lp.y, 1)})
    out = {
        'viewBox': '0 0 1000 %d' % H,
        'k': common.K,
        'formula': {
            'text': 'x = (lon - 32.25) * cos(35.1°) * k;  y = (35.75 - lat) * k;  k = 500 (cos(35.1°) = 0.818151)',
            'js': 'function project(lat, lon) { return [(lon - 32.25) * 0.818151 * 500, (35.75 - lat) * 500]; }',
            'lon0': common.LON0, 'lat0': common.LAT0, 'phi': common.PHI, 'cosphi': round(common.COSPHI, 6),
        },
        'outline': poly_d(outline),
        'districts': districts,
        'line': line_d(line_px),
        'lineNote': 'граница оккупированной части: северный край буферной зоны ООН (линия турецких войск) и участки границы базы Декелия, '
                    'смежные с оккупированной частью; включает анклав Коккина',
        'bufferZone': poly_d(bz_px),
        'occupied': poly_d(occ_draw),
        'bases': bases,
        'source': 'Районы в свободной части, буферная зона ООН и британские базы: OpenStreetMap, выгрузка 2026-11-21 '
                  '(отношения районов 3264382, 2087230, 2087229, 3263729, 3264447; буферная зона 3263909; базы 3267302, 3267303). '
                  'Районы в оккупированной части (по закону Республики Кипр, целиком): geoBoundaries CYP ADM1 (gbOpen, сборка 9469f09; '
                  'данные OpenStreetMap/Wambacher, 2017–2023). Линия = граница оккупированной части, вычислена как край свободных районов и баз.',
        'license': 'ODbL 1.0 (Open Database License): © участники OpenStreetMap; geoBoundaries (CC BY 4.0) распространяет этот слой под ODbL',
        'attribution': 'Карта: © участники OpenStreetMap (ODbL), geoBoundaries',
    }
    path = os.path.join(common.MAP, 'cyprus-map.json')
    json.dump(out, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
    sz = os.path.getsize(path)
    print('written', path, sz, 'bytes; viewBox', out['viewBox'], 'outline bounds', [round(v, 1) for v in outline.bounds])
    for k in ('outline', 'line', 'bufferZone', 'occupied'):
        print(' ', k, len(out[k]))
    for d in districts:
        print(' ', d['id'], len(d['d']), d['labelX'], d['labelY'])
    for b in bases:
        print(' ', b['id'], len(b['d']), b['cx'], b['cy'])
    # keep unsimplified lon/lat geometry for point checks
    from shapely import to_wkb
    import pickle
    pickle.dump({'dist': dist, 'sba': sba, 'bz': bz, 'occ': occ, 'full': full,
                 'cov_px': cov, 'outline_px': outline, 'bz_px': bz_px, 'line_px': line_px},
                open(os.path.join(common.MAP, 'scripts', 'geom.pkl'), 'wb'))


if __name__ == '__main__':
    main()
