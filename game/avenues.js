// A flow is parameterised by distance from the start of a mapped way.
// Re-indexing after a camera move never resets the phase of a vehicle.
for (const id of oneWay) city.roads[Math.abs(id) - 1][4] = Math.sign(id)
const baseballWalks = new Set([
  [1400, -1922, 1405, -1913, 1402, -1908, 1410, -1904],
  [1407, -1924, 1412, -1913, 1418, -1908],
  [1402, -1916, 1397, -1911, 1396, -1906, 1401, -1903, 1415, -1898],
])
const plazaWalks = [
  ...baseballWalks,
  [-832, 313, -779, 297],
  [-1889, 872, -1884, 875, -1887, 882],
  [-3285, 1075, -3249, 1058, -3227, 1049],
  [-3018, 2286, -3018, 2265],
  [1744, -1456, 1760, -1451],
  [-687, 1247, -675, 1236],
  [-665.4, 1238.0, -669.0, 1241.5, -673.1, 1245.6, -674.1, 1246.7],
  [-666.1, 1241.1, -668.7, 1238.3, -671.7, 1236.6, -675.5, 1239.0],
  [960, -2258, 985, -2247],
  [723, 1077, 727, 1106],
  [-39, 44, -53, 35, -65, 43],
  [2246, 1594, 2282, 1604],
  [-825, 301, -789, 309],
  [783, -960, 817, -962],
  [782, -957, 798, -949],
  [1994, -110, 2018, -130],
  [2245, 1582, 2282, 1592],
  [-1364, 447, -1325, 434],
  [-1355, 452, -1319, 440],
  [1912, -470, 1912, -424],
  [3517, -1875, 3517, -1800],
  [455.2, 1476.4, 465.0, 1485.0, 476.0, 1492.0],
  [452.0, 1479.0, 461.9, 1487.4, 471.2, 1493.4],
  [450.3, 1484.6, 456.7, 1487.7, 460.7, 1490.8, 468.7, 1498.4],
  // Paths through the forecourts, clear of parking bays.
  [4576.7, -2175.1, 4578.0, -2168.9, 4580.5, -2162.4],
  [953.7, -2184.2, 947.2, -2187.4, 946.7, -2193.2, 951.1, -2202.2, 956.0, -2205.3],
  [-5.0, 1762.0, 12.0, 1762.0, 19.0, 1763.0, 24.0, 1761.0],
  [488.0, -481.0, 499.0, -481.0, 502.0, -483.0, 502.0, -488.0],
]
function localWays(p, roads, radius = 200) {
  const nearby = []
  function add(w, points, walk, direction = 0, motorway = false) {
    let chainage = 0
    const seed = Math.abs(Math.round(points[0] * 137 + points[1] * 79))
    // Keep density constant for the entire way so vehicles and pedestrians
    // never change phase when crossing a tile or a district boundary.
    const residential =
      !walk &&
      !motorway &&
      !commercialDistrict(points[0], points[1]) &&
      (w < 9 || Math.abs(points[0]) > 1100 || Math.abs(points[1]) > 700)
    for (let i = 2; i < points.length; i += 2) {
      const x = points[i - 2],
        z = points[i - 1],
        u = points[i] - x,
        v = points[i + 1] - z,
        l = hyp(u, v)
      if (l < 0.001) continue
      const dx = u / l,
        dz = v / l
      const s = clamp((p.x - x) * dx + (p.z - z) * dz, 0, l)
      const dist = hyp(x + dx * s - p.x, z + dz * s - p.z)
      if (dist < radius)
        nearby.push({
          x,
          z,
          dx,
          dz,
          w,
          walk,
          baseball: walk && baseballWalks.has(points),
          motorway,
          residential,
          direction,
          seed,
          chainage,
          dist,
          lo: Math.max(0, s - radius - 4),
          hi: Math.min(l, s + radius + 4),
        })
      chainage += l
    }
  }
  for (const path of plazaWalks) add(0, path, true)
  for (const [name, width, , path, direction] of roads)
    if (width >= 7 && width < 18) add(width, path, false, direction, name === 'Autopista Guayana')
  return nearby.sort((a, b) => a.dist - b.dist)
}
function sampleFlow(way, time, pedestrian, sign, visit) {
  const { walk, w, seed, chainage, lo, hi, dx, dz, x, z } = way
  if (pedestrian && way.motorway) return
  if (!pedestrian && (walk || (way.direction && sign !== way.direction))) return
  const step = way.motorway
    ? 52
    : pedestrian
      ? walk
        ? way.baseball
          ? 4
          : 10
        : 15
      : way.direction
        ? 31
        : w >= 9
          ? 41
          : 51
  const speed = pedestrian ? 1.18 + (seed % 4) * 0.09 : 6.8 + (seed % 5) * 0.72
  const phase = sign * speed * time + (seed % step) + (sign === 1 ? step * 0.42 : 0) - chainage
  const verge = walk ? 0.49 : w * 0.5 + 1.44
  for (let k = Math.ceil((lo - phase) / step); k * step + phase < hi; k++) {
    const t = k * step + phase,
      id = Math.abs(seed + k * 17 + (sign < 0 ? 11 : 0))
    if (way.residential && id % (pedestrian ? 3 : 2)) continue
    const bus = !pedestrian && w >= 9 && id % 7 === 0
    const lane = way.direction && !bus && id % 2 ? -1 : 1
    const laneDistance = way.motorway
      ? 1.88 / w
      : way.direction && w >= 13
        ? id % 3 === 0
          ? 0.375
          : 0.125
        : 0.23
    const offset = sign * (pedestrian ? verge : w * laneDistance * lane)
    visit(x + dx * t - dz * offset, z + dz * t + dx * offset, -atan2(dx * sign, -dz * sign), id, bus)
  }
}

