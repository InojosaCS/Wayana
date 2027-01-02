// Collects loose triangles and hands back one BufferGeometry. Every wall, kerb,
// sign and crown in the city passes through here, at startup and each time a
// tile streams in, so it writes straight into typed arrays.
//
// Scratch buffers return to a pool when a batch is finished. A street tile then
// reuses the memory of the previous one instead of growing a fresh set.
const meshScratch = (() => {
  const pool = []
  const create = (vertices) => ({
    vertices,
    position: new Float32Array(vertices * 3),
    normal: new Float32Array(vertices * 3),
    color: new Float32Array(vertices * 3),
    uv: new Float32Array(vertices * 2),
  })
  return {
    take: () => pool.pop() ?? create(1536),
    grow(old) {
      const next = create(old.vertices * 2)
      for (const name of ['position', 'normal', 'color', 'uv']) next[name].set(old[name])
      return next
    },
    // Keep a handful of ordinary sizes. One huge landmark should not pin its
    // buffer for the rest of the session.
    give(scratch) {
      if (pool.length < 12 && scratch.vertices <= 98304) pool.push(scratch)
    },
  }
})()

// The palette is small and triangles repeat it thousands of times. Converting
// sRGB to linear light costs three powers, so do it once per colour.
function linearPalette(T) {
  const cache = new Map(),
    color = new T.Color()
  return (value) => {
    let rgb = cache.get(value)
    if (!rgb) {
      color.set(value)
      cache.set(value, (rgb = [color.r, color.g, color.b]))
    }
    return rgb
  }
}

function meshBuffer(T, linear) {
  let scratch = null,
    count = 0
  const origin = [0, 0]

  function tri(a, b, c, col, u = origin, v = origin, w = origin) {
    scratch ??= meshScratch.take()
    if (count + 3 > scratch.vertices) scratch = meshScratch.grow(scratch)
    const { position: p, normal, color, uv } = scratch
    const i = count * 3,
      j = count * 2
    p[i] = a[0]
    p[i + 1] = a[1]
    p[i + 2] = a[2]
    p[i + 3] = b[0]
    p[i + 4] = b[1]
    p[i + 5] = b[2]
    p[i + 6] = c[0]
    p[i + 7] = c[1]
    p[i + 8] = c[2]
    // Loose triangles share no vertices, so the face normal is the vertex normal.
    const ux = p[i + 6] - p[i + 3],
      uy = p[i + 7] - p[i + 4],
      uz = p[i + 8] - p[i + 5],
      vx = p[i] - p[i + 3],
      vy = p[i + 1] - p[i + 4],
      vz = p[i + 2] - p[i + 5]
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx
    // Billboards start as a degenerate quad and keep a zero normal.
    const length = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
    nx /= length
    ny /= length
    nz /= length
    const rgb = linear(col)
    for (let k = i; k < i + 9; k += 3) {
      normal[k] = nx
      normal[k + 1] = ny
      normal[k + 2] = nz
      color[k] = rgb[0]
      color[k + 1] = rgb[1]
      color[k + 2] = rgb[2]
    }
    uv[j] = u[0]
    uv[j + 1] = u[1]
    uv[j + 2] = v[0]
    uv[j + 3] = v[1]
    uv[j + 4] = w[0]
    uv[j + 5] = w[1]
    count += 3
  }

  // Returns null for an empty batch. The buffer starts over either way.
  function geometry() {
    if (!count) return null
    const geo = new T.BufferGeometry()
    for (const [name, size] of [
      ['position', 3],
      ['color', 3],
      ['uv', 2],
      ['normal', 3],
    ])
      geo.setAttribute(name, new T.BufferAttribute(scratch[name].slice(0, count * size), size))
    meshScratch.give(scratch)
    scratch = null
    count = 0
    return geo
  }
  return { tri, geometry }
}
if (typeof module === 'object') module.exports = { meshBuffer, linearPalette }
