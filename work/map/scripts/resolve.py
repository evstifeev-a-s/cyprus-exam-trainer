"""Resolve coordinates for every place (Wikipedia/Wikidata/OSM + reviewed overrides), verify, write places.json."""
import json, math, os, pickle, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shapely
from shapely.geometry import Point
from shapely.ops import nearest_points
import common, places_spec as S, fetch_nominatim as N
import overrides as O

RAW = common.RAW
en = json.load(open(os.path.join(RAW, 'wiki_en.json')))
el = json.load(open(os.path.join(RAW, 'wiki_el.json')))
wd = json.load(open(os.path.join(RAW, 'wikidata.json')))
RIV = json.load(open(os.path.join(common.HERE, 'rivers.json')))
# geom.pkl is written by our own build_map.py from parsed GeoJSON/XML (not downloaded), so unpickling is safe.
G = pickle.load(open(os.path.join(common.HERE, 'geom.pkl'), 'rb'))
MAPJ = json.load(open(os.path.join(common.MAP, 'cyprus-map.json')))
OUT_PX = G['outline_px']
A = 'приблизительно'


def km(a, b):
    (la1, lo1), (la2, lo2) = a, b
    return math.hypot((la1 - la2) * 111.2, (lo1 - lo2) * 111.2 * math.cos(math.radians(35)))


def wiki_coord(p):
    for t in p.get('w', []):
        v = en.get(t)
        if v and v['coord']:
            return v['coord'], 'enwiki:' + v['title'] + (' (' + v['qid'] + ')' if v.get('qid') else '')
        if v and v.get('qid') and wd.get(v['qid'], {}).get('coord'):
            return wd[v['qid']]['coord'], 'wikidata:' + v['qid']
    return None, None


def elwiki_coord(p):
    v = el.get(common.clean_el(p['el']))
    if v and v['coord']:
        return v['coord'], 'elwiki:' + v['title']
    if v and v.get('qid') and wd.get(v['qid'], {}).get('coord'):
        return wd[v['qid']]['coord'], 'wikidata:' + v['qid'] + ' (elwiki ' + v['title'] + ')'
    return None, None


def nomi(p):
    q = p.get('q') or common.clean_el(p['el'])
    polygon = p.get('m') == 'river' or p['cat'] in ('forest', 'lake', 'bay', 'region')
    return N.query(q, polygon=polygon) or []


def district_of(lat, lon):
    pt = Point(lon, lat)
    for i, g in G['dist'].items():
        if g.contains(pt):
            return i, 0.0
    best = min(G['dist'], key=lambda i: G['dist'][i].distance(pt))
    return best, G['dist'][best].distance(pt) * 111.2


def zone_of(lat, lon):
    pt = Point(lon, lat)
    for b, g in G['sba'].items():
        if g.buffer(0.0003).contains(pt):
            return 'base'
    if G['bz'].contains(pt):
        return 'buffer'
    if G['occ'].buffer(0.0003).contains(pt):
        return 'occupied'
    if G['full'].buffer(0.002).contains(pt):
        return 'free'
    return 'sea'


GR = dict(zip('αβγδεζηθικλμνξοπρσςτυφχψω', ['a', 'v', 'g', 'd', 'e', 'z', 'i', 'th', 'i', 'k', 'l', 'm', 'n', 'x', 'o', 'p', 'r',
                                             's', 's', 't', 'y', 'f', 'ch', 'ps', 'o']))


