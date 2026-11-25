import pickle, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shapely
from shapely.ops import unary_union
g = pickle.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'geom.pkl'), 'rb'))
cov = g['cov_px']
ids = list(cov)
print('valid after:', shapely.coverage_is_valid(list(cov.values())))
for i in range(len(ids)):
    for j in range(i + 1, len(ids)):
        a = cov[ids[i]].intersection(cov[ids[j]]).area
        if a > 0.01: print('overlap', ids[i], ids[j], round(a, 2))
u = unary_union(list(cov.values()))
holes = [shapely.Polygon(h).area for p in getattr(u, 'geoms', [u]) for h in p.interiors]
print('holes in union', len(holes), sorted(holes)[-5:])
print('parts', [round(p.area) for p in getattr(u, 'geoms', [u])])
