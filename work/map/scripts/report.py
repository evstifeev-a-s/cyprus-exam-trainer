import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import resolve as R
rs = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'resolved.json')))
flag_only = '--flags' in sys.argv
for r in rs:
    if r['lat'] is None:
        print('!! NOT FOUND', r['el'], r['note']); continue
    d, dk = R.district_of(r['lat'], r['lon'])
    z = R.zone_of(r['lat'], r['lon'])
    bad = d not in r['expect'].split('|')
    sea = z == 'sea' and r['type'] not in ('bay', 'cape') and r['mode'] not in ('sea',)
    fl = ('DIST ' if bad else '') + ('SEA ' if sea else '') + (';'.join(r['note']))
    if flag_only and not fl:
        continue
    print('%-45s %8.4f %8.4f %-12s %-14s %s | %s %s' % (r['el'][:45], r['lat'], r['lon'], d + ('' if dk == 0 else '~%.1f' % dk), z, r['src'][:70], fl, ''))