// The promenade and court surfaces sit on top of the road datum. Keep
// both the walkers' shoes and the contact discs on the finished floor.
function walkingHeight(x, z) {
  if (Math.abs(x + 3018) < 7.93 && Math.abs(z - 2274) < 15.98) return 0.115
  if (Math.abs(x - 460) < 21 && Math.abs(z - 1490) < 21) {
    const along = Math.abs((x - 460) * 0.8 + (z - 1490) * 0.6)
    const across = Math.abs((z - 1490) * 0.8 - (x - 460) * 0.6)
    if (along < 14 && across < 8) return 0.078
    if (along < 16 && across < 12) return 0.066
  }
  return bridgeRise(x, z, true) || loyolaRise(x, z)
}
function createAvenues({
  texture,
  plates,
  T,
  scene,
  pool,
  fleet,
  patrolCar,
  distantCar,
  mergeRigid,
  profile,
  box,
  piece,
  tires,
  smallOval,
  shadeMat,
}) {
  const bus = new T.Group()
  const body = 0xffedc8,
    glass = 0x243849,
    trim = 0x067d80
  profile(
    bus,
    body,
    [
      [0.39, 1.13, 4.7],
      [0.67, 1.2, 4.86],
      [1.38, 1.2, 4.86],
      [2.96, 1.16, 4.78],
      [3.13, 1.04, 4.54],
    ],
    20,
    0.19
  )
  box(bus, glass, 0, 2.13, -4.83, 2.2, 1.29, 0.11)
  box(bus, glass, 0, 2.13, 4.82, 2.08, 1.04, 0.11)
  for (let k = -3; k <= 3; k++) box(bus, 0x34424c, 0, 1.16 + k * 0.082, 4.879, 1.59, 0.044, 0.058)
  box(bus, trim, 0, 1.57, 4.89, 2.12, 0.09, 0.052)
  box(bus, 0x99332d, 0, 2.87, 4.77, 0.67, 0.085, 0.094)
  box(bus, 0x171e25, 0, 2.75, -4.9, 1.94, 0.3, 0.07)
  for (let k = 0; k < 11; k++)
    box(bus, 0xfac452, (k - 5) * 0.113, 2.76, -4.944, 0.079, 0.09 + (k % 3) * 0.026, 0.02)
  box(bus, 0xc6c7c3, 0, 3.22, 0.92, 1.58, 0.24, 2.65)
  for (const side of [-1, 1]) {
    for (let j = -3; j <= 3; j++) box(bus, glass, 1.18 * side, 2.17, j * 1.21, 0.08, 1.14, 1.12)
    if (side === 1) {
      for (const pos of [-3.59, 1.26]) {
        box(bus, glass, 1.229, 1.59, pos, 0.063, 2.41, 1.16)
        for (const k of [-1, 0, 1])
          box(bus, 0x878780, 1.265, 1.59, pos + k * 0.54, 0.035, 2.39, 0.046)
        box(bus, 0xdbaa35, 1.258, 0.54, pos, 0.08, 0.071, 1.14)
      }
    }
    box(bus, trim, 1.2 * side, 1.29, 0, 0.05, 0.44, 8.93)
    box(bus, 0xf7a726, 1.2 * side, 0.95, 0, 0.05, 0.126, 8.93)
    box(bus, 0x263238, 1.29 * side, 2.28, -4.43, 0.21, 0.46, 0.18)
    for (const end of [-1, 1]) {
      piece(bus, tires, 0x242327, side * 1.16, 0.51, end * 2.97, 0.525, 0.25, 0.525).rotation.z =
        Math.PI / 2
      piece(bus, tires, 0xa6a7a6, side * 1.3, 0.51, end * 2.97, 0.29, 0.08, 0.29).rotation.z =
        Math.PI / 2
      box(bus, end > 0 ? 0xb62c23 : 0xfff5be, side * 0.84, 0.93, end * 4.85, 0.32, 0.19, 0.08)
    }
  }
  for (let i = 0; i < 4; i++) box(bus, 0x32404b, 0, 0.86 + i * 0.12, -4.864, 1.23, 0.055, 0.03)
  for (const s of [-1, 1]) {
    box(bus, trim, 0, 0.69, s * 4.86, 2.14, 0.133, 0.051)
    box(bus, 0xffbc3e, 0, 1.38, s * 4.85, 2.24, 0.11, 0.04)
    for (const j of [-1, 1]) {
      box(bus, 0x4d3131, j * 0.95, 1.05, s * 4.837, 0.21, 0.68, 0.1)
      for (const k of [0, 1, 2])
        box(
          bus,
          s < 0 ? 0xf2eebe : k === 1 ? 0xffb92e : 0xf03422,
          j * 0.95,
          0.84 + 0.208 * k,
          s * 4.91,
          0.157,
          0.155,
          0.073
        )
    }
  }
  mergeRigid(bus)
  function pedestrian(detail, uniform = false) {
    const shape = detail ? smallOval : new T.SphereGeometry(1, 5, 3)
    const walker = new T.Group(),
      skin = 0xba784d,
      denim = uniform ? 0xe3e2d9 : 0x384459
    const oval = (color, ...dims) => piece(walker, shape, color, ...dims)
    profile(
      walker,
      0xffffff,
      [
        [0.82, 0.166, 0.125],
        [1.05, 0.158, 0.106],
        [1.31, 0.217, 0.125],
        [1.4, 0.16, 0.088],
        [1.425, 0.09, 0.084],
      ],
      9
    )
    oval(skin, 0, 1.45, 0, 0.078, 0.11, 0.078)
    oval(skin, 0, 1.578, -0.016, 0.105, 0.141, 0.111)
    oval(0x312524, 0, 1.655, 0.009, 0.12, 0.103, 0.123)
    oval(0x312524, 0, 1.597, 0.053, 0.115, 0.092, 0.092)
    oval(denim, 0, 0.838, 0, 0.18, 0.111, 0.125)
    for (const side of [-1, 1]) {
      if (detail || uniform) {
        oval(0x37282a, side * 0.043, 1.588, -0.116, 0.014, 0.009, 0.007)
        oval(skin, side * 0.1, 1.56, -0.014, 0.018, 0.035, 0.019)
        oval(0x543333, side * 0.012, 1.516, -0.113, 0.017, 0.004, 0.006)
      }
      oval(0xffffff, side * 0.211, 1.292, 0, 0.07, 0.118, 0.086)
      oval(skin, side * 0.231, 1.14, 0, 0.048, 0.154, 0.052)
      oval(skin, side * 0.244, 0.93, -0.029, 0.039, 0.151, 0.049)
      oval(denim, side * 0.089, 0.637, 0, 0.092, 0.265, 0.104)
      oval(denim, side * 0.099, 0.279, 0.001, 0.072, 0.246, 0.074)
      oval(0x302f32, side * 0.1, 0.065, -0.052, 0.079, 0.064, 0.144)
      oval(0xd0cabe, side * 0.1, 0.032, -0.052, 0.081, 0.032, 0.149)
    }
    if (uniform) {
      oval(0x1d3c78, 0, 1.698, 0, 0.135, 0.082, 0.143)
      oval(0x24386c, 0, 1.658, -0.119, 0.126, 0.017, 0.119)
      oval(0x322c29, 0, 1.576, 0.04, 0.119, 0.097, 0.111)
      oval(0xfcbb44, 0, 1.24, -0.116, 0.136, 0.03, 0.015)
      oval(0x423635, 0, 0.902, 0, 0.186, 0.029, 0.128)
    }
    if (detail) oval(skin, 0, 1.548, -0.123, 0.017, 0.026, 0.023)
    mergeRigid(walker)
    return walker
  }
  const cars = fleet.map((model) => pool(model, 48)),
    buses = pool(bus, 6),
    distantCars = pool(distantCar, 48),
    people = pool(pedestrian(true), 64),
    distantPeople = pool(pedestrian(false), 64),
    team = pool(pedestrian(false, true), 64),
    patrols = pool(patrolCar, 4)
  // Use one animated draw per level of detail. Use per-instance colour only
  // for the fabric so that shoes, hair and skin retain their own tones.
  const clock = { value: 0 }
  // Share the coachwork shader with the fleet. Only the light bar vertices use
  // the response phase, so this needs neither new lights nor a shadow pass.
  // One original decal shared by all units. Orient the door number independently
  // on each side so the lettering is never mirrored.
  const marking = texture?.(512, 256, (c) => {
    c.textAlign = 'center'
    c.fillStyle = '#171e2a'
    c.font = '900 114px Arial'
    c.fillText('255', 122, 222, 210)
    c.translate(126, 0)
    c.beginPath()
    c.moveTo(164, 45)
    c.quadraticCurveTo(256, 2, 348, 45)
    c.quadraticCurveTo(358, 190, 256, 233)
    c.quadraticCurveTo(154, 190, 164, 45)
    c.fillStyle = '#0656a6'
    c.fill()
    c.lineWidth = 6
    c.strokeStyle = '#ffffff'
    c.stroke()
    c.font = '900 34px Arial'
    c.fillStyle = '#ffffff'
    c.fillText('POLICÍA', 256, 76, 150)
    c.fillStyle = '#ffda51'
    c.beginPath()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 23 : 53,
        a = (i * Math.PI) / 5
      c.lineTo(256 + r * Math.sin(a), 142 - r * Math.cos(a))
    }
    c.fill()
  })
  const response = { value: 0 }
  const finish = patrols.material
  patrols.material = finish.clone()
  patrols.material.onBeforeCompile = (shader) => {
    finish.onBeforeCompile(shader)
    shader.uniforms.response = response
    shader.uniforms.patrolMark = { value: marking }
    shader.vertexShader =
      'varying vec3 truckLocal;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntruckLocal=position;'
      )
    shader.fragmentShader =
      'uniform sampler2D patrolMark; varying vec3 truckLocal;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if(abs(truckLocal.x)>.89 && abs(truckLocal.z)<2.29 && truckLocal.y>.48 && truckLocal.y<1.07){
          float h=truckLocal.y;
          if(h>.817 && h<.947)diffuseColor.rgb=h>.886?vec3(1.,.72,.02):vec3(.004,.23,.42);
          if(truckLocal.z>-1.16 && truckLocal.z<.71){
            float front=truckLocal.z<-.28?1.:0.;
            float u=front>.5?(truckLocal.z+.72)/.88:(truckLocal.z-.215)/.99;
            vec2 uvD=vec2(.25+.5*front-sign(truckLocal.x)*u*.5,(h-.48)/.59);
            vec4 decal=texture2D(patrolMark,uvD);
            diffuseColor.rgb=mix(diffuseColor.rgb,decal.rgb,decal.a);
          }
        }
      `
      )

    shader.fragmentShader =
      'uniform float response;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(coachwork.y>1.916 && max(vColor.r,vColor.b)>.6 && vColor.g<.3){
        float beacon=mix(.5+response,.5-response,step(vColor.r,vColor.b));
        outgoingLight+=vColor.rgb*(.32+beacon*1.65);
      }
      #include <opaque_fragment>`
      )
  }
  people.material = people.material.clone()
  // Use the same stride in the nearby shadow pass as in the colour pass.
  // Far walkers retain their contact discs, as do devices without shadows.
  function stride(shader, paint) {
    shader.uniforms.streetTime = clock
    shader.vertexShader =
      'uniform float streetTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      float side=sign(position.x);
      float phase=streetTime*5.55+instanceMatrix[1][1]*115.;
      float swing=side*sin(phase);
      float leg=clamp(1.-position.y/.83,0.,1.);
      float arm=step(.19,abs(position.x))*clamp((1.32-position.y)*2.,0.,1.);
      transformed.z+=swing*(.255*leg-.18*arm);
      transformed.y+=max(0.,side*cos(phase))*.091*leg+.018*abs(swing);
      #ifdef PZO_FABRIC
      if(color.r<.98)vColor.xyz=color.xyz;
      float variation=fract(instanceMatrix[1][1]*27.35);
      if(color.r>.4 && color.r<.65)vColor.rgb*=.62+variation*.85;
      if(color.b>color.r && color.r<.1)vColor.rgb*=.56+variation*1.64;
      if(position.y>1.53 && color.r<.045 && position.z>.0){
        transformed.y-=max(0.,variation-.55)*.43;
        transformed.z+=max(0.,variation-.55)*.09;
      }
      #endif
    `
      )
    if (paint) shader.vertexShader = '#define PZO_FABRIC\n' + shader.vertexShader
  }
  people.material.onBeforeCompile = (shader) => stride(shader, true)
  people.castShadow = true
  people.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })
  people.customDepthMaterial.onBeforeCompile = (shader) => stride(shader, false)
  team.castShadow = true
  team.customDepthMaterial = people.customDepthMaterial
  team.material = distantPeople.material = people.material
  const disc = new T.CircleGeometry(1, 12)
  disc.rotateX(-Math.PI / 2)
  const shadows = new T.InstancedMesh(disc, shadeMat, 118)
  shadows.frustumCulled = false
  scene.add(shadows)
  const matrix = new T.Matrix4(),
    slope = new T.Matrix4(),
    v = new T.Vector3(),
    tint = new T.Color()
  const paint = [
    0xe9edee, 0x3d576f, 0xb3b4ac, 0xad3b2f, 0xe6ddd0, 0x436c86, 0x99aba9, 0x424a56, 0xf0efd9,
    0xde973f,
  ]
  const shirts = [
    0xdbb548, 0xa54131, 0xd4d3c5, 0x9bc4cf, 0x604a53, 0x27798f, 0x273743, 0xf0ede9, 0x34856e,
    0xcf734f, 0x3367a2,
  ]
  let ways = [],
    lastX = Infinity,
    lastZ = Infinity
  const groups = [...cars, distantCars, buses, people, distantPeople, team, patrols, shadows]
  return (p, yaw, aspect, time, gathering = false, boarding = false) => {
    const post = gathering ? trafficPost : null
    response.value =
      patrol.active || (post && hyp(p.x - post.x, p.z - post.z) < 100) ? 0.5 * sin(time * 8) : 0

    if (hyp(p.x - lastX, p.z - lastZ) > 36) {
      ways = localWays(p, near(p.x, p.z, 208)[0])
      lastX = p.x
      lastZ = p.z
    }
    plates?.clear()
    clock.value = time
    const sx = sin(yaw),
      sz = -cos(yaw)
    for (const mesh of groups) mesh.count = 0
    let walking = false,
      baseball = false,
      carCount = 0
    function place(x, z, a, id, bus, stationed = false) {
      // The two levels of detail share the same shadow and population budget.
      if (
        walking
          ? people.count + distantPeople.count + team.count >= 64
          : bus
            ? buses.count >= 6
            : carCount >= 48
      )
        return
      const dx = x - p.x,
        dz = z - p.z,
        along = dx * sx + dz * sz
      if (along < -14 || Math.abs(dx * sz - dz * sx) > 16 + (along + 12) * aspect * 0.71) return
      const range = dx * dx + dz * dz
      // Keep moving traffic out of the door swing and passenger close-up.
      if (boarding && !stationed && range < (bus ? 121 : 49)) return
      if (range > (walking ? 95 * 95 : 157 * 157)) return
      if (walking && (blocked(x, z) || groundsBlock(x, z, 0.25))) return
      // Yield at close range instead of removing actors as they touch the car.
      if (!stationed && driving && range < 100) {
        const side = dx * cos(car.a) + dz * sin(car.a)
        const along = dx * sin(car.a) - dz * cos(car.a)
        // Account for the length of crossing traffic, especially on narrow
        // streets where one car can be at right angles to the other.
        const relative = a + car.a
        const across = Math.abs(sin(relative)),
          aligned = Math.abs(cos(relative))
        const halfWidth = bus ? 1.32 : 1.02,
          halfLength = bus ? 5.8 : 2.3
        const gap = walking ? 1.34 : 1.04 + halfWidth * aligned + halfLength * across
        const clearance = walking ? 1.5 : 2.16 + halfLength * aligned + halfWidth * across
        const blend = clamp((clearance + 1.8 - Math.abs(along)) / 1.8, 0, 1)
        const offset = Math.sign(side || 1) * Math.max(0, gap - Math.abs(side)) * blend
        x += offset * cos(car.a)
        z += offset * sin(car.a)
      }
      const police =
        !walking && !bus && patrols.count < 4 && (stationed || (range < 65 ** 2 && id % 13 === 0))
      const mesh = police
        ? patrols
        : walking
          ? baseball
            ? team
            : range < 32 ** 2
              ? people
              : distantPeople
          : bus
            ? buses
            : range < 65 ** 2
              ? cars[fleetType(id)]
              : distantCars
      const deck = walking ? 0 : bridgeRise(x, z)
      const pitch = deck ? bridgePitch(x, z, a) : 0
      if (!walking && range < 32 ** 2)
        plates?.put(x, z, a, bus ? 3 : police ? 2 : fleetType(id), id, deck, pitch)
      if (!walking && !bus) carCount++
      const rise = walking ? (baseball ? 0.104 : walkingHeight(x, z)) : deck
      const scale = walking ? 0.93 + (id % 15) * 0.01 : 1
      matrix.makeRotationY(a)
      if (pitch) matrix.multiply(slope.makeRotationX(pitch))
      matrix.scale(v.set(scale, scale, scale)).setPosition(x, rise, z)
      mesh.setMatrixAt(mesh.count, matrix)
      if (!bus && !police)
        mesh.setColorAt(
          mesh.count,
          tint.setHex(
            walking ? (baseball ? 0x284ea2 : shirts[id % shirts.length]) : paint[id % paint.length]
          )
        )
      mesh.count++
      matrix.makeRotationY(a)
      if (pitch) matrix.multiply(slope)
      matrix
        .scale(v.set(walking ? 0.34 : bus ? 1.97 : 1.62, 1, walking ? 0.49 : bus ? 6.14 : 3.38))
        .setPosition(x, rise + 0.029, z)
      shadows.setMatrixAt(shadows.count++, matrix)
    }
    place(altaPatrol.x, altaPatrol.z, -altaPatrol.angle, 15341, false, true)
    if (post) place(post.x, post.z, -post.angle, 15340, false, true)
    if (Math.abs(p.x + 1872) < 160 && Math.abs(p.z - 876) < 160)
      terminalBuses.forEach((b, i) => place(b.x, b.z, -b.angle, 120 + i, true))
    for (const way of ways) {
      for (const sign of [-1, 1]) {
        walking = false
        sampleFlow(way, time, false, sign, place)
        if (way.dist < 110) {
          walking = true
          baseball = way.baseball
          sampleFlow(way, time, true, sign, place)
        }
      }
    }
    plates?.flush()
    for (const m of groups)
      if (m.count) {
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
  }
}

// Fictional traffic rules. A brief spike won't summon a patrol. Clearing the
// warning takes two continuous seconds at the requested speed or lower.
function trafficWatch() {
  let fast = 0,
    calm = 0,
    warning = false
  return {
    get active() {
      return warning
    },
    step(dt, kmh, inCar) {
      if (!inCar) {
        fast = calm = 0
        warning = false
      } else if (!warning) {
        fast = kmh > 70 ? fast + dt : 0
        if (fast >= 1) {
          fast = 0
          warning = true
          return 'alert'
        }
      } else {
        calm = kmh <= 50 ? calm + dt : 0
        if (calm >= 2) {
          calm = 0
          warning = false
          return 'clear'
        }
      }
    },
  }
}
const patrol = trafficWatch()
function updatePatrol(dt) {
  const event = patrol.step(dt, Math.round(Math.abs(speed) * 3.6), driving)
  if (event === 'alert')
    notice(
      lang === 'es'
        ? 'Policía municipal · Baja a 50 km/h por 2 segundos.'
        : 'Municipal police · Slow to 50 km/h for 2 seconds.'
    )
  if (event === 'clear')
    notice(lang === 'es' ? 'Policía municipal · Puedes continuar.' : 'Municipal police · All clear.')
}
function patrolPrompt() {
  if (!patrol.active) return ''
  return (
    '<span class="trafficNotice">' + (lang === 'es' ? 'Patrulla' : 'Patrol') + ' · ≤ 50 km/h</span>'
  )
}
function buildPatrol(garage) {
  const white = 0xf7f8fa,
    black = 0x1e252a
  const vehicle = buildVehicle(garage, 2, white)
  const panel = (...dims) => garage.box(vehicle, ...dims)
  // Roof beacon, bed rack and the projecting brush guard from the reference.
  panel(black, 0, 1.89, -0.13, 1.46, 0.06, 0.25)
  panel(white, 0, 1.994, -0.13, 0.23, 0.15, 0.236)
  panel(black, 0, 1.78, 0.94, 1.56, 0.082, 0.082)
  panel(black, 0, 0.56, -2.567, 1.97, 0.224, 0.147)
  panel(black, 0, 1.118, -2.581, 1.1, 0.084, 0.08)
  // Tailgate plane closes the gap between the rounded shell and lamp corners.
  panel(white, 0, 0.788, 2.358, 1.78, 0.66, 0.274)
  panel(black, 0, 0.441, 2.472, 1.86, 0.134, 0.158)
  panel(0xffdb55, 0, 0.651, 2.516, 1.78, 0.064, 0.021)
  panel(0x0275ab, 0, 0.589, 2.516, 1.78, 0.061, 0.021)
  for (const side of [-1, 1]) {
    panel(black, side * 0.55, 1.83, -0.13, 0.133, 0.12, 0.16)
    panel(side === 1 ? 0x045afd : 0xf32330, side * 0.41, 1.994, -0.13, 0.58, 0.15, 0.23)
    panel(black, side * 0.75, 1.45, 0.94, 0.082, 0.68, 0.082)
    panel(black, side * 0.77, 1.46, 1.23, 0.077, 0.86, 0.072).rotation.x = -0.83
    panel(black, side * 0.534, 0.89, -2.61, 0.077, 0.584, 0.08).rotation.x = 0.12
    panel(black, side * 0.743, 0.747, -2.581, 0.41, 0.071, 0.075)
    panel(black, side * 0.919, 0.65, -2.584, 0.07, 0.282, 0.08).rotation.z = -side * 0.27
    panel(black, side * 0.98, 0.329, 0, 0.141, 0.08, 2.046)
  }
  return vehicle
}
