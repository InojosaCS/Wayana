// Test fixture appended to a separate offline build. The release never
// includes it. Use a separate origin from your real save.
{
  const bar = document.createElement('div')
  bar.style.cssText =
    'position:fixed;left:4px;top:70%;z-index:110;background:white;display:flex;flex-wrap:wrap;max-width:72vw'
  document.body.appendChild(bar)
  const stops = [
    ['Mamy', 0, 0.34],
    ['Banks', -240, 0.24],
    ['Guri', -451, -0.38],
    ['Merú', -610, 0.27],
    ['II', -706, -0.39, true],
    ['I', -506, -0.4, true],
    ['Plaza', -175, -0.24, true],
  ]
  const output = document.createElement('output')
  function rig(x, yaw = 0, east = false) {
    const road = city.roads.find(
      ([n, w, b, p]) => n === (east ? 'Calle Caura' : 'Calle Cuchivero') && p.length === 4
    )
    const [x0, z0, x1, z1] = road[3]
    const a = atan2(x1 - x0, z0 - z1),
      z = z0 + ((x - x0) * (z1 - z0)) / (x1 - x0)
    driving = true
    Object.assign(car, { x: x + 2.15 * cos(a), z: z + 2.15 * sin(a), a })
    if (full) showMap(false)
    viewPitch = 0.055
    viewYaw = yaw
  }
  function control(text, action) {
    const btn = document.createElement('button')
    btn.textContent = text
    btn.style.cssText = 'padding:6px;color:black'
    btn.onclick = () => {
      stop()
      action()
    }
    bar.appendChild(btn)
  }
  for (const [label, ...args] of stops) control(label, () => rig(...args))
  control('Bridge', () => {
    showMap(true)
    driveAltaVista()
  })
  control('Walkway', () => {
    showMap(true)
    driveAltaVista()
    car.x += 85 * sin(car.a)
    car.z -= 85 * cos(car.a)
  })
  let busy = false
  // The same 400-frame run through secondary blocks, away from Alta Vista.
  // Keep endpoints fixed to the surveyed carriageway for cross-version checks.
  function unare(frame) {
    const t = frame / 400
    const a = atan2(-558.6, 6.7)
    driving = true
    Object.assign(car, {
      x: -3766.8 - t * 558.6 + 1.55 * cos(a),
      z: 2681.9 - t * 6.7 + 1.55 * sin(a),
      a,
    })
    if (full) showMap(false)
    viewPitch = 0.055
    viewYaw = 0
  }
  control('Drive benchmark', () => run((i) => rig(56 - i * 2)))
  control('Unare', () => run(unare))
  function run(place) {
    if (busy) return
    busy = true
    output.textContent = 'Running'
    let frame = -48,
      last,
      rows = []
    const draw = scene3d.draw
    scene3d.draw = (dt, now) => {
      draw(dt, now)
      sample(now)
    }
    function sample(now) {
      if (frame > 0) rows.push([now - last, scene3d.metrics().draws, scene3d.metrics().triangles])
      if (frame === 400) {
        const percentile = (col, p) =>
          rows.map((row) => row[col]).sort((a, b) => a - b)[Math.ceil(p * rows.length) - 1]
        output.textContent = `400 frames · ${(400000 / rows.reduce((s, r) => s + r[0], 0)).toFixed(1)} fps · p95 ${percentile(0, 0.95).toFixed(1)} ms · p50/p95 draws ${percentile(1, 0.5)}/${percentile(1, 0.95)} · triangles ${percentile(2, 0.5)}/${percentile(2, 0.95)}`
        busy = false
        scene3d.draw = draw
        return
      }
      last = now
      place(Math.max(frame, 0))
      frame++
    }
    place(0)
  }
  bar.appendChild(output)
}
