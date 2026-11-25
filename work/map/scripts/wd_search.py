"""Search Wikidata by label and print coordinates (P625) and description."""
import json, sys, time, urllib.parse, urllib.request, os
UA = 'cyprus-exam-trainer-map/1.0 (offline educational map build; python-urllib)'
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
        return json.loads(r.read().decode())
out = {}
for q in sys.argv[1:]:
    lang = 'el' if any('Ͱ' <= ch <= 'Ͽ' for ch in q) else 'en'
    s = get('https://www.wikidata.org/w/api.php?' + urllib.parse.urlencode({'action': 'wbsearchentities', 'search': q, 'language': lang, 'format': 'json', 'limit': 5}))
    ids = [x['id'] for x in s.get('search', [])]
    if not ids:
        print('==', q, 'none'); continue
    e = get('https://www.wikidata.org/w/api.php?' + urllib.parse.urlencode({'action': 'wbgetentities', 'ids': '|'.join(ids), 'props': 'claims|descriptions|labels', 'languages': 'en|el', 'format': 'json'}))
    print('==', q)
    for i in ids:
        ent = e['entities'][i]
        co = [c['mainsnak'].get('datavalue', {}).get('value') for c in ent.get('claims', {}).get('P625', [])]
        co = [(round(v['latitude'], 5), round(v['longitude'], 5)) for v in co if v]
        print('  ', i, ent.get('labels', {}).get('en', {}).get('value'), '|', ent.get('descriptions', {}).get('en', {}).get('value'), '|', co)
    time.sleep(1)
