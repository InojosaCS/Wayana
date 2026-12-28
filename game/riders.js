// The player hatchback uses the same fitted glass profile as the traffic fleet.
// Draw the vinyl once and fit it to the actual slopes of the three rear panes.
function rideVinyl(T, texture) {
  const map = texture(512, 128, (c) => {
    c.scale(2, 2)
    c.fillStyle = c.strokeStyle = '#fff'
    c.lineCap = c.lineJoin = 'round'
    c.lineWidth = 5.3
    c.save()
    c.transform(1, 0, -0.17, 1, 9, 0)
    c.stroke(new Path2D('M5 9 L5 25 Q6 41 24 25 M25 9 V37 Q25 54 10 53 Q-2 51 25 34'))
    c.stroke(new Path2D('M34 21 V35 Q34 47 50 33 M50 21 V36 Q50 43 59 35'))
    for (const x of [61, 96]) {
      c.save()
      c.translate(x, 0)
      c.stroke(new Path2D('M0 21 V39 M0 28 Q13 13 13 26 V38 M13 28 Q26 13 26 26 V36 Q26 43 34 35'))
      c.restore()
    }
    c.stroke(new Path2D('M131 21 V35 Q131 46 147 33 M147 21 V40 C147 63 121 58 147 37'))
    c.lineWidth = 3.2
    c.stroke(new Path2D('M32 51 Q70 44 126 46'))
    c.restore()
    c.font = '1000 25px Nunito, sans-serif'
    c.textBaseline = 'middle'
    for (let i = 0; i < 5; i++) c.fillText('RIDES'[i], [163, 183, 193, 214, 233][i], 32, 18)
  })
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
}

