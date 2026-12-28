// Export the same roof triangles the game renderer sends to WebGL.
// stdout is consumed by the GIS check, not the game.
const fs = require('node:fs')
const vm = require('node:vm')
const THREE = require('../game/vendor/three.min.js')
const names = [
  ...fs.readFileSync('game/index.html', 'utf8').matchAll(/<script src="([^"]+).js"><\/script>/g),
].map((m) => m[1])
const scripts = names
  .map((name) => fs.readFileSync('game/' + name + '.js', 'utf8'))
  .filter((_, i) =>
    [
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
      'parking',
      'facilities',
      'places',
      'guide',
      'arrivals',
      'corridors',
      'landmark-models',
      'city-views',
      'facades',
      'towers',
      'profiles',
      'frontages',
      'public-spaces',
      'buildings',
      'elevations',
      'alta-vista',
      'north-avenues',
      'east-avenues',
      'west-avenues',
      'more-avenues',
      'paseo-avenues',
      'architecture',
      'education-data',
      'education',
      'campuses',
      'height-data',
      'height-corrections',
      'facade-data',
      'saltos',
      'residential-facades',
      'housing',
    ].includes(names[i])
  )
vm.runInNewContext(scripts.join('\n') + '\n(' + measure.toString() + ')()', {
  THREE,
  wholeCity: process.argv.includes('--city'),
  console,
  write: (s) => process.stdout.write(s),
})

function measure() {
  const data = {}
  const hotel = districtSites.find((row) => row[5] === 'Hotel Plaza Merú')[0]
  const empty = { tri() {}, quad() {}, pole() {}, finish() {} }
  const indices = wholeCity ? city.blocks.entries() : districtSites
  for (const [i] of indices) {
    const b = city.blocks[i]
    // No roof mesh for the tree or the open plaza. These footprints remain
    // in the reference sets so absent roofs still lower measured coverage.
    if (openPlazaObjects.has(b)) continue
    if (wholeCity) {
      const [x, z, u, v] = b.b
      if (!inPlayArea((x + u) / 2, (z + v) / 2)) continue
    }
    const roofs = []
    const sink = {
      ...empty,
      // Take only the triangles emitted for roof planes. Wall and window
      // materials can vary between cameras without changing the roof plan.
      roofTriangle(a, b, c) {
        roofs.push([a[0], a[2], b[0], b[2], c[0], c[2]])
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
    if (wholeCity) data[i].push(residentialEdges.get(b) >= 0)
  }
  // Only count the full podiums of the hotel and unfinished cathedral.
  // Exclude small shades and galleries without hardcoding projected areas.
  createLandmarkModels(
    THREE,
    new THREE.Scene(),
    (group) => {
      const { x, z } = group.position
      const deck =
        x === -798 && z === 113 ? [hotel, 10.6] : x === 869 && z === -72 ? [24, 4.13] : null
      if (!deck) return empty
      group.updateMatrix()
      return {
        ...empty,
        quad(...args) {
          const points = args.slice(0, 4)
          if (points.every((p) => p[1] === deck[1])) {
            data[deck[0]][1].push(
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
