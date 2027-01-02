// Prepares the street while the player is looking at the map.
//
// A browser that has never opened Wayana must link about fifty shader programs
// before the first street frame. Doing that on the tap of "Calle" froze the
// page for several seconds. The world instead describes the work as a generator
// (see rehearse in city.js) and this runner takes one step per quiet moment.
// A step may yield a promise to wait for the graphics driver.
//
// Three.js has compileAsync, but it throws from a timer, and never settles, when
// a material is disposed while its program links. Leaving the map does just that.
function linkScene(renderer, scene, camera) {
  const waiting = renderer.compile(scene, camera)
  return new Promise((done) => {
    function poll() {
      for (const material of waiting) {
        const program = renderer.properties.get(material).currentProgram
        if (!program || program.isReady()) waiting.delete(material)
      }
      if (waiting.size) setTimeout(poll, 10)
      else done()
    }
    poll()
  })
}
const rehearsal = (() => {
  const QUIET = 350
  let steps = null,
    scheduled = false,
    touched = -Infinity
  const touch = () => (touched = performance.now())
  for (const type of ['pointerdown', 'pointerup', 'wheel', 'keydown'])
    addEventListener(type, touch, { capture: true, passive: true })
  addEventListener('pointermove', (e) => e.buttons && touch(), { capture: true, passive: true })

  // Safari has no requestIdleCallback.
  const whenIdle = globalThis.requestIdleCallback
    ? (work) => requestIdleCallback(work, { timeout: 250 })
    : (work) => setTimeout(work, 120)
  function schedule() {
    if (scheduled || !steps) return
    scheduled = true
    whenIdle(advance)
  }
  function advance() {
    scheduled = false
    // On the street the real frames do this work. Resume with the next map.
    if (!full || raceStartedAt !== null) return
    const calm = touched + QUIET - performance.now()
    if (calm > 0) return setTimeout(schedule, calm)
    const { done, value } = steps.next()
    if (done) steps = null
    else {
      // Map frames keep calling resume() while the driver links. Hold them off.
      scheduled = true
      Promise.resolve(value).then(() => {
        scheduled = false
        schedule()
      })
    }
  }
  let begun = false
  return {
    // Called after every map frame. The first one starts it, before the distant
    // tiles, since linking runs beside them in the graphics process.
    resume() {
      if (!begun && scene3d) {
        begun = true
        steps = scene3d.rehearse()
      }
      schedule()
    },
  }
})()
