// Optional real-time browser smoke test. Requires Chrome and Playwright.
// Real keyboard driving followed by independent arrival boundary checks.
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
    const pose = () => page.evaluate(() => ({ ...car, speed }))
    const shot = async (name) => {
      if (process.env.TRIP_SHOTS)
        await page.screenshot({ path: process.env.TRIP_SHOTS + '/' + name + '.jpg' })
    }
    if (await page.locator('#mayor').count())
      await page.click('[data-city=govMap]:visible, #fairExit:visible')
    await page.click('#nightShift')
    await tap('drive')
    const clock = await page.evaluate(() => elapsed)
    const initial = await pose()
    await page.waitForTimeout(1400)
    assert.deepEqual(await pose(), initial)
    assert((await page.evaluate(() => elapsed)) > clock)
    await shot('manual')
    await tap('zoom')
    await shot('wide')
    await tap('zoom')
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => speed > 6, null, { timeout: 8000 })
    await page.keyboard.down('ArrowRight')
    await page.waitForFunction(() => car.a > -1.55, null, { timeout: 8000 })
    await page.keyboard.up('ArrowRight')
    await page.keyboard.up('ArrowUp')
    const turned = await pose()
    assert(turned.x < initial.x && turned.a > initial.a)
    await page.keyboard.down('Space')
    await page.waitForFunction(() => speed === 0, null, { timeout: 6000 })
    await page.keyboard.up('Space')
    await page.keyboard.down('ArrowDown')
    await page.waitForFunction(() => speed < -3, null, { timeout: 6000 })
    const backwards = await pose()
    await page.keyboard.down('ArrowRight')
    await page.waitForFunction((a) => car.a < a - 0.15, backwards.a, { timeout: 6000 })
    await page.keyboard.up('ArrowRight')
    await page.keyboard.up('ArrowDown')
    assert((await pose()).x > backwards.x)
    await tap('pause')
    const saved = await pose()
    console.log({ initial, turned, backwards, saved })
    await tap('map')
    assert(await page.locator('#atlas').isVisible())
    if (await page.locator('#mayor').count())
      await page.click('[data-city=govMap]:visible, #fairExit:visible')
    await page.click('#nightShift')
    await tap('continue')
    assert.deepEqual(await pose(), saved)
    for (let i = 0; i < 3; i++) {
      // Approach from different compass directions without touching intermediate streets.
      await page.evaluate((i) => {
        const [, x, z] = sites[[2, 8, 4][i]]
        Object.assign(car, { x: x + 130 * Math.cos(i * 2), z: z + 130 * Math.sin(i * 2) })
      }, i)
      await page.waitForSelector('#collect:visible', { timeout: 4000 })
      assert.equal(await page.locator('[data-turno="0"]').count(), 0)
      if (i === 1) await tap('collect')
      else await page.keyboard.press('t')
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
