"""Lossless coordinate packing for the web build. Verify with tests/web.cjs."""

from base64 import b64encode
import json
from pathlib import Path


def integer(n):
    if int(n) != n:
        raise ValueError(f"Unrepresentable value {n}")
    return int(n)


def stream(values, split=False):
    # Keep noisy low bytes apart from the mostly repeated high bytes so
    # ordinary HTTP compression can see runs of equal values.
    low, high = bytearray(), bytearray()
    for n in values:
        n = integer(n)
        if not 0 <= n < 2**31:
            raise ValueError(f"Invalid unsigned value {n}")
        if split:
            low.append(n & 255)
            n >>= 8
        while n >= 128:
            high.append((n & 127) | 128)
            n >>= 7
        high.append(n)
    return [b64encode(low).decode(), b64encode(high).decode()]


def signed(n):
    return 2 * n if n >= 0 else -2 * n - 1


class Layer:
    def __init__(self):
        self.meta, self.steps, self.errors = [], [], []
        self.x = self.z = 0

    def path(self, points, closed=True, building=False):
        if closed:
            if points[:2] != points[-2:]:
                raise ValueError("Open polygon")
            points = points[:-2]
        if not points or len(points) % 2:
            raise ValueError("Incomplete path")
        self.meta.append(len(points) // 2)
        p = [integer(n * 10) for n in points]
        self.steps.extend((signed(p[0] - self.x), signed(p[1] - self.z)))
        self.x, self.z = p[:2]
        u = v = 0
        for i in range(2, len(p), 2):
            dx, dz = p[i] - p[i - 2], p[i + 1] - p[i - 1]
            if building and len(p) == 8 and i == 6:
                # Opposite edges of a parallelogram cancel.
                self.errors.extend((signed(dx + p[2] - p[0]), signed(dz + p[3] - p[1])))
            elif building and (u or v):
                # Predict a right-angle turn using the previous edge. Store
                # the exact remainder, even for non-rectangular buildings.
                a, b, c, d = (dx, dz, u, v) if abs(v) >= abs(u) else (dz, dx, v, u)
                self.steps.append(signed(a))
                self.errors.append(signed(b + (a * c) // d))
            else:
                self.steps.extend((signed(dx), signed(dz)))
            u, v = dx, dz

    def encode(self):
        return json.dumps([stream(self.meta), stream(self.steps, split=True), stream(self.errors)])


def pack_map(source):
    city = json.loads(source.split("const city=")[1].strip().rstrip(";"))
    names = {}
    layer = Layer()
    meta = layer.meta
    meta.append(len(city["roads"]))
    for name, width, bridge, points in city["roads"]:
        meta.extend((names.setdefault(name, len(names)), width * 10, bridge))
        layer.path(points, False)
    meta.append(len(city["blocks"]))
    for h, kind, points in city["blocks"]:
        meta.extend((h * 10, kind))
        layer.path(points, building=True)
    meta.append(len(city["areas"]))
    for kind, points in city["areas"]:
        meta.append(kind)
        layer.path(points)
    meta.append(len(city["water"]))
    for polygon in city["water"]:
        meta.append(len(polygon))
        for ring in polygon:
            layer.path(ring)
    template = Path(__file__).with_name("web").joinpath("city.js").read_text()
    return (
        template.replace("/* BOUNDS */ []", json.dumps(city["bounds"]))
        .replace("/* DATA */ []", layer.encode())
        .replace("/* NAMES */ []", json.dumps(list(names), ensure_ascii=False))
    )


def pack_infill(source):
    # game/infill.js stores the first vertex and all offsets in decimetres.
    rows = json.loads(source.split(" of ", 1)[1].split(") {", 1)[0])
    layer = Layer()
    layer.meta.append(len(rows))
    for h, x, z, *offsets in rows:
        points = [x, z] + [v + (x, z)[i % 2] for i, v in enumerate(offsets)] + [x, z]
        layer.meta.extend((h * 10, 0))
        layer.path([v / 10 for v in points], building=True)
    return source.splitlines()[0] + "\ndecodeCity(" + layer.encode() + ", city.blocks)\n"