function createRiders({
  T,
  scene,
  cam,
  auto,
  sedan,
  person,
  group,
  piece,
  oval,
  box,
  texture,
  mergeRigid,
}) {
  const vinyl = rideVinyl(T, texture)
  const stickers = []
  const { roof, width, glassBack, roofBack } = bodyTypes[1]
  const pane = (parent, side) => {
    const rear = side === 0
    const geometry = new T.PlaneGeometry(1, 1, 16, 3)
    const points = geometry.attributes.position
    const curve = (u) => Math.pow(1 - Math.pow(Math.abs(u), 2 / 0.34), 0.34 / 2)
    for (let i = 0; i < points.count; i++) {
      const u = points.getX(i),
        v = points.getY(i)
      const y = rear ? 1.176 + v * 0.228 : 1.2 + v * 0.18
      const t = (y - 0.904) / (roof - 0.086 - 0.904)
      const w = width / 2 - 0.055 - 0.115 * t
      const near = -1.16 + 0.67 * t
      const far = glassBack + (roofBack - glassBack) * t
      const center = (near + far) / 2,
        depth = (far - near) / 2
      if (rear) {
        const x = u * 1.07
        points.setXYZ(i, x, y, center + depth * curve(x / w) + 0.007)
      } else {
        const z = 0.59 - side * u * 0.77
        points.setXYZ(i, side * (w * curve((z - center) / depth) + 0.009), y, z)
      }
    }
    const sticker = new T.Mesh(geometry, vinyl)
    sticker.name = 'Yummy Rides'
    sticker.visible = false
    stickers.push(sticker)
    parent.add(sticker)
  }
  pane(auto, 0)

  // A single uniform cuts out the opening in the player's rigid shell only.
  // The other cars still share their unmodified reflective paint material.
  const shell = sedan.children[0]
  const paint = shell.material
  const sideOpen = { value: 0 }
  shell.material = paint.clone()
  shell.material.onBeforeCompile = (shader) => {
    paint.onBeforeCompile(shader)
    shader.uniforms.openDoor = sideOpen
    shader.vertexShader =
      'varying vec3 panelPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\npanelPoint=position;'
      )
    shader.fragmentShader =
      'varying vec3 panelPoint;uniform float openDoor;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
      // Opening a side door also exposes the cabin. Remove the horizontal
      // caps of both opaque body sections where they meet at window height.
      if (openDoor != 0. && panelPoint.z > .125 && panelPoint.z < 1.08) {
        if (abs(panelPoint.y-.915)<.0115 && abs(panelPoint.x)<.77) discard;
        if (panelPoint.x*openDoor > .55 && panelPoint.y > .405 + max(0.,panelPoint.z-.86) &&
            panelPoint.y < 1.378) discard;
      }`
      )
  }
  const doors = new Map()
  const glass = new T.MeshPhongMaterial({
    color: 0x162c45,
    transparent: true,
    opacity: 0.61,
    shininess: 42,
    depthWrite: false,
  })
  for (const side of [-1, 1]) {
    const hinge = group(auto, side * 0.823, 0, 0.125)
    const leaf = group(hinge, -hinge.position.x, 0, -hinge.position.z)
    pane(leaf, side)
    const door = group(leaf)
    const interior = group(auto)
    const slab = (color, x, y, z, w, h, l) => box(door, color, side * x, y, z, w, h, l)
    const trim = 0x17212c
    slab(0x963729, 0.799, 0.671, 0.6, 0.082, 0.513, 0.953)
    slab(0x30323a, 0.748, 0.664, 0.6, 0.027, 0.453, 0.9)
    slab(trim, 0.71, 0.665, 0.59, 0.079, 0.044, 0.48)
    slab(0xbfc7cc, 0.845, 0.78, 0.94, 0.023, 0.038, 0.148)
    slab(trim, 0.78, 0.931, 0.6, 0.068, 0.047, 0.95)
    slab(trim, 0.675, 1.365, 0.6, 0.055, 0.033, 0.95)
    for (const z of [0.151, 1.047])
      slab(trim, 0.729, 1.147, z, 0.045, 0.473, 0.047).rotation.z = side * 0.23
    const paneMesh = new T.Mesh(new T.BoxGeometry(0.014, 0.45, 0.856), glass)
    paneMesh.position.set(side * 0.728, 1.148, 0.6)
    paneMesh.rotation.z = side * 0.23
    door.add(paneMesh)
    // Bench, seat back, headrest, front seat and the low sill below the opening.
    box(interior, 0x101724, 0, 0.303, 0.585, 1.47, 0.113, 0.94)
    box(interior, 0x192433, -side * 0.633, 0.87, 0.586, 0.043, 1.006, 1.06)
    box(interior, 0x283449, 0, 0.766, 1.057, 1.43, 0.698, 0.14)
    box(interior, 0x263347, side * 0.41, 1.164, 0.98, 0.3, 0.195, 0.157)
    box(interior, 0x263347, side * 0.4, 0.784, 0.155, 0.512, 0.78, 0.19)
    box(interior, 0x121c2b, side * 0.775, 0.39, 0.586, 0.107, 0.065, 0.945)
    mergeRigid(door)
    mergeRigid(interior)
    door.visible = interior.visible = false
    doors.set(side, { hinge, door, interior })
  }
  function swing(side, amount) {
    sideOpen.value = amount > 0.001 ? side : 0
    for (const [key, { hinge, door, interior }] of doors) {
      door.visible = interior.visible = key === sideOpen.value
      hinge.rotation.y = door.visible ? side * amount * 1.23 : 0
    }
  }

  // Keep one reusable rig per passenger. Hair, accessories and clothing are
  // combined into the same rigid parts as the walking character.
  const riders = new Map()
  const looks = [
    [0xffbd39, 0xbb764e, 0.92], // Mari
    [0x0a9689, 0xc88c61, 1], // Leo
    [0x8056cd, 0x88492e, 0.975], // Andrés
    [0xe74560, 0xd7996f, 0.94], // Clara
  ]
  function passenger(id) {
    if (riders.has(id)) return riders.get(id)
    const [shirt, skin, size] = looks[id]
    let torso, limbs
    const rig = person(shirt, skin, true, (body, joints) => {
      torso = body
      limbs = joints
      const soft = (c, ...params) => piece(body, oval, c, ...params)
      const hair = 0x271b22
      const gold = 0xffba44
      if (id === 0) {
        // High bun, bright band and small crossbody bag.
        soft(hair, 0, 1.89, 0.09, 0.132, 0.136, 0.122)
        soft(0xec5639, 0, 1.82, 0.046, 0.15, 0.038, 0.142)
        soft(hair, 0, 1.636, 0.113, 0.159, 0.171, 0.101)
        box(body, 0x864432, 0.012, 1.189, -0.15, 0.024, 0.657, 0.02).rotation.z = -0.52
        box(body, 0x8c3e23, -0.148, 0.9, -0.137, 0.22, 0.168, 0.099)
        box(body, gold, -0.148, 0.916, -0.19, 0.056, 0.027, 0.01)
      }
      if (id === 1) {
        // Cap and contrast brim.
        soft(0x13244c, 0, 1.817, -0.021, 0.18, 0.126, 0.196)
        soft(0x0c514c, 0, 1.762, -0.167, 0.157, 0.025, 0.123)
        soft(0xf5ebdc, 0, 1.947, -0.015, 0.025, 0.014, 0.025)
        box(body, 0xf1eede, -0.105, 1.324, -0.138, 0.079, 0.068, 0.016)
      }
      if (id === 2) {
        // Dark curls and studio headphones.
        for (let k = 0; k < 9; k++) {
          const a = (k * TAU) / 9
          soft(hair, 0.123 * cos(a), 1.81 + 0.025 * sin(a * 3), 0.132 * sin(a), 0.073, 0.106, 0.077)
        }
        for (const side of [-1, 1]) {
          soft(0x292335, side * 0.164, 1.665, 0.014, 0.053, 0.087, 0.094)
          soft(gold, side * 0.193, 1.665, 0.014, 0.035, 0.066, 0.067)
        }
        box(body, 0x2e2533, 0, 1.935, 0, 0.258, 0.029, 0.048)
        for (const side of [-1, 1])
          box(body, 0x2e2533, 0.15 * side, 1.828, 0, 0.032, 0.239, 0.05).rotation.z = side * 0.35
      }
      if (id === 3) {
        // Long hair, hoop earrings, short jacket, gold pendant.
        soft(hair, 0, 1.55, 0.11, 0.183, 0.315, 0.128)
        for (const s of [-1, 1]) {
          soft(hair, 0.135 * s, 1.576, 0.045, 0.072, 0.271, 0.122).rotation.z = s * 0.16
          soft(0x391f21, 0.163 * s, 1.426, -0.008, 0.065, 0.157, 0.103)
          soft(gold, 0.137 * s, 1.578, -0.072, 0.026, 0.043, 0.023)
          box(body, 0xffdc9d, 0.041 * s, 1.4, -0.135, 0.012, 0.13, 0.015).rotation.z = -s * 0.54
        }
        soft(gold, 0, 1.334, -0.157, 0.029, 0.033, 0.015)
        soft(0xbc2d4c, 0, 1.582, -0.161, 0.044, 0.012, 0.011)
      }
    })
    rig.name = ['Mari', 'Leo', 'Andrés', 'Clara Vegas'][id]
    rig.scale.setScalar(size)
    mergeRigid(rig)
    const parts = { rig, torso, limbs }
    riders.set(id, parts)
    return parts
  }
  // A waving character and one floating arrow identify the waiting passenger
  // at street scale without adding another billboard or text prompt.
  const marker = group(scene)
  marker.visible = false
  for (const s of [-1, 1])
    box(marker, 0xffbd12, s * 0.115, 0, 0, 0.334, 0.111, 0.096).rotation.z = s * 0.61
  mergeRigid(marker)
  function waitingSpot(x, z) {
    const road = roadAt(x, z, undefined, 4.8)
    if (!Number.isFinite(road.d)) return { x, z }
    for (const offset of [0, 1.7, -1.7, 3.4, -3.4]) {
      for (const sign of [1, -1]) {
        const verge = sign * (road.w * 0.5 + 0.7)
        const u = road.x + verge * cos(road.a) + offset * sin(road.a)
        const v = road.z + verge * sin(road.a) - offset * cos(road.a)
        if (!obstructed(u, v, 0.34)) return { x: u, z: v }
      }
    }
    return { x, z }
  }
  const smoothStep = (a, b, v) => {
    const f = clamp((v - a) / (b - a), 0, 1)
    return f * f * (3 - 2 * f)
  }
  function wave(limbs, ms, amount) {
    const [arm, elbow] = limbs[0]
    arm.rotation.z -= amount * (2.23 + 0.23 * sin(ms * 0.008))
    arm.rotation.x += amount * 0.41
    elbow.rotation.x += amount * 0.68
  }
  function stageDoor(wait) {
    const c = cos(car.a),
      s = sin(car.a)
    const localX = (wait.x - car.x) * c + (wait.z - car.z) * s
    const localZ = (wait.z - car.z) * c - (wait.x - car.x) * s
    const preferred = localX >= 0 ? 1 : -1
    // Local x points out of the passenger door, z points towards the boot.
    // Prefer the curb, then test the swing, walk and camera for obstructions.
    let best
    for (const side of [preferred, -preferred]) {
      const point = (x, z) => [car.x + side * x * c - z * s, car.z + side * x * s + z * c]
      const blockedAt = (x, z) => obstructed(...point(x, z), 0.33)
      const startX = clamp(localX * side, 2.15, 2.65)
      const startZ = clamp(localZ, 1.16, 1.93)
      let score = side === preferred ? 0 : 1
      for (const [x, z] of [
        [1.25, 1.17],
        [1.58, 0.48],
        [1.96, 1.17],
        [startX, startZ],
      ])
        if (blockedAt(x, z)) score += 25
      for (const angle of [0.81, 1.02, 0.55]) {
        let cost = score
        for (let r = 2; r < 6; r += 0.6)
          if (blockedAt(0.78 + cos(angle) * r, 0.65 + sin(angle) * r)) cost += 3
        if (!best || cost < best.cost) best = { point, angle, side, startX, startZ, cost }
      }
    }
    return best
  }

  // A handoff owns its short cutaway, but never advances the mission or moves
  // the car. Scrubbing the same animation backwards gives a matching exit.
  function handoff({ rig, torso, limbs }, shot, ride, ms) {
    const { side, point, startX, startZ, angle } = shot
    const t = ride.pickup ? ride.progress : 1 - ride.progress
    const approach = smoothStep(0.015, 0.31, t)
    const pull = smoothStep(0.25, 0.47, t)
    const open = pull * (1 - smoothStep(0.8, 0.975, t))
    const turn = smoothStep(0.522, 0.755, t)
    const sit = smoothStep(0.45, 0.724, t)
    const duck = smoothStep(0.51, 0.65, t) * (1 - smoothStep(0.74, 0.905, t))
    const reach = smoothStep(0.16, 0.27, t) * (1 - smoothStep(0.42, 0.57, t))
    swing(side, open)
    // Stand clear of the moving leaf. Turn at the hips as one foot goes
    // through the doorway, then rotate both knees forward onto the seat.
    const x = startX + (1.27 - startX) * approach - 0.852 * turn
    const z = startZ + (1.228 - startZ) * approach - 0.53 * smoothStep(0.46, 0.64, t)
    const [u, v] = point(x, z)
    const heading = Math.atan2(startX - 1.27, startZ - 1.228)
    const face = ride.pickup ? heading : heading - Math.PI
    const twist = ride.pickup ? 1.51 : -1.51
    const turnToDoor = smoothStep(0.035, 0.235, t)
    const greeting = ride.pickup ? 3.36 : -2.58
    const yaw =
      greeting * (1 - turnToDoor) + (face + (twist - face) * smoothStep(0.16, 0.32, t)) * turnToDoor
    rig.visible = t < 0.969
    rig.position.set(u, auto.position.y, v)
    rig.rotation.y = -car.a + side * yaw * (1 - turn)
    const walking = sin(Math.PI * approach)
    rig.animate(approach * Math.PI * 3, 0.87 * walking)
    torso.rotation.x = -0.05 * walking - 0.51 * duck - 0.27 * sit - 0.17 * reach
    // Lean about the hips, not the origin beneath the shoes.
    torso.position.z = -0.84 * sin(torso.rotation.x)
    // Stay over the planted foot until the hips have cleared the sill.
    const drop = 0.17 * sit + 0.307 * smoothStep(0.586, 0.72, t)
    torso.position.y += 0.84 * (1 - cos(torso.rotation.x)) - drop
    for (const [arm, elbow, leg, calf, sign] of limbs) {
      arm.rotation.z = sign * 0.108
      // Bend both leg segments about the knees as the hips descend.
      const fold = Math.acos(1 - drop / 0.77)
      const knee = smoothStep(sign === side ? 0.448 : 0.594, sign === side ? 0.576 : 0.708, t)
      leg.rotation.x += fold + 0.445 * knee - torso.rotation.x
      calf.rotation.x -= 2 * fold - 0.335 * knee
      // Fold the feet behind the sill, with forearms resting above the knees.
      calf.visible = turn < (sign === side ? 0.43 : 0.51)
      leg.visible = turn < 0.72
      arm.rotation.x += 0.52 * sit - torso.rotation.x
      elbow.rotation.x += 1.15 * sit
      if (sign === side && ride.pickup) {
        arm.rotation.x += reach * (0.21 + 0.29 * (1 - pull))
        elbow.rotation.x += reach * 0.27
        arm.rotation.z -= side * pull * reach * 0.42
      }
    }
    wave(limbs, ms, 1 - smoothStep(0, 0.15, t))
    // Track the action from behind the open door. Keep the same horizontal
    // safe area when the camera is held vertically.
    const fx = 0.52 + 0.55 * (1 - turn) + 0.64 * (1 - approach)
    const fz = 0.72 + 0.32 * (1 - turn)
    const distance = Math.max(3.23, 2.13 / cam.aspect) + 0.52 * (1 - approach)
    const [cx, cz] = point(fx + distance * cos(angle), fz + distance * sin(angle))
    const [tx, tz] = point(fx, fz)
    cam.position.set(cx, auto.position.y + 1.68 - 0.24 * turn, cz)
    cam.lookAt(tx, auto.position.y + 0.956 - 0.118 * turn, tz)
    return atan2(tx - cx, cz - tz)
  }

  let current, shot, wait, lastX, lastZ
  return (ride, ms, yummy = false) => {
    for (const sticker of stickers) sticker.visible = yummy
    const action = Number.isFinite(ride?.progress)
    marker.visible = false
    if (current) current.rig.visible = false
    if (!action) {
      if (shot) swing(0, 0)
      shot = null
    }
    if (!ride || !looks[ride.id] || (!action && !ride.pickup)) return
    if (!action && hyp(car.x - ride.x, car.z - ride.z) > 105) return
    const actor = passenger(ride.id)
    if (current !== actor || ride.x !== lastX || ride.z !== lastZ) {
      current = actor
      lastX = ride.x
      lastZ = ride.z
      wait = waitingSpot(ride.x, ride.z)
      shot = null
    }
    if (action) {
      if (!shot) shot = stageDoor(wait)
      return handoff(actor, shot, ride, ms)
    }
    const { rig, torso, limbs } = actor
    const { x, z } = wait
    const d = hyp(car.x - x, car.z - z)
    rig.visible = true
    rig.position.set(x, walkingHeight(x, z), z)
    rig.rotation.y = atan2(x - car.x, z - car.z)
    rig.animate(ms * 0.004, 0.036)
    torso.position.z = 0
    for (const [arm, , leg, calf, sign] of limbs) {
      arm.rotation.z = sign * 0.108
      calf.visible = leg.visible = true
    }
    wave(limbs, ms, 1)
    marker.visible = true
    marker.position.set(x, rig.position.y + 2.39 + 0.094 * sin(ms * 0.004), z)
    marker.rotation.y = rig.rotation.y
    marker.scale.setScalar(clamp(d / 16, 1, 5))
  }
}
