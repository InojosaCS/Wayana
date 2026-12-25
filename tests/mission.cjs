// Optional real-time browser smoke test. Requires Chrome and Playwright.
// No simulated clock, game-state injection or frame skipping.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
async function verifyTrip() {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 680 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(process.env.TRIP_URL || pathToFileURL('Puerto-Ordaz.html').href)
    const tap = (id) =>
      page
        .locator('[data-turno="' + id + '"]')
        .first()
        .click({ timeout: 8000 })
    const distance = async () =>
      Number((await page.locator('#meters').innerText()).split(' m')[0].replace(/\D/g, ''))
    await page.click('#nightShift')
    assert.equal(await page.locator('.itinerary li').count(), 3)
    await tap('drive')
    await page.waitForTimeout(2900)
    const initial = await distance()
    await page.waitForTimeout(2000)
    const cruising = await distance()
    assert(cruising < initial)
    await page.keyboard.down('ArrowDown')
    await page.waitForTimeout(3800)
    assert((await distance()) > cruising)
    await page.keyboard.up('ArrowDown')
    await tap('map')
    assert(await page.locator('#atlas').isVisible())
    await page.click('#nightShift')
    await tap('continue')
    for (let i = 0; i < 3; i++) {
      let old = Infinity
      for (let j = 0; j < 45; j++) {
        await page.waitForTimeout(10000)
        if (await page.locator('[data-turno="0"]').count()) break
        const remaining = await distance()
        assert(remaining < old, 'Route stopped at ' + remaining + ' m')
        old = remaining
      }
      console.log('Arrived', i + 1)
      await tap(i === 1 ? '1' : '0')
      if (i < 2) await tap('next')
    }
    await page.locator('#turno footer button').click()
    assert(await page.locator('#atlas').isVisible())
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
verifyTrip().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
