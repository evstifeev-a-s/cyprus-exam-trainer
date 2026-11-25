import pickle, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shapely, common
from shapely.ops import unary_union
# geom.pkl is our own build output (not downloaded)
g = pickle.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'geom.pkl'), 'rb'))
u = unary_union(list(g['cov_px'].values()))
for p in getattr(u, 'geoms', [u]):
    for h in p.interiors:
        hp = shapely.Polygon(h)
        if hp.area > 1:
            c = hp.representative_point()
            lon, lat = common.unproj(c.x, c.y)
            print('hole %.1f px2 at x=%.0f y=%.0f  lat %.4f lon %.4f' % (hp.area, c.x, c.y, lat, lon))
# raw (unsimplified) union holes
ru = unary_union(list(g['dist'].values()) + list(g['sba'].values()))
for p in getattr(ru, 'geoms', [ru]):
    for h in p.interiors:
        hp = shapely.Polygon(h)
        if hp.area * 111.32**2 * 0.818 > 0.05:
            c = hp.representative_point()
            print('raw hole %.2f km2 at lat %.4f lon %.4f' % (hp.area * 111.32**2 * 0.818, c.y, c.x))
