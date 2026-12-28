// Chrome integration test. Advance time through the city tick, using the public
// buttons for every zoning and budget decision. No city state injection.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
async function test() {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1120, height: 740 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(7000)
    const snap = async (name) => {
      if (process.env.TRIP_SHOTS) {
        await page.waitForTimeout(750)
        await page.screenshot({ path: process.env.TRIP_SHOTS + '/mayor-' + name + '.jpg' })
      }
    }
    const button = (id) => page.click('[data-city="' + id + '"]')
    const advance = (seconds) =>
      page.evaluate((n) => {
        for (let j = 0; j < n * 4; j++) mayor.frame(0.25, performance.now() + j * 250)
      }, seconds)
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('wayana.mayor.1')))
    const build = async (i, z) => {
      await button('type' + z)
      await page.click('[data-lot="' + i + '"]')
      if (z === 4) await snap('bus')
      await button('build')
      assert.equal((await state()).zones[i], z)
    }
    await page.goto(pathToFileURL('Puerto-Ordaz.html').href + '#alcaldia')
    await page.waitForSelector('#mayor')
    await button('moreGov')
    await button('buildMode')
    await build(4, 0)
    await button('undo')
    assert.equal((await state()).zones[4], -1)
    await button('budget')
    await button('tax0')
    await build(4, 0)
    await build(11, 1)
    await button('type0')
    await page.click('[data-lot="2"]')
    assert.equal(await page.locator('[data-city="build"]').count(), 0)
    assert.match(await page.innerText('#mHint'), /Red llena/)
    assert.match(await page.innerText('#mInfo'), /2\/2/)
    await button('cancel')
    await build(2, 3)
    assert.doesNotMatch(await page.innerText('#mInfo'), /Luz/)
    await build(8, 4)
    await advance(40)
    await build(6, 5)
    await build(0, 0)
    await advance(40)
    await button('budget')
    await button('tax1')
    await build(3, 2)
    await build(7, 0)
    // Removing solar leaves two live connections and three dark buildings.
    const outages = () =>
      page.locator('#mLots .outage').evaluateAll((pins) => pins.map((pin) => +pin.dataset.lot))
    assert.deepEqual(await outages(), [])
    await page.click('[data-lot="2"]')
    await button('build')
    assert.deepEqual(await outages(), [4, 7, 11])
    assert.match(await page.innerText('#mInfo'), /3 sin luz/)
    await snap('outages')
    await button('area1')
    assert.deepEqual(await outages(), [])
    await button('area0')
    assert.deepEqual(await outages(), [4, 7, 11])
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForFunction(() =>
      [...document.querySelectorAll('#mLots .outage')].every((pin) => {
        const rect = pin.getBoundingClientRect()
        const lot = lots[+pin.dataset.lot]
        const [x, y] = projectMap(lot.x, lot.z)
        return (
          Math.abs(rect.left + rect.width / 2 - x) < 3 &&
          rect.bottom < y &&
          document
            .elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
            ?.closest('[data-lot]') === pin
        )
      })
    )
    await page.getByRole('button', { name: 'Comercio 12 sin luz' }).click()
    await snap('outage-phone')
    await page.click('#mHint [data-city="type3"]')
    assert.equal(await page.getAttribute('#mTools [data-city="type3"]', 'aria-pressed'), 'true')
    assert.equal((await state()).zones[11], 1)
    await page.click('[data-lot="2"]')
    await button('build')
    assert.deepEqual(await outages(), [])
    assert.doesNotMatch(await page.innerText('#mInfo'), /sin luz/)
    await button('undo')
    assert.deepEqual(await outages(), [4, 7, 11])
    await button('undo')
    assert.deepEqual(await outages(), [])
    await page.setViewportSize({ width: 1120, height: 740 })
    await advance(40)
    await build(5, 0)
    await build(9, 0)
    await build(10, 0)
    await advance(30)
    await snap('developed')
    await button('area1')
    await build(12, 0)
    await build(13, 2)
    await build(14, 3)
    await build(16, 0)
    await advance(220)
    console.log(await state())
    await snap('win')
    assert((await state()).won)
    await button('festival')
    await snap('festival')
    await page.click('#cityToggle')
    await page.click('#buildOpen')
    await button('area2')
    await build(21, 0)
    await page.reload()
    await page.waitForSelector('#mayor')
    await button('moreGov')
    await button('buildMode')
    assert.equal((await state()).zones[21], 0)
    await button('trip')
    await page.waitForSelector('#meters')
    const result = await page.evaluate(() => {
      let hits = 0,
        last = -100,
        ms = performance.now()
      const draw = scene3d.draw
      scene3d.draw = () => {}
      try {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp' }))
        for (let i = 0; i < 200; i++) {
          nightShift.frame(0.05, (ms += 50))
          if (!$('roadBump').hidden) {
            hits++
            last = car.x
            break
          }
        }
        window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowUp' }))
        return { hits, last }
      } finally {
        scene3d.draw = draw
      }
    })
    console.log(result)
    assert(result.hits)
    await snap('bump')
    await page.keyboard.press('m')
    await page.waitForSelector('#mayor')
    await button('trip')
    await page.waitForSelector('#meters')
    const cash = (await state()).cash
    await page.evaluate(() => {
      car.x = -827
      car.z = 2
    })
    await page.waitForSelector('#collect')
    await page.keyboard.press('t')
    await page.waitForSelector('#mayor')
    assert((await state()).trip)
    assert.equal((await state()).cash, cash + 5)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
test().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
