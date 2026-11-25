"""Shared helpers: place list loading, projection."""
import math, re, os, json

HERE = os.path.dirname(os.path.abspath(__file__))
MAP = os.path.dirname(HERE)
RAW = os.path.join(MAP, 'raw')

LON0, LAT0, PHI = 32.25, 35.75, 35.1
K = 500.0
COSPHI = math.cos(math.radians(PHI))


def proj(lon, lat):
    return ((lon - LON0) * COSPHI * K, (LAT0 - lat) * K)


def unproj(x, y):
    return (x / (COSPHI * K) + LON0, LAT0 - y / K)


CAT_HEADERS = ['district', 'base', 'military', 'city', 'town', 'village', 'mountain', 'cape', 'bay',
               'river', 'lake', 'dam', 'beach', 'forest', 'ancient', 'castle', 'church', 'monastery',
               'mosque', 'museum', 'landmark', 'port', 'crossing']


def read_list(path=os.path.join(MAP, 'hallouminati-places.txt')):
    out, cat = [], None
    for line in open(path, encoding='utf-8'):
        line = line.rstrip('\n')
        if line.startswith('## '):
            m = re.search(r'\(([a-z]+)', line)
            cat = m.group(1)
            assert cat in CAT_HEADERS, line
            continue
        if line.startswith('#') or not line.strip():
            continue
        el, ru = [x.strip() for x in line.split('|', 1)]
        out.append(dict(el=el, ru=ru, cat=cat))
    return out


def all_places():
    import places_spec as S
    lst = read_list()
    seen = set()
    res = []
    for e in lst:
        sp = S.SPEC[e['el']]
        assert e['el'] not in seen, e['el']
        seen.add(e['el'])
        res.append({**e, **sp, 'from': 'list'})
    missing = [k for k in S.SPEC if k not in seen]
    assert not missing, missing
    for el, sp in S.EXTRA.items():
        assert el not in seen
        res.append({'el': el, **sp, 'from': 'cards'})
    return res


def clean_el(el):
    return re.sub(r'\s*\(.*?\)', '', el).strip()
