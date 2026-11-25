"""Parse an OSM API relation/full XML into shapely geometry (outer minus inner)."""
import xml.etree.ElementTree as ET
from shapely.geometry import LineString
from shapely.ops import polygonize, unary_union, linemerge


def load(path):
    root = ET.parse(path).getroot()
    nodes = {n.get('id'): (float(n.get('lon')), float(n.get('lat'))) for n in root.iter('node')}
    ways = {}
    for w in root.iter('way'):
        ways[w.get('id')] = [nodes[nd.get('ref')] for nd in w.iter('nd') if nd.get('ref') in nodes]
    rels = []
    for r in root.iter('relation'):
        tags = {t.get('k'): t.get('v') for t in r.iter('tag')}
        mem = [(m.get('type'), m.get('ref'), m.get('role')) for m in r.iter('member')]
        rels.append((r.get('id'), tags, mem))
    return nodes, ways, rels


def relation_geom(path, rel_id):
    nodes, ways, rels = load(path)
    rel = [r for r in rels if r[0] == str(rel_id)][0]
    outer, inner, other = [], [], []
    for typ, ref, role in rel[2]:
        if typ != 'way' or ref not in ways or len(ways[ref]) < 2:
            continue
        ls = LineString(ways[ref])
        (inner if role == 'inner' else outer if role in ('outer', '') else other).append(ls)
    return rel[1], outer, inner, other


def polygon(path, rel_id):
    tags, outer, inner, other = relation_geom(path, rel_id)
    po = unary_union(list(polygonize(unary_union(outer))))
    pi = unary_union(list(polygonize(unary_union(inner)))) if inner else None
    g = po.difference(pi) if pi is not None and not pi.is_empty else po
    return tags, g


def lines(path, rel_id):
    tags, outer, inner, other = relation_geom(path, rel_id)
    return tags, linemerge(unary_union(outer + inner + other))
