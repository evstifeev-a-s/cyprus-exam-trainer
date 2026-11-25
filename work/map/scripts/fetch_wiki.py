"""Fetch coordinates from en/el Wikipedia (prop=coordinates) and Wikidata (P625). Writes raw/wiki_*.json."""
import json, os, sys, time, urllib.parse, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common, places_spec as S

UA = 'cyprus-exam-trainer-map/1.0 (offline educational map build; python-urllib)'


def get(url):
    for attempt in range(6):
        req = urllib.request.Request(url, headers={'User-Agent': UA})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.loads(r.read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(10 * (attempt + 1))
    raise RuntimeError('429 persists')


def wiki_batch(lang, titles):
    out = {}
    titles = sorted(set(titles))
    for i in range(0, len(titles), 50):
        chunk = titles[i:i + 50]
        q = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'prop': 'coordinates|pageprops',
                                    'ppprop': 'wikibase_item', 'redirects': 1, 'colimit': 'max',
                                    'titles': '|'.join(chunk)})
        d = get(f'https://{lang}.wikipedia.org/w/api.php?{q}')
        alias = {}
        for n in d['query'].get('normalized', []):
            alias[n['from']] = n['to']
        for n in d['query'].get('redirects', []):
            alias[n['from']] = n['to']
        pages = {p['title']: p for p in d['query']['pages'].values()}
        for t in chunk:
            tt = t
            for _ in range(3):
                tt = alias.get(tt, tt)
            p = pages.get(tt)
            if not p or 'missing' in p:
                out[t] = None
                continue
            co = p.get('coordinates')
            out[t] = {'title': p['title'], 'qid': p.get('pageprops', {}).get('wikibase_item'),
                      'coord': [co[0]['lat'], co[0]['lon']] if co else None}
        time.sleep(3)
    return out


def wikidata(qids):
    out = {}
    qids = sorted(set(q for q in qids if q))
    for i in range(0, len(qids), 50):
        chunk = qids[i:i + 50]
        q = urllib.parse.urlencode({'action': 'wbgetentities', 'format': 'json', 'ids': '|'.join(chunk),
                                    'props': 'claims|labels', 'languages': 'el|en'})
        d = get(f'https://www.wikidata.org/w/api.php?{q}')
        for qid, ent in d['entities'].items():
            cl = ent.get('claims', {})
            co = None
            for c in cl.get('P625', []):
                v = c['mainsnak'].get('datavalue', {}).get('value')
                if v:
                    co = [v['latitude'], v['longitude']]
                    break
            p131 = [c['mainsnak'].get('datavalue', {}).get('value', {}).get('id') for c in cl.get('P131', [])]
            out[qid] = {'coord': co, 'p131': p131,
                        'el': ent.get('labels', {}).get('el', {}).get('value'),
                        'en': ent.get('labels', {}).get('en', {}).get('value')}
        time.sleep(1)
    return out


def main():
    places = common.all_places()
    en_titles = [t for p in places for t in p.get('w', [])] + S.KOUMANDARIA
    el_titles = [common.clean_el(p['el']) for p in places]
    f_en = os.path.join(common.RAW, 'wiki_en.json')
    en = json.load(open(f_en)) if os.path.exists(f_en) else wiki_batch('en', en_titles)
    json.dump(en, open(os.path.join(common.RAW, 'wiki_en.json'), 'w'), ensure_ascii=False, indent=1)
    el = wiki_batch('el', el_titles)
    json.dump(el, open(os.path.join(common.RAW, 'wiki_el.json'), 'w'), ensure_ascii=False, indent=1)
    qids = [v['qid'] for v in list(en.values()) + list(el.values()) if v]
    wd = wikidata(qids)
    json.dump(wd, open(os.path.join(common.RAW, 'wikidata.json'), 'w'), ensure_ascii=False, indent=1)
    print('en', sum(1 for v in en.values() if v and v['coord']), '/', len(en),
          'el', sum(1 for v in el.values() if v and v['coord']), '/', len(el),
          'wd', sum(1 for v in wd.values() if v['coord']), '/', len(wd))


if __name__ == '__main__':
    main()
