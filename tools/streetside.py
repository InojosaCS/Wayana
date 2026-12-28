"""Extract physical street furniture and tree positions from the city PBF."""
import json
from pathlib import Path
import subprocess
import sys
import osmium
import shapely as sh
from city_coverage import inventory, project


def collect(source):
    region, _ = inventory()
    stream = osmium.FileProcessor(source, osmium.osm.NODE).with_filter(
        osmium.filter.KeyFilter('natural', 'amenity', 'barrier'))
    for item in stream:
        if not item.location.valid():
            continue
        x, z = project(item.location.lon, item.location.lat)
        if not (-7500 < x < 8500 and -6500 < z < 5200 and region.covers(sh.Point(x,z))):
            continue
        kind = item.tags.get('barrier')
        if item.tags.get('natural') == 'tree':
            kind = 'tree'
        elif item.tags.get('amenity') == 'bench':
            kind = 'bench'
        elif kind not in ('gate', 'lift_gate', 'swing_gate'):
            continue
        yield [item.id, x, z, kind]


if __name__ == '__main__':
    rows = list(collect(sys.argv[1]))
    content = subprocess.check_output(
        ['node','tools/streetside.cjs'],input=json.dumps(rows),text=True)
    target = Path('game/streetside-data.js')
    if '--write' in sys.argv:
        target.write_text(content)
    elif target.read_text() != content:
        sys.exit('Street survey and source file differ')
