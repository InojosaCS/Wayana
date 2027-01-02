// Optional Chrome run against the actual bundled game. No state injection.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
async function run() {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1190, height: 745 }, hasTouch: true })
    page.setDefaultTimeout(15000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error' && /shader|WebGL/i.test(msg.text())) errors.push(msg.text())
    })
    // A page opened from disk may not upload its own images to WebGL.
    await page.route('http://wayana.test/**', (route) =>
      route.fulfill({ path: 'dist' + new URL(route.request().url()).pathname })
    )
    await page.goto('http://wayana.test/index.html#alcaldia')
    const click = (id) => page.click('[data-city="' + id + '"]')
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('wayana.government.2')))
    const save = async (n) => {
      if (process.env.TRIP_SHOTS)
        await page.screenshot({ path: process.env.TRIP_SHOTS + '/city32' + n + '.jpg' })
    }
    const adjust = async (k, n) => {
      const slider = page.locator('#p-' + k)
      await slider.focus()
      const val = Number(await slider.inputValue())
      const step = Number(await slider.getAttribute('step'))
      for (let i = 0; i < Math.abs(val - n) / step; i++)
        await slider.press(n > val ? 'ArrowRight' : 'ArrowLeft')
      assert.equal(Number(await slider.inputValue()), n)
      assert.equal((await state()).settings[k], n)
    }
    assert.equal(await page.locator('#wClock:visible').count(), 0)
    await click('moreGov')
    await click('autoGov')
    await page.waitForSelector('#wClock:visible')
    await click('pauseGov')
    await save('start')
    await click('section1')
    const offer = page.locator('.wPlan [data-city=offerGov]')
    assert.match(await offer.innerText(), /70%/)
    assert.match(await page.innerText('.wPlan'), /★/)
    await click('offerGov')
    assert.equal((await state()).settings.power, 70)
    assert.equal((await state()).month, 1)
    assert.equal((await state()).readings.length, 0)
    assert.equal(await offer.count(), 0)
    const unchanged = await state()
    await click('yearGov')
    assert.equal(await page.locator('.yearReport section').count(), 3)
    assert.equal(await page.locator('.yearReport .plotPrior').count(), 3)
    assert.equal(
      await page.locator('.yearReport section').first().getAttribute('data-metric'),
      'blackouts'
    )
    assert.deepEqual(await state(), unchanged)
    await save('annual')
    await click('closeGov')
    await click('undoGov')
    assert.equal((await state()).settings.power, 40)
    assert.match(await offer.innerText(), /70%/)
    await adjust('power', 100)
    assert.match(await page.locator('.wPlan').innerText(), /★/)
    await click('monthGov')
    assert.equal((await state()).readings.length, 1)
    await click('districtGov')
    assert.equal(await page.locator('.districtLink .cityPlot').count(), 6)
    assert.equal(await page.locator('.districtLink.urgent').count(), 1)
    assert.equal(await page.locator('.districtLink .plotFuture').count(), 6)
    assert.equal((await page.locator('.districtLink .cityPlot.improves').count()) > 0, true)
    await click('closeGov')
    await adjust('power', 0)
    await click('monthGov')
    await click('forecastGov')
    const forecast = (
      await page
        .locator('[data-city=vote1] .timing strong,.sharedOutlook .timing strong')
        .allTextContents()
    ).map((t) => parseFloat(t.replace(',', '.')))
    assert.equal(forecast.length, 3)
    await click('vote1')
    assert.equal((await state()).metrics.commute, forecast[0])
    await click('monthGov')
    await save('warning')
    const endangered = await state()
    await click('extendGov')
    const extended = await state()
    assert.equal(extended.month, endangered.month + 1)
    assert.equal(extended.suspended, 0)
    assert.equal(extended.metrics.commute, forecast[1])
    assert.equal(extended.extension, true)
    await click('monthGov')
    assert.equal(await page.locator('[data-city=extendGov]').count(), 0)
    await click('neighbour0')
    assert.equal((await state()).month, extended.month)
    await click('monthGov')
    await click('acceptGov')
    assert.equal((await state()).suspended, 1)
    assert.equal((await state()).metrics.commute, forecast[2])
    console.log('Unare now, next close and deadline matched', forecast)
    await click('moreGov')
    await click('resetGov')
    await click('confirmGov')
    assert.equal(await page.locator('#wClock:visible').count(), 0)
    await click('districtGov')
    await click('neighbour1')
    assert.equal((await state()).priority, 1)
    await save('districts')
    await click('neighbour0')
    assert.equal(await page.locator('#p-power').count(), 1)
    await click('section0')
    await adjust('health', 5)
    await click('undoGov')
    assert.equal((await state()).settings.health, 4)
    await adjust('health', 4)
    await adjust('education', 6)
    await adjust('police', 8)
    await adjust('fire', 4)
    await adjust('fire', 7)
    await page.setViewportSize({ width: 390, height: 844 })
    await save('phone')
    await click('section1')
    await adjust('transit', 9)
    await adjust('roads', 3)
    await adjust('power', 90)
    await adjust('water', 55)
    await adjust('water', 90)
    await adjust('fuel', 35)
    await adjust('fuel', 30)
    await click('section2')
    await adjust('tax', 12)
    await adjust('tax', 12)
    await adjust('crime', 25)
    await adjust('crime', 0)
    const beforeSwitch = await page.locator('#p-bets').boundingBox()
    await page.click('#p-bets')
    assert.equal((await state()).settings.bets, 1)
    assert.deepEqual(await page.locator('#p-bets').boundingBox(), beforeSwitch)
    await page.tap('#p-border')
    assert.equal((await state()).settings.border, 1)
    await save('laws')
    await click('section3')
    assert.equal(await page.locator('.wTable output').count(), 14)
    await page.locator('#out-blackouts').scrollIntoViewIfNeeded()
    await click('whyGov')
    await click('closeGov')
    await page.setViewportSize({ width: 1190, height: 745 })
    let expected = []
    const compareTiming = async (offset) => {
      if (!expected.length) return
      const snapshot = await state()
      const metric = expected[0]
      // The third reading is the deadline or first successful close, which can be three months away.
      if (offset > 1 && offset !== expected.horizon) return
      assert.equal(snapshot.metrics[metric], expected[1 + Math.min(offset, 2)])
      if (offset === expected.horizon) expected = []
    }
    for (let i = 0; i < 36 && !(await state()).won; i++) {
      await click('monthGov')
      if (await page.locator('[data-city=acceptGov]').isVisible()) await click('acceptGov')
      if (expected.length) await compareTiming((await state()).month - expected.start)
      if (await page.locator('[data-city=vote1]').isVisible()) {
        const event = (await state()).bulletin
        await click('forecastGov')
        if (event === -1) {
          assert.match(await page.innerText('.wConsequence'), /Próximo apoyo/)
        }
        const snapshot = await state()
        const key = ['blackouts', 'commute', 'robbery', 'literacy', 'water', 'response'][
          snapshot.petition
        ]
        const button = event === -1 || event === 1 ? 'vote0' : 'vote1'
        const readings = await page
          .locator('[data-city=' + button + '] .timing strong,.sharedOutlook .timing strong')
          .allTextContents()
        if (readings.length) {
          expected = [key, ...readings.map((t) => parseFloat(t.replace(',', '.')))]
          expected.start = snapshot.month
          const caption = await page
            .locator('[data-city=' + button + '] .timing,.sharedOutlook .timing')
            .innerText()
          expected.horizon = Number(caption.match(/En (\d+) meses/)?.[1] || 1)
          console.log('Forecast', expected)
        }
        await save('news' + event)
        if (event === 0) {
          await page.reload()
          await page.waitForSelector('[data-city=vote1]')
          await click('vote1')
          assert.equal(await page.locator('#wClock:visible').count(), 0)
        } else await click(button)
        await compareTiming(0)
      }
    }
    const before = await state()
    console.log('Saved', before.month, before.cash, before.metrics.approval)
    assert(before.debated)
    assert(before.won)
    await save('won')
    await page.reload()
    await page.waitForSelector('#wGoal')
    assert.match(await page.innerText('#wGoal'), /✓/)
    assert.deepEqual((await state()).settings, before.settings)
    await click('moreGov')
    await click('langGov')
    assert.match(await page.innerText('.wTabs'), /Services/)
    await click('driveNow')
    await page.waitForSelector('[data-turno="pick-date"]')
    assert.deepEqual(errors, [])
    console.log(
      '11 sliders, 2 laws, 14 outcomes, undo, win, save, English and mission launch verified.'
    )
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