def slug(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(ch for ch in s if unicodedata.category(ch) != 'Mn')
    s = ''.join(GR.get(ch, ch) for ch in s)
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def resolve_one(p, done):
    elname, mode = p['el'], p.get('m')
    wc, ws = wiki_coord(p)
    note = []
    if elname in O.COORD:
        c, src = O.COORD[elname]
        if c is None:
            lm = [x for x in done if x['el'] == O.LANDMARK[elname]][0]
            c = (lm['lat'], lm['lon'])
        return c, src, note
    if mode == 'district':
        dd = [d for d in MAPJ['districts'] if d['id'] == p['d']][0]
        lon, lat = common.unproj(dd['labelX'], dd['labelY'])
        return (lat, lon), 'центр района: точка внутри полигона района, дальше всего от границ (cyprus-map.json labelX/labelY)', note
    if mode == 'base':
        bid = 'akrotiri' if 'Ακρωτ' in elname else 'dhekelia'
        b = [b for b in MAPJ['bases'] if b['id'] == bid][0]
        lon, lat = common.unproj(b['cx'], b['cy'])
        return (lat, lon), 'центр базы: точка внутри полигона базы, дальше всего от границ (OSM relation %s)' % (
            '3267302' if bid == 'akrotiri' else '3267303'), note
    if mode == 'manual':
        lat, lon = S.MANUAL[elname]
        return (lat, lon), 'вручную: середина объекта на гребне' + (' (точка Wikipedia %s: %.3f, %.3f)' % (ws, wc[0], wc[1]) if wc else ''), note
    if mode == 'centroid':
        if p['of'] == 'KOUMANDARIA':
            pts = list(O.KOUMANDARIA_PTS) + [(x['lat'], x['lon']) for x in done if x['el'] in ('Λάνεια', 'Μονάγρι')]
            src = 'центр %d деревень Коммандарии (OSM/Wikipedia)' % len(pts)
        else:
            pts = [(x['lat'], x['lon']) for x in done if x['el'] in p['of']]
            assert len(pts) == len(p['of']), p['of']
            src = 'центр входящих деревень: ' + ', '.join(p['of'])
        return (sum(a for a, b in pts) / len(pts), sum(b for a, b in pts) / len(pts)), src, note
    if mode == 'river':
        r = RIV.get(elname)
        if r:
            src = r['src']
            if elname in ('Σερράχης', 'Πεντάσχοινος', 'Ποταμός Χρυσοχούς (Σταυρός της Ψώκας)'):
                src = A + ': ' + src + ' — в OSM найдена только часть русла'
            return (r['lat'], r['lon']), src, note
        return None, None, ['river line not found']
    res = nomi(p)
    nc = nsrc = None
    if res:
        r0 = res[0]
        nc = (float(r0['lat']), float(r0['lon']))
        nsrc = 'osm:%s/%s (%s=%s)' % (r0['osm_type'], r0['osm_id'], r0.get('category'), r0.get('type'))
    if wc and p['t'] in ('city', 'village'):
        # settlements: the OSM place node is more precise than the (often rounded) Wikipedia coordinate
        for r in res[:3]:
            c = (float(r['lat']), float(r['lon']))
            if r.get('category') == 'place' and r.get('type') in ('city', 'town', 'village', 'hamlet', 'suburb', 'neighbourhood', 'quarter') \
                    and km(wc, c) < 3:
                return c, 'osm:%s/%s (place=%s; Wikipedia %s в %.1f км)' % (r['osm_type'], r['osm_id'], r['type'], ws.split(' (')[0], km(wc, c)), note
        qid = next((en[t]['qid'] for t in p.get('w', []) if en.get(t) and en[t].get('qid')), None)
        wdc = wd.get(qid, {}).get('coord') if qid else None
        if wdc and km(wc, wdc) < 3 and ws.startswith('enwiki'):
            return tuple(wdc), 'wikidata:%s (точнее округлённой точки enwiki, %.1f км)' % (qid, km(wc, wdc)), note
    if wc:
        if nc and km(wc, nc) > 2.5:
            note.append('nominatim %.1f km away: %s %s' % (km(wc, nc), nsrc, res[0].get('display_name', '')[:50]))
        return tuple(wc), ws, note
    ec, es = elwiki_coord(p)
    if nc:
        if ec and km(ec, nc) < 3:
            return tuple(ec), es, note
        return nc, nsrc, note
    if ec:
        return tuple(ec), es, note
    return None, None, ['NOT FOUND']


def main():
    places = common.all_places()
    # landmark-based and centroid places last
    order = sorted(places, key=lambda p: (p['el'] in O.COORD and O.COORD[p['el']][0] is None) or p.get('m') == 'centroid')
    done = []
    for p in order:
        c, src, note = resolve_one(p, done)
        rec = {'el': p['el'], 'ru': p['ru'], 'cat': p['cat'], 'type': p['t'], 'mode': p.get('m'),
               'lat': c[0] if c else None, 'lon': c[1] if c else None, 'src': src, 'note': note,
               'cards': sorted(set(p.get('c', []))), 'expect': p['d'], 'inList': p['from'] == 'list'}
        done.append(rec)
    by = {r['el']: r for r in done}
    done = [by[p['el']] for p in places]
    json.dump(done, open(os.path.join(common.HERE, 'resolved.json'), 'w'), ensure_ascii=False, indent=1)
    # --- final records
    out, ids, problems = [], set(), []
    inner = OUT_PX.buffer(-1.0)
    for r in done:
        if r['lat'] is None:
            problems.append(('NOT FOUND', r['el']))
            continue
        lat, lon = round(r['lat'], 5), round(r['lon'], 5)
        x, y = common.proj(lon, lat)
        src = r['src']
        pt = Point(x, y)
        mode, typ = r['mode'], r['type']
        if mode == 'snap':
            q = nearest_points(OUT_PX.boundary, pt)[0]
            d = pt.distance(q)
            if d > 15:
                problems.append(('cape far from coast %.1f px' % d, r['el']))
            x, y = q.x, q.y
            src += '; x/y — ближайшая точка контура (сдвиг %.1f px)' % d
        elif mode == 'sea' or typ == 'bay':
            if OUT_PX.contains(pt):
                problems.append(('sea point inside outline', r['el']))
            d = OUT_PX.distance(pt)
            if d > 40:
                problems.append(('sea point %.0f px from coast' % d, r['el']))
        elif not inner.contains(pt):
            q2 = nearest_points(inner, pt)[0]
            d = pt.distance(q2)
            if d > 6:
                problems.append(('outside outline %.1f px' % d, r['el']))
            x, y = q2.x, q2.y
            src += '; x/y сдвинуты внутрь контура на %.1f px' % d
        dist, dk = district_of(lat, lon)
        exp = r['expect'].split('|')
        if mode == 'district':
            dist = r['expect']
        elif dk > 0 and dist not in exp:
            near = sorted(G['dist'], key=lambda i: G['dist'][i].distance(Point(lon, lat)))
            dist = next((i for i in near[:2] if i in exp), dist)
        if dist not in exp:
            problems.append(('district %s, expected %s' % (dist, r['expect']), r['el']))
        zone = zone_of(lat, lon)
        if zone == 'sea':
            q = nearest_points(G['full'].boundary, Point(lon, lat))[0]
            zone = 'sea (' + zone_of(q.y, q.x) + ' coast)'
        i = slug(common.clean_el(r['el'])) or 'place'
        base_i, k = i, 2
        while i in ids:
            i = '%s-%d' % (base_i, k)
            k += 1
        ids.add(i)
        out.append({'id': i, 'el': r['el'], 'ru': r['ru'], 'cat': r['cat'], 'type': typ, 'district': dist, 'zone': zone,
                    'lat': lat, 'lon': lon, 'x': round(x, 1), 'y': round(y, 1), 'cards': r['cards'],
                    'inList': r['inList'], 'src': src})
    path = os.path.join(common.MAP, 'places.json')
    json.dump(out, open(path, 'w'), ensure_ascii=False, indent=1)
    print('places', len(out), 'size', os.path.getsize(path))
    for pr in problems:
        print('PROBLEM', *pr)
    cards = json.load(open(os.path.join(common.MAP, 'place-cards.json')))
    used = {c for p in out for c in p['cards']}
    print('cards attached:', len(used), 'of', len(cards), '; not attached:', sorted({c['i'] for c in cards} - used))
    bad = used - {c['i'] for c in cards}
    assert not bad, bad


if __name__ == '__main__':
    main()
