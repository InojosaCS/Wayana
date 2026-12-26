const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1190, height: 745 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(30000)
    await page.goto(require('url').pathToFileURL('Puerto-Ordaz.html').href)
    const click = (id) => page.click('[data-city="' + id + '"]')
    const snap = async (n) =>
      process.env.TRIP_SHOTS && page.screenshot({ path: process.env.TRIP_SHOTS + '/' + n + '.jpg' })
    await page.waitForSelector('#cMoney')
    assert((await page.innerText('#council')).includes('Ambos al máximo cuestan $2M extra'))
    await snap('gov')
    await click('pauseGov')
    await click('monthGov')
    assert((await page.innerText('#cMonth')).includes('Mes 2'))
    await click('fundGov')
    await click('policy22')
    assert(!(await page.innerText('#cTip')).includes('Prueba $4M'))
    await click('policy11')
    await click('policy01')
    await page.setViewportSize({ width: 390, height: 844 })
    await snap('govphone')
    await click('coach')
    await snap('govcoach')
    await click('hideCoach')
    for (let i = 0; i < 10; i++) {
      if (i === 2) assert((await page.innerText('#council')).includes('Demanda hasta mes 8'))
      if (i === 4) assert((await page.innerText('#council')).includes('Lluvia hasta mes 12'))
      if (i === 5) await click('policy12')
      if (i > 0) await click(i % 2 === 0 ? 'fundGov' : 'altGov')
      await click('nextGov')
      if (await page.locator('[data-city=seeFair]').count()) break
    }
    assert(await page.evaluate(() => JSON.parse(localStorage.getItem('wayana.council.1')).won))
    await page.reload()
    await page.waitForSelector('#cGoal')
    assert((await page.innerText('#cGoal')).includes('✓'))
    console.log('City hall win and saved term verified')
    await click('buildMode')
    await snap('govbuild')
    await click('govern')
    await click('govMap')
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.log(e)
  process.exitCode = 1
})
