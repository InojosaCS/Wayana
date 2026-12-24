// Fixed photo viewpoints in the same space as the playable map. All distances in metres.
// The projection of the oblique archival photograph is approximate.
{
  // Each row begins with landmark, width, height. Street shots continue
  // with eye and target xyz and vertical FOV. Aerial shots have center xz,
  // yaw in radians, inclination in degrees and camera distance.
  const shots = reviewShots ?? [
    ['capilla', 1500, 500, 2014.84, 17, -389.43, 1964.64, 10.6, -439.64, 31.5],
    ['entrada', 1028, 570, 1855.1, 1.22, -373.14, 1871, 2.02, -370.32, 34],
    ['patio', 1024, 680, 1970.6, 3.5, -418.3, 2038, 1.54, -417.2, 30],
    ['campus', 717, 613],
  ]
  const output = $('status11')
  const resizeTest = (w, h) => {
    const { cam, renderer } = scene3d
    renderer.setPixelRatio(1)
    renderer.setSize(w, h, false)
    cam.aspect = w / h
    cam.updateProjectionMatrix()
  }
  const warmup = (p) => {
    for (let i = 0; i < 26; i++) scene3d.stream(p)
  }
  const saveView = async (name) => {
    const blob = await new Promise((r) => scene3d.renderer.domElement.toBlob(r, 'image/jpeg', 0.95))
    const res = await fetch(location.pathname + '-' + name + '.jpg', { method: 'POST', body: blob })
    if (!res.ok) throw Error(res.status)
  }
  $('snap11').onclick = async () => {
    const { scene, cam, renderer } = scene3d
    output.textContent = 'Preparing'
    driving = false
    eyeLevel = true
    viewYaw = 0
    for (const [name, w, h, ...pose] of shots) {
      output.textContent = 'Capturing ' + name
      resizeTest(w, h)
      if (!pose.length && name !== 'campus') {
        // Keep the avatar and the gameplay camera. Unlike the reference
        // poses, this catches obstructions behind the player's shoulder.
        eyeLevel = false
        cam.fov = 64
        cam.updateProjectionMatrix()
        const point = landmarkLinks.get('#pzo-' + name)
        const landing = walkArrival(point)
        if (!landing) throw Error('Blocked arrival at ' + point[0])
        Object.assign(player, landing)
        const bay = arrivalRoad(player.x,player.z)
        if (bay && hyp(bay.x-player.x,bay.z-player.z)>3.3) Object.assign(car,bay)
        viewPitch = landmarkPitch.get(point[0]) ?? 0.035
        warmup(player)
        scene3d.draw(0, 0)
      } else if (pose.length < 7) {
        const [x, z, yaw, tilt, distance] = name === 'campus' ? [2030, -453, 0.045, 40, 322] : pose
        centerX = x
        centerZ = z
        azimuth = yaw
        inclination = tilt
        zoomLevel = innerHeight / (2 * distance * Math.tan((17 * Math.PI) / 180))
        for (let i = 0; i < 40; i++) if (scene3d.aerial.render()?.pending === false) break
      } else {
        const [x, y, z, tx, ty, tz, fov] = pose
        Object.assign(player, { x, z, a: Math.atan2(tx - x, z - tz) })
        warmup(player)
        scene3d.draw(0, 0)
        cam.position.set(x, y, z)
        cam.lookAt(tx, ty, tz)
        cam.fov = fov
        cam.updateProjectionMatrix()
        renderer.render(scene, cam)
      }
      await saveView(name)
    }
    output.textContent = 'Saved views'
  }
  $('bench11').onclick = () => {
    $('bench11').disabled = true
    driving = true
    hoodView = false
    viewYaw = 0
    viewPitch = 0.05
    scene3d.cam.fov = 64
    resizeTest(1280, 720)
    const [x, z] = reviewShots ? [-911, 232] : [1824, -363.5]
    Object.assign(car, { x, z, a: Math.PI / 2 })
    warmup(car)
    let n = -60,
      last,
      rows = []
    function advance(now) {
      if (n > 0) rows.push([now - last, scene3d.metrics().draws, scene3d.metrics().triangles])
      if (n === 400) {
        const percentile = (i, p) =>
          rows.map((r) => r[i]).sort((a, b) => a - b)[Math.ceil(p * 400) - 1]
        output.textContent = JSON.stringify({
          fps: +(400000 / rows.reduce((s, r) => s + r[0], 0)).toFixed(1),
          p95: +percentile(0, 0.95).toFixed(2),
          calls: [percentile(1, 0.5), percentile(1, 0.95)],
          triangles: [percentile(2, 0.5), percentile(2, 0.95)],
        })
        $('bench11').disabled = false
        return
      }
      if (n % 50 === 0) output.textContent = 'Driving ' + n
      last = now
      car.x = x + Math.max(0, n) * 0.285
      scene3d.draw(1 / 60, (n + 60) * 8)
      n++
      requestAnimationFrame(advance)
    }
    requestAnimationFrame(advance)
  }
}
