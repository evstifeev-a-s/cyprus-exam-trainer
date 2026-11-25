import json, sys, math
from shapely.geometry import shape
from shapely.ops import unary_union
d = json.load(open(sys.argv[1]))
geoms = []
for f in d['features']:
    g = shape(f['geometry'])
    geoms.append(g)
    # approx area km2
    lat0 = 35.1
    a = g.area * (111.32**2) * math.cos(math.radians(lat0))
    print(f['properties'], g.geom_type, len(getattr(g,'geoms',[g])), 'area~%.0f km2' % a, g.bounds,
          'holes', sum(len(p.interiors) for p in getattr(g,'geoms',[g])), 'valid', g.is_valid)
u = unary_union(geoms)
print('union', u.geom_type, len(getattr(u,'geoms',[u])), u.bounds)
for p in getattr(u,'geoms',[u]):
    a = p.area * (111.32**2) * math.cos(math.radians(35.1))
    if a > 1: print('  part area %.1f holes %d' % (a, len(p.interiors)), [ (round(i.envelope.bounds[0],3), round(i.envelope.bounds[1],3), round(shape({'type':'Polygon','coordinates':[list(i.coords)]}).area*111.32**2*0.818,1)) for i in p.interiors][:10])
