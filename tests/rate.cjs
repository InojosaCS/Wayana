// Optional Chrome test. Every quote is mocked and each page has its own storage.
const assert = require('node:assert/strict')
const { existsSync } = require('node:fs')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')

const url = pathToFileURL(
  existsSync('dist/index.html') ? 'dist/index.html' : 'Puerto-Ordaz.html'
).href
const api = 'https://ve.dolarapi.com/v1/dolares/oficial'
const vet = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas' })
const date = (days) => vet.format(Date.now() + days * 86400000) + 'T00:00:00-04:00'
const quote = { moneda: 'USD', fuente: 'oficial', promedio: 1234.5678, fechaActualizacion: date(0) }
const strip = '#mapStats .bcvStat'
const cue = '#nightShift.missionCue'

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const errors = []
  async function open(data, reducedMotion = 'no-preference') {
    const page = await browser.newPage({ hasTouch: true, reducedMotion })
    page.setDefaultTimeout(10000)
    page.on('pageerror', (e) => errors.push(e.message))
    const request = page.waitForRequest(api)
    await page.route(api, (route) => {
      return data
        ? route.fulfill({ json: data, headers: { 'Access-Control-Allow-Origin': '*' } })
        : route.abort()
    })
    await Promise.all([page.goto(url), request])
    await page.waitForSelector('#mapStats')
    if (data !== quote) await page.waitForLoadState('networkidle')
    return page
  }
  try {
    for (const mode of ['no-preference', 'reduce']) {
      const page = await open(quote, mode)
      const pulse = await page
        .locator('#nightShift')
        .evaluate((el) => el.getAnimations({ subtree: true }).some((a) => a instanceof CSSAnimation))
      assert.equal(pulse, mode === 'no-preference')
      if (pulse) {
        assert(await page.isVisible(cue))
        await page.keyboard.press('Shift')
      } else {
        await page.tap('#mapStats')
        await page.waitForSelector('#wBCV')
      }
      assert.equal(await page.locator(cue).count(), 0)
      if (!pulse) await page.keyboard.press('Escape')

      for (const lang of ['es', 'en']) {
        await page.evaluate((l) => changeLanguage(l), lang)
        await page.waitForFunction(
          (sel) => /\d/.test(document.querySelector(sel)?.textContent),
          strip
        )
        const [short, full] = await page.evaluate(
          ([locale, value]) =>
            [2, 4].map((maximumFractionDigits) =>
              value.toLocaleString(locale, { maximumFractionDigits })
            ),
          [lang === 'es' ? 'es-VE' : 'en-US', quote.promedio]
        )
        for (const [width, height] of [
          [1366, 768],
          [320, 568],
          [500, 680],
          [501, 680],
          [568, 320],
          [660, 375],
          [680, 390],
        ]) {
          await page.setViewportSize({ width, height })
          await page.waitForSelector(strip)
          assert.equal(await page.innerText(strip + ' b'), short, [lang, width])
          const fits = await page.locator('#mapStats').evaluate((el) => {
            const r = el.getBoundingClientRect()
            return (
              el.scrollWidth <= el.clientWidth + 1 &&
              r.left >= 0 &&
              r.right <= innerWidth &&
              ['finder', 'mapOptions'].every((id) => {
                const b = document.getElementById(id).getBoundingClientRect()
                return b.right <= r.left || b.left >= r.right || b.top >= r.bottom
              })
            )
          })
          assert(fits, [lang, width, height])
        }
        await page.tap('#mapStats')
        await page.waitForSelector('#wBCV')
        assert((await page.innerText('#wBCV')).includes(full))
        await page.keyboard.press('Escape')
        await page.waitForSelector('#mapStats')
        assert.equal(await page.locator(cue).count(), 0)
      }
      await page.close()
    }
    for (const data of [
      null,
      {},
      { ...quote, fechaActualizacion: date(30) },
      { ...quote, fechaActualizacion: date(-8) },
      { ...quote, promedio: -1234.5678 },
      { ...quote, fechaActualizacion: undefined },
    ]) {
      const page = await open(data, 'reduce')
      assert.equal(await page.innerText(strip + ' b'), '—')
      await page.tap('#mapStats')
      await page.waitForSelector('.wTable')
      assert.match(await page.innerText('#wBCV strong'), /—$/)
      await page.keyboard.press('Escape')
      await page.waitForSelector('#nightShift')
      await page.close()
    }
    assert.deepEqual(errors, [])
    console.log('BCV quote, invalid data, map layout, mission cue and reduced motion verified.')
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
