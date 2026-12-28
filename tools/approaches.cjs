// Regenerate candidate pedestrian viewpoints after changing the footprint set.
// No renderer is involved. Use the same collision math as the shipped game.
const fs = require('node:fs')
const vm = require('node:vm')
const scripts = [
  'engine',
  'map',
  'infill',
  'district-data',
  'district',
  'outskirts',
  'rooflines',
  'neighbourhoods',
  'villa-roads',
  'villa-latina',
  'residential-roads',
  'streets',
  'streetscape-data',
  'streetside-data',
  'streetside',
  'streetscape',
  'grounds-data',
  'grounds',
  'loyola',
  'italo',
  'navidad',
  'villa-plaza',
  'plaza-art',
  'recreation',
  'campuses',
  'guide',
]
const source = scripts.map((file) => fs.readFileSync('game/' + file + '.js', 'utf8')).join('\n')
vm.runInNewContext(source + ';' + '\n(' + generate.toString() + ')()', { console, fs })
function generate() {
  const rows = []
  for (const [name, x, z, kind, group] of highlights) {
    const [roads, blocks] = near(x, z, 230)
    const facade = blocks.find((b) => inside(x, z, b[2]))
    let best = Infinity,
      pose
    for (let j = 0; j < 48; j++) {
      const a = (TAU * j) / 48
      let edge = 0
      for (let d = 2; d <= 240; d += 2) {
        const u = x + sin(a) * d,
          v = z + cos(a) * d
        if (facade && inside(u, v, facade[2])) {
          edge = d
          continue
        }
        if (d < 12 || d < edge + 8) continue
        if (!facade && d > 65 && pose) break
        if (facade && d > edge + 68) break
        if (blocked(u, v, 0.9) || blocked(u + sin(a) * 5, v + cos(a) * 5, 1)) continue
        const r = roadAt(u, v, roads, group === 'Parks' ? 1 : 4)
        const road = Math.abs(r.d - r.w * 0.5 - 1.55)
        const clearance = d - edge
        const cost =
          Math.min(40, road) * 1.6 +
          (r.d < r.w * 0.5 ? 14 : 0) +
          d * 0.09 +
          Math.abs(clearance - (facade ? Math.min(43, 17 + facade[0] * 0.57) : 18)) * 0.44
        if (cost >= best) continue
        let clear = true
        for (let t = 4; t < Math.min(clearance - 1, 45); t += 2) {
          if (blocked(u - sin(a) * t, v - cos(a) * t, 0.42)) {
            clear = false
            break
          }
        }
        if (!clear && facade) continue
        pose = [Math.round(u * 10) / 10, Math.round(v * 10) / 10, x, z]
        best = cost
      }
    }
    if (!pose) throw Error(name)
    if (hyp(pose[0] - x, pose[1] - z) > 110) console.log('Check approach', name, pose)
    rows.push(JSON.stringify(name) + ':' + JSON.stringify(pose))
  }
  fs.writeFileSync(
    'game/arrivals.js',
    '// Generated public viewpoints. Hand-tuned poses take precedence.\nconst viewpoints = {\n' +
      rows.join(',\n') +
      '\n}\n'
  )
}
