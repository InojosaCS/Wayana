// Optional Chrome run against the actual bundled game. No state injection.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
async function run() {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1190, height: 745 } })
    page.setDefaultTimeout(15000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error' && /shader|WebGL/i.test(msg.text())) errors.push(msg.text())
    })
    await page.goto(require('url').pathToFileURL('Puerto-Ordaz.html').href)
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
    await click('pauseGov')
    await save('start')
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
    await adjust('education', 5)
    await adjust('police', 8)
    await adjust('fire', 4)
    await adjust('fire', 3)
    await page.setViewportSize({ width: 390, height: 844 })
    await save('phone')
    await click('section1')
    await adjust('transit', 9)
    await adjust('roads', 5)
    await adjust('power', 90)
    await adjust('water', 55)
    await adjust('water', 50)
    await adjust('fuel', 35)
    await adjust('fuel', 30)
    await click('section2')
    await adjust('tax', 12)
    await adjust('tax', 11)
    await adjust('crime', 25)
    await adjust('crime', 0)
    await page.click('#p-bets')
    await page.click('#p-border')
    await save('laws')
    await click('section3')
    assert.equal(await page.locator('.wTable output').count(), 14)
    await page.locator('#out-blackouts').scrollIntoViewIfNeeded()
    await click('whyGov')
    await click('closeGov')
    await page.setViewportSize({ width: 1190, height: 745 })
    for (let i = 0; i < 24 && !(await state()).won; i++) {
      await click('monthGov')
      if (await page.locator('[data-city=vote1]').isVisible()) {
        const event = (await state()).bulletin
        await save('news' + event)
        if (event === 0) {
          await page.reload()
          await page.waitForSelector('[data-city=vote1]')
          await click('vote1')
          await click('pauseGov')
        } else await click(event === -1 || event === 1 ? 'vote0' : 'vote1')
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
