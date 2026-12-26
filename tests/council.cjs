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
    await snap('gov')
    await click('pauseGov')
    await click('monthGov')
    assert((await page.innerText('#cMonth')).includes('Mes 2'))
    await click('fundGov')
    await click('policy22')
    assert(!(await page.innerText('#cTip')).includes('Prueba $4M'))
    await click('policy12')
    await click('policy02')
    await page.setViewportSize({ width: 390, height: 844 })
    await snap('govphone')
    await click('coach')
    await snap('govcoach')
    await click('hideCoach')
    await click('fastGov')
    await page.evaluate(() => {
      for (let i = 0; i < 200; i++) mayor.frame(0.25, performance.now())
    })
    await click('policy01')
    await page.evaluate(() => {
      for (let i = 0; i < 205; i++) mayor.frame(0.25, performance.now())
    })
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
