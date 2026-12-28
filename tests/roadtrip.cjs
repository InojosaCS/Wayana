// Test-only virtual keyboard driver. The bundled game has no driving assistance.
const { chromium } = require('playwright')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    for (const mission of ['bachillerato', 'cita']) {
      const page = await browser.newPage({ viewport: { width: 1152, height: 720 } })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'log') console.log(m.text())
      })
      await page.goto(require('url').pathToFileURL('Puerto-Ordaz.html').href + '#' + mission)
      await page.waitForSelector('[data-turno=drive]')
      await page.evaluate(() => {
        const frame = nightShift.frame
        nightShift.frame = () => {}
        const old = missionGPS
        let nav
        missionGPS = (...args) => {
          nav = old(...args)
          return nav
        }
        document.querySelector('[data-turno=drive]').click()
        const draw = scene3d.draw
        scene3d.draw = () => {}
        let now = performance.now()
        let goal = null,
          index = 1,
          path = [],
          stalled = 0
        const change = (code, down) =>
          window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
        // Allow for the stadium-to-club drive across town in Tres carreritas.
        const maxFrames = location.hash === '#cita' ? 32000 : 20000
        for (let i = 0; i < maxFrames; i++) {
          if (document.querySelector('#turno.handoff')) {
            frame(0.05, (now += 50))
            continue
          }
          if (!document.querySelector('#turno.trip')) break
          if (nav.arrived(car)) {
            console.log('Reached ' + nav.name + ' at ' + i / 20 + 's')
            change('KeyT', true)
            change('KeyT', false)
            continue
          }
          if (goal !== nav) {
            goal = nav
            path = nav.route(car).points
            index = 1
            console.log('Starting ' + nav.name + ' ' + Math.round(path.at(-1).d) + 'm')
          }
          const dist = (p) => Math.hypot(car.x - p.x, car.z - p.z)
          while (index < path.length - 1 && dist(path[index]) < 4.3) index++
          const p = path[index],
            next = path[index + 1],
            d = dist(p)
          const heading = Math.atan2(p.x - car.x, car.z - p.z) - car.a
          const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a))
          let turn = norm(heading),
            v = 24
          if (next && d < 26) v = Math.min(24, Math.sqrt(42 * Math.max(0, d - 6) + 25))
          if (Math.abs(turn) > 0.35) v = 4.5
          if (stalled > 16) {
            stalled = -25
          }
          if (stalled < 0) {
            stalled++
            v = -5
            turn = -turn
          } else if (speed < 0.3) stalled++
          else stalled = 0
          change('KeyW', v > 0 && speed < v)
          change('KeyS', v < 0)
          change('Space', speed > v + 1 && v > 0)
          change('KeyA', turn < -0.045)
          change('KeyD', turn > 0.045)
          frame(0.05, (now += 50))

          // A long avenue can be over 200 m between intersections. Measure
          // departure from the active road segment, not distance to its end.
          const prev = path[index - 1]
          const dx = p.x - prev.x,
            dz = p.z - prev.z
          const t = Math.max(
            0,
            Math.min(1, ((car.x - prev.x) * dx + (car.z - prev.z) * dz) / (dx * dx + dz * dz || 1))
          )
          const error = dist({ x: prev.x + t * dx, z: prev.z + t * dz })
          if (i % 500 === 0 && d > 200)
            console.log('Long block', Math.round(d), 'm left,', error.toFixed(1), 'm off line')
          if (error > 24) throw Error('Off route by ' + error.toFixed(2) + ' m near ' + nav.name)
        }
        scene3d.draw = draw
        frame(0.01, now + 10)
        if (!document.querySelector('[data-turno="answer0"], [data-turno="replay"]'))
          throw Error('Driver failed to reach destination')
      })
      if (errors.length) throw Error(errors.join(' '))
      await page.close()
    }
  } finally {
    await browser.close()
  }
})()
