// © OpenStreetMap contributors, ODbL 1.0. See MAP-LICENSE.md in Wayana.
// Infill shares this decoder but appends only building rows.
function decodeCity(columns, appendTo) {
  // The first column contains attributes. The second holds deltas with
  // their low bytes split out. The third holds small prediction errors.
  const [number, step, error] = columns.map(([lo, hi], i) => {
    const low = atob(lo),
      high = atob(hi)
    let cursor = 0,
      upper = 0
    function next() {
      let value = low.length ? low.charCodeAt(cursor++) : 0,
        shift = low.length ? 8 : 0,
        byte
      do {
        byte = high.charCodeAt(upper++)
        value |= (byte & 127) << shift
        shift += 7
      } while (byte & 128)
      return i === 0 ? value : (value >>> 1) ^ -(value & 1)
    }
    next.done = () => cursor === low.length && upper === high.length
    return next
  })
  let originX = 0,
    originZ = 0
  function path(closed, building = false) {
    const length = number()
    let x = (originX += step()),
      z = (originZ += step()),
      u = 0,
      v = 0
    let firstX = 0,
      firstZ = 0
    const points = [x / 10, z / 10]
    for (let i = 1; i < length; ++i) {
      let dx, dz
      if (building && length === 4 && i === 3) {
        dx = error() - firstX
        dz = error() - firstZ
      } else if (building && (u || v)) {
        // Undo the orthogonal prediction entirely in integer decimetres.
        if (Math.abs(v) >= Math.abs(u)) {
          dx = step()
          dz = error() - Math.floor((dx * u) / v)
        } else {
          dz = step()
          dx = error() - Math.floor((dz * v) / u)
        }
      } else {
        dx = step()
        dz = step()
      }
      if (i === 1) {
        firstX = dx
        firstZ = dz
      }
      points.push((x += dx) / 10, (z += dz) / 10)
      u = dx
      v = dz
    }
    if (closed) points.push(points[0], points[1])
    return points
  }
  function check() {
    if (!number.done() || !step.done() || !error.done()) throw Error('Incomplete map')
  }
  const block = () => [number() / 10, number(), path(true, true)]
  if (appendTo) {
    for (let n = number(); n > 0; --n) appendTo.push(block())
    return check()
  }
  const names = /* NAMES */ []
  const read = (item) => {
    const rows = new Array(number())
    for (let i = 0; i < rows.length; i++) rows[i] = item()
    return rows
  }
  const bounds = /* BOUNDS */ []
  const roads = read(() => [names[number()], number() / 10, number(), path(false)])
  const blocks = read(block)
  const areas = read(() => [number(), path(true)])
  const water = read(() => read(() => path(true)))
  check()
  return { bounds, roads, blocks, areas, water }
}
const city = decodeCity(/* DATA */ [])
