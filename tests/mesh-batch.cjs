// The batcher replaced a version that collected plain arrays and let Three.js
// derive colours and normals. Both must describe the same triangles.
const assert = require('node:assert/strict')
const warn = console.warn
console.warn = () => {}
const T = require('../game/vendor/three.min.js')
console.warn = warn
const { meshBuffer, linearPalette } = require('../game/mesh-batch.js')

function reference(triangles) {
  const position = [],
    colors = [],
    uvs = [],
    color = new T.Color()
  for (const [a, b, c, tint, ...uv] of triangles) {
    position.push(...a, ...b, ...c)
    color.set(tint)
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b)
    for (let i = 0; i < 3; i++) uvs.push(...(uv[i] ?? [0, 0]))
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.computeVertexNormals()
  return geo
}

let state = 7
const random = () => (state = (state * 16807) % 2147483647) / 2147483647
const point = () => [random() * 480, random() * 90, random() * 480 - 240]
const palette = [0xffffff, 0x123052, 0xe74560, '#ffcc24']
function triangles(count) {
  return Array.from({ length: count }, (_, i) => {
    const a = point()
    // Every fifth one is a flat tree billboard, whose corners coincide.
    if (i % 5 === 0) return [a, a, point(), palette[i % 4]]
    return [a, point(), point(), palette[i % 4], [random(), 1], [0, random()], [random(), 0]]
  })
}

const linear = linearPalette(T)
const batch = meshBuffer(T, linear)
assert.equal(batch.geometry(), null, 'An empty batch has no geometry')
// The sizes cross the initial capacity, then shrink again on reused memory.
for (const count of [1, 511, 512, 513, 5000, 3]) {
  const list = triangles(count)
  for (const triangle of list) batch.tri(...triangle)
  const actual = batch.geometry(),
    expected = reference(list)
  for (const name of ['position', 'color', 'uv', 'normal']) {
    const a = actual.attributes[name],
      b = expected.attributes[name]
    assert.equal(a.count, count * 3)
    assert.equal(a.itemSize, b.itemSize)
    for (let i = 0; i < b.array.length; i++)
      assert(Math.abs(a.array[i] - b.array[i]) < 1e-6, `${name}[${i}] of ${count} triangles`)
  }
}

// Two batches fill at the same time while a tile is built.
const walls = meshBuffer(T, linear),
  roofs = meshBuffer(T, linear)
walls.tri([0, 0, 0], [1, 0, 0], [1, 1, 0], 0xffffff)
roofs.tri([0, 9, 0], [1, 9, 0], [1, 9, 1], 0x000000)
const wall = walls.geometry(),
  roof = roofs.geometry()
assert.deepEqual([...wall.attributes.position.array], [0, 0, 0, 1, 0, 0, 1, 1, 0])
assert.deepEqual([...roof.attributes.color.array], Array(9).fill(0))
console.log('Mesh batches match Three.js colours and normals across six sizes')
