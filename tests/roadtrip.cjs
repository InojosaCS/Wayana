// Test-only virtual keyboard driver. The bundled game has no driving assistance.
const { chromium } = require('playwright')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    for (let mission of ['bachillerato', 'cita', 'longTrip']) {
      const page = await browser.newPage({ viewport: { width: 1152, height: 720 } })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'log') console.log(m.text())
      })
      await page.goto(
        require('url').pathToFileURL('Puerto-Ordaz.html').href +
          '#' +
          (mission === 'longTrip' ? 'cita' : mission)
      )
      await page.waitForSelector('[data-turno=drive]')
      await page.evaluate(
        (route) => {
          const frame = nightShift.frame
          nightShift.frame = () => {}
          const old = missionGPS
          let nav
          missionGPS = (...args) => {
            nav = old(...args)
            return nav
          }
          document.querySelector('[data-turno=' + route + ']').click()
          const draw = scene3d.draw
          scene3d.draw = () => {}
          let now = performance.now()
          let goal = null,
            index = 1,
            path = [],
            stalled = 0
          const change = (code, down) =>
            window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
          for (let i = 0; i < 20000; i++) {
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

            if (i > 0 && i % 500 === 0 && dist(path[index]) > 200) throw Error('Off route')
          }
          scene3d.draw = draw
          frame(0.01, now + 10)
          if (!document.querySelector('[data-turno="answer0"], [data-turno="replay"]'))
            throw Error('Driver failed to reach destination')
        },
        mission === 'longTrip' ? 'longTrip' : 'drive'
      )
      if (errors.length) throw Error(errors.join(' '))
      await page.close()
    }
  } finally {
    await browser.close()
  }
})()
