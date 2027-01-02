// Optional Chrome integration tests on the offline game. Uses a fresh browser profile.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({
      viewport: { width: 1366, height: 768 },
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(10000)
    const click = (sel) => page.locator(sel).click()
    const tap = (sel) => page.locator(sel).tap()
    const key = (k) => page.keyboard.press(k)
    const city = (id) => click('[data-city="' + id + '"]:visible')
    const trip = (id) => click('[data-turno="' + id + '"]:visible')
    const shown = async (sel) => assert(await page.locator(sel).isVisible(), sel + ' must be visible')
    const hidden = async (sel) =>
      assert(!(await page.locator(sel).isVisible()), sel + ' must be hidden')
    const shot = async (id) => {
      if (process.env.TRIP_SHOTS)
        await page.screenshot({ path: process.env.TRIP_SHOTS + '/' + id + '.jpg', quality: 93 })
    }
    const setSize = (width, height) => page.setViewportSize({ width, height })
    const wide = () => setSize(1366, 768)
    await page.goto(pathToFileURL('dist/index.html').href)
    await page.waitForSelector('#cityToggle')
    await page.evaluate(() => document.fonts.ready)
    const sizes = [
      [320, 568],
      [344, 660],
      [360, 800],
      [375, 667],
      [390, 844],
      [412, 915],
      [428, 926],
      [500, 700],
      [540, 720],
      [568, 320],
      [640, 360],
      [667, 375],
      [740, 360],
      [812, 375],
      [844, 390],
      [932, 430],
      [768, 1024],
      [820, 1180],
      [960, 540],
      [1024, 768],
      [1180, 820],
      [1280, 720],
      [1366, 768],
      [1440, 900],
      [1920, 1080],
    ]
    let layouts = 0
    const audit = async (name) => {
      for (const lang of ['es', 'en']) {
        await page.evaluate((lang) => changeLanguage(lang), lang)
        for (const [w, h] of sizes) {
          await setSize(w, h)
          const violations = await page.evaluate(() => {
            const controls = [
              'cityToggle',
              'albumOpen',
              'nightShift',
              'mapStats',
              'finder',
              'mapOptions',
              'allMissions',
              'views',
            ]
              .map((id) => document.getElementById(id))
              .filter((el) => !el.hidden && (el.id !== 'albumOpen' || el.offsetWidth))
            const issues = []
            for (const [i, el] of controls.entries()) {
              const r = el.getBoundingClientRect()
              if (
                r.left < 0 ||
                r.right > innerWidth + 0.5 ||
                r.top < 0 ||
                r.bottom > innerHeight ||
                r.height < 44 ||
                r.width < 44 ||
                el.scrollWidth > el.clientWidth + 1 ||
                el.scrollHeight > el.clientHeight + 1
              )
                issues.push([
                  el.id,
                  r.toJSON(),
                  el.scrollWidth,
                  el.clientWidth,
                  el.scrollHeight,
                  el.clientHeight,
                ])
              for (const other of controls.slice(0, i)) {
                const t = other.getBoundingClientRect()
                if (
                  r.left < t.right + 3 &&
                  r.right > t.left - 3 &&
                  r.top < t.bottom &&
                  r.bottom > t.top
                )
                  issues.push(['overlap', el.id, other.id])
              }
              const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
              if (!el.contains(hit)) issues.push(['covered', el.id, hit?.id])
            }
            return issues
          })
          if (violations.length) errors.push([name, lang, w, h, violations])
          layouts++
        }
      }
      await wide()
      await page.evaluate(() => changeLanguage('es'))
      console.log(
        name,
        layouts,
        'cumulative layouts',
        errors.length,
        'issues',
        JSON.stringify(errors.slice(-2))
      )
    }
    await hidden('#cityMenu')
    await hidden('#mapToolsPanel')
    await shot('map')
    await audit('fresh')
    await page.focus('#cityToggle')
    await key('Space')
    await shown('#cityMenu')
    await shot('mayor-menu')
    await page.touchscreen.tap(588, 318)
    await hidden('#cityMenu')
    await hidden('#mapDetail')
    await click('#cityToggle')
    await key('ArrowUp')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'nextVote')
    await key('Escape')
    await hidden('#cityMenu')
    await shown('#atlas')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'cityToggle')
    await key('Enter')
    await key('ArrowDown')
    await key('Enter')
    await shown('#wGoal')
    await hidden('#wClock')
    const back = await page.locator('[data-city=govMap]').boundingBox()
    assert(back.x < 48 && back.y < 48)
    await hidden('#wBalance')
    assert.equal(await page.locator('.wEffect:visible').count(), 0)
    await shot('budget')
    await page.focus('#p-health')
    await key('ArrowRight')
    await shown('#out-health')
    assert.equal(await page.locator('.wEffect:visible').count(), 1)
    await shot('budget-active')
    await city('monthGov')
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('wayana.government.2')))
    await city('govMap')
    assert((await page.innerText('#mapStats')).includes(saved.cash.toLocaleString('es-VE')))
    await click('#mapStats')
    assert.equal(await page.locator('.wTable output').count(), 14)
    await shown('#wBalance')
    await key('Escape')
    await shown('#cityToggle')
    await tap('#cityToggle')
    await tap('#districtOpen')
    await shown('#wSheet')
    await shot('districts')
    await key('Escape')
    await hidden('#wSheet')
    await city('govMap')
    await tap('#mapOptions')
    await shown('#mapToolsPanel')
    await shot('tools')
    await click('#lang [lang=en]')
    assert.match(await page.innerText('#nightShift'), /Choose mission/)
    await click('#lang [lang=es]')
    await click('#zoomIn')
    await click('#zoomOut')
    await click('#servicesMap')
    await hidden('#mapToolsPanel')
    assert(await page.evaluate(() => issueView))
    await key('Escape')
    await shown('#atlas')
    assert(!(await page.evaluate(() => issueView)))
    await hidden('#mapToolsPanel')
    await shown('#toStreet')
    await tap('#toStreet')
    assert.equal(await page.getAttribute('#toStreet', 'aria-pressed'), 'true')
    await shown('#hud')
    await shown('#toMap')
    await hidden('#mapActions')
    await hidden('#stat')
    await hidden('#mission')
    // Key hints are hidden on a phone. The gear still leads to them.
    await hidden('#controls')
    await tap('.gear')
    await tap('[data-act=help]')
    await shown('#popup summary')
    await tap('#popup summary')
    await shown('#popup details p:first-of-type')
    await key('Escape')
    await click('#toMap')
    await hidden('#mapToolsPanel')
    await tap('.fieldbox')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'search')
    await page.keyboard.type('Loyola')
    await shown('#matches')
    await key('Enter')
    await shown('#mapDetail')
    await hidden('#cityToggle')
    await click('#mapDetail .dismiss')
    await shown('#cityToggle')
    await setSize(390, 844)
    await tap('#cityToggle')
    await shot('phone-menu')
    await tap('#cityToggle')
    await tap('#nightShift')
    await hidden('#views')
    await shot('phone-missions')
    await trip('pick-school')
    await trip('drive')
    await shown('#routeBox')
    await shot('phone-driving')
    await key('m')
    await shown('#allMissions')
    await audit('paused')
    await click('#allMissions')
    await trip('map')
    await click('#nightShift')
    await shown('#routeBox')
    await key('m')
    await page.reload()
    await page.waitForSelector('#cityToggle')
    await hidden('#allMissions')
    await page.evaluate(() => {
      localStorage.setItem(
        'wayana.trips.1',
        JSON.stringify({ school: true, power: true, date: true })
      )
      const s = mayor.governmentState()
      s.cash = -127.4
      s.metrics.approval = 75.3
      s.medals = 63
      s.suspended = 2
      render()
    })
    assert.match(await page.innerText('#mapStats'), /5\/6/)
    assert.match(await page.innerText('#nightShift'), /3\/3/)
    await audit('complete')
    await setSize(320, 568)
    await shot('phone-complete')
    await tap('#cityToggle')
    await tap('#nextVote')
    await shown('#popup')
    await shot('phone-election')
    await click('[data-act=begin]')
    await shown('.budgetBoard')
    await shot('phone-vote')
    await click('.caseDetail .offer:first-child')
    await shown('.chosen')
    await shown('.nextArea')
    await shot('phone-plan')
    const plan = await page.evaluate(() => ({ index: budgetTab, plans: g.plans }))
    await click('[data-act=log]')
    await shown('.entry')
    await click('[data-act=story]')
    await click('[data-act=close]')
    await page.reload()
    await page.waitForSelector('#cityToggle')
    await tap('#cityToggle')
    await tap('#nextVote')
    assert.deepEqual(await page.evaluate(() => g.plans), plan.plans)
    await page.locator('.serviceCell').nth(plan.index).click()
    await shown('.chosen')
    await click('.boardActions [data-act=progress]')
    await shown('.serviceReport')
    await hidden('#popup .languages')
    await hidden('#popup [data-clock]')
    assert.equal(await page.locator('.progressRow:visible').count(), 4)
    const values = await page.evaluate(() => {
      return g.s.map((score, i) => {
        const row = document.querySelectorAll('.progressRow')[i]
        const before = challenges[g.stage].start[i]
        const bars = row.querySelectorAll('.progressTrack i')
        return [
          parseFloat(bars[0].style.width) === before,
          parseFloat(bars[1].style.width) === score - before,
          row.innerText.includes(score + '%'),
        ]
      })
    })
    assert(values.flat().every(Boolean))
    await shot('phone-results')
    await click('[data-act=story]')
    await shown('.budgetBoard')
    assert(await page.evaluate(() => !g.done && g.started))
    await click('[data-act=progress]')
    await click('[data-act=election]')
    assert(await page.evaluate(() => !g.done))
    await click('[data-act=count]')
    assert(await page.evaluate(() => g.done))
    await click('[data-act=close]')
    await tap('#cityToggle')
    assert.match(await page.innerText('#nextVote'), /Resultados/)
    await tap('#nextVote')
    await shown('.serviceReport')
    await hidden('.outlook #branches')
    await key('l')
    await shown('.serviceReport')
    assert.equal(await page.innerText('#heading'), 'Results')
    await click('.outlook summary')
    await page.waitForSelector('#branches section')
    assert.equal(await page.locator('#branches section').count(), 3)
    await shot('phone-election-end')
    console.log(
      'Controls, navigation, language, search, financial data, mission states and elections verified.'
    )
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
