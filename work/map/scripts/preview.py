"""Render preview.svg from cyprus-map.json (+ places.json if present). Optional argv[1]: zoom box 'x,y,w,h'."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common

M = common.MAP
COL = {'lefkosia': '#f3e3b5', 'lemesos': '#cfe6c4', 'larnaka': '#f6cfc0', 'pafos': '#d6d3ee',
       'ammochostos': '#c8e2ee', 'keryneia': '#efd2e6'}
TCOL = {'city': '#000', 'village': '#7a4b00', 'monument': '#8b0000', 'museum': '#b03060', 'mountain': '#5b3a1a',
        'peak': '#5b3a1a', 'cape': '#004f8c', 'bay': '#0060b0', 'lake': '#0090c0', 'peninsula': '#004f8c',
        'region': '#555', 'forest': '#1d6b1d', 'airport': '#333', 'dam': '#0070a0', 'river': '#0050ff', 'other': '#444'}


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def main():
    m = json.load(open(os.path.join(M, 'cyprus-map.json')))
    vb = m['viewBox']
    out_name = 'preview.svg'
    fs, r = 5.5, 2.2
    if len(sys.argv) > 1:
        x, y, w, h = map(float, sys.argv[1].split(','))
        vb = '%g %g %g %g' % (x, y, w, h)
        out_name = sys.argv[2] if len(sys.argv) > 2 else 'render/zoom.svg'
        sc = w / 1000
        fs, r = max(1.2, 6 * sc), max(0.5, 2.2 * sc)
    W = 2000
    _, _, vw, vh = map(float, vb.split())
    s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="%s" width="%d" height="%d" font-family="Arial, sans-serif">' % (vb, W, int(W * vh / vw)),
         '<rect x="-100" y="-100" width="1300" height="900" fill="#e8f3fb"/>',
         '<defs><pattern id="h" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
         '<line x1="0" y1="0" x2="0" y2="4" stroke="#7a0000" stroke-width="0.6" opacity="0.35"/></pattern></defs>']
    for d in m['districts']:
        s.append('<path d="%s" fill="%s" stroke="#666" stroke-width="0.6"/>' % (d['d'], COL[d['id']]))
    s.append('<path d="%s" fill="url(#h)" stroke="none"/>' % m['occupied'])
    for b in m['bases']:
        s.append('<path d="%s" fill="#bbbbbb" stroke="#444" stroke-width="0.5"/>' % b['d'])
    s.append('<path d="%s" fill="#ffffff" fill-opacity="0.6" stroke="#2a7" stroke-width="0.3"/>' % m['bufferZone'])
    s.append('<path d="%s" fill="none" stroke="#c00" stroke-width="1.1"/>' % m['line'])
    s.append('<path d="%s" fill="none" stroke="#123" stroke-width="0.8"/>' % m['outline'])
    for d in m['districts']:
        s.append('<text x="%s" y="%s" font-size="%g" fill="#555" text-anchor="middle" font-weight="bold" opacity="0.6">%s</text>' % (
            d['labelX'], d['labelY'], fs * 2.2, esc(d['el'].upper())))
    pp = os.path.join(M, 'places.json')
    if os.path.exists(pp):
        for p in json.load(open(pp)):
            if p['cat'] == 'district':
                continue
            c = TCOL.get(p['type'], '#444')
            s.append('<circle cx="%s" cy="%s" r="%g" fill="%s" stroke="#fff" stroke-width="%g"/>' % (p['x'], p['y'], r, c, r * 0.25))
            s.append('<text x="%g" y="%g" font-size="%g" fill="%s">%s</text>' % (p['x'] + r * 1.3, p['y'] + fs * 0.35, fs, c, esc(p['el'])))
    s.append('</svg>')
    open(os.path.join(M, out_name), 'w').write('\n'.join(s))
    print('written', out_name)


if __name__ == '__main__':
    main()
