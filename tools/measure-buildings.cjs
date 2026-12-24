// Export the same roof triangles the offline renderer sends to WebGL.
// stdout is consumed by the GIS check, not the game.
const fs = require('node:fs')
const vm = require('node:vm')
const THREE = require('../game/vendor/three.min.js')
const html = fs.readFileSync('Puerto-Ordaz.html', 'utf8')
const source = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
const names = [
  ...fs.readFileSync('game/index.html', 'utf8').matchAll(/<script src="([^"]+).js"><\/script>/g),
].map((m) => m[1])
const scripts = source.filter((_, i) =>
  [
    'engine',
    'map',
    'infill',
    'district-data',
    'district',
    'streets',
    'grounds-data',
    'grounds',
    'loyola',
    'parking',
    'places',
    'guide',
    'arrivals',
    'corridors',
    'landmark-models',
    'city-views',
    'facades',
    'public-spaces',
    'buildings',
    'elevations',
    'alta-vista',
    'architecture',
  ].includes(names[i])
)
vm.runInNewContext(scripts.join('\n') + '\n(' + measure.toString() + ')()', {
  THREE,
  console,
  write: (s) => process.stdout.write(s),
})

function measure() {
  const data = {}
  const hotel = districtSites.find((row) => row[5] === 'Hotel Plaza Merú')[0]
  const empty = { tri() {}, quad() {}, pole() {}, finish() {} }
  for (const [i] of districtSites) {
    const b = city.blocks[i]
    const roofs = []
    const sink = {
      ...empty,
      tri(a, b, c, _, u) {
        if (u && u[0] < -1200) roofs.push([a[0], a[2], b[0], b[2], c[0], c[2]])
      },
    }
    if (!signatureBuilding(b)) {
      const surfaces = { walls: empty, solid: sink, shops: empty, signs: empty }
      buildBlock(b, 0, 0, surfaces, true)
      const street = JSON.stringify(roofs)
      roofs.length = 0
      buildBlock(b, 0, 0, surfaces, false)
      if (JSON.stringify(roofs) !== street) throw new Error('Different plans for block ' + i)
    }
    data[i] = [b[2], roofs]
  }
  // Include only the ground podium of the custom hotel, excluding secondary
  // canopies. It has no procedural roof UVs and is drawn as a separate group.
  createLandmarkModels(
    THREE,
    new THREE.Scene(),
    (group) => {
      if (group.position.x !== -798 || group.position.z !== 113) return empty
      group.updateMatrix()
      return {
        ...empty,
        quad(...args) {
          const points = args.slice(0, 4)
          if (points.every((p) => p[1] === 10.6)) {
            data[hotel][1].push(
              points.flatMap((p) => {
                const v = new THREE.Vector3(...p).applyMatrix4(group.matrix)
                return [v.x, v.z]
              })
            )
          }
        },
      }
    },
    null,
    () => new THREE.Texture(),
    () => {},
    null
  )
  write(JSON.stringify(data))
}
