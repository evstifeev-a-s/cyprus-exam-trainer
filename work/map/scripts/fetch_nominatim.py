"""Query OSM Nominatim for every place (cross-check / fallback). 1 request per ~1.2 s, cached in raw/nominatim/."""
import hashlib, json, os, sys, time, urllib.parse, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common

UA = 'cyprus-exam-trainer-map/1.0 (offline educational map build; python-urllib)'
OUT = os.path.join(common.RAW, 'nominatim')


def query(q, polygon=False, extra=None):
    params = {'q': q, 'format': 'jsonv2', 'limit': 5, 'viewbox': '32.2,35.75,34.65,34.5', 'bounded': 1,
              'accept-language': 'el', 'namedetails': 1}
    if polygon:
        params.update({'polygon_geojson': 1, 'polygon_threshold': 0.0003})
    if extra:
        params.update(extra)
    key = hashlib.sha1(json.dumps(params, sort_keys=True).encode()).hexdigest()[:16]
    path = os.path.join(OUT, key + '.json')
    if os.path.exists(path):
        return json.load(open(path))['result']
    url = 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode(params)
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                res = json.loads(r.read().decode('utf-8'))
            break
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503):
                raise
            time.sleep(20 * (attempt + 1))
    else:
        res = None
    json.dump({'params': params, 'result': res}, open(path, 'w'), ensure_ascii=False)
    time.sleep(1.2)
    return res


def main(only=None):
    os.makedirs(OUT, exist_ok=True)
    places = common.all_places()
    n = 0
    for p in places:
        if p.get('m') in ('district', 'base'):
            continue
        if only and p['el'] not in only:
            continue
        q = p.get('q') or common.clean_el(p['el'])
        query(q, polygon=(p.get('m') == 'river' or p['cat'] in ('forest', 'lake', 'bay', 'region')))
        if not p.get('q'):
            pass
        n += 1
    print('queried', n)


if __name__ == '__main__':
    main(sys.argv[1:] or None)
