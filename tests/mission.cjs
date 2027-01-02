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
    await page.goto(
      (process.env.TRIP_URL || pathToFileURL('dist/index.html').href).split('#')[0] + '#turno'
    )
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
    await tap('pick-power')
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
    assert.match(await page.innerText('#nightShift'), /Continuar misión/)
    await page.click('#nightShift')
    assert.deepEqual(await pose(), saved)
    await page.keyboard.press('t')
    assert.equal(await page.locator('#collect:visible').count(), 0)
    for (let i = 0; i < 2; i++) {
      await page.evaluate((i) => {
        const [, x, z] = i
          ? sites[1]
          : highlights.find(([name]) => name === 'Ciudad Traki Alta Vista')
        Object.assign(car, { x: x + 130 * Math.cos(i * 2), z: z + 130 * Math.sin(i * 2) })
      }, i)
      await page.waitForSelector('#collect:visible', { timeout: 4000 })
      await shot(i ? 'orinokia' : 'traki')
      if (i) await tap('collect')
      else await page.keyboard.press('t')
      if (!i) assert((await page.locator('#turno aside').innerText()).includes('2 / 2'))
    }
    await page.waitForSelector('#startNeedle')
    await page.keyboard.press('m')
    await page.click('#allMissions')
    await tap('continue')
    await page.waitForSelector('#startNeedle')
    await shot('meter')
    await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyT' }))
    })
    await page.waitForSelector('[data-turno="replay"]')
    await shot('final')
    await tap('replay')
    assert(await page.evaluate(() => g.uyapar))
    await page.keyboard.press('m')
    assert(await page.locator('#atlas').isVisible())
    assert(await page.evaluate(() => g.uyapar))
    console.log('Both stops, handoff, timing challenge, saved stops and health award verified.')
    await page.click('#allMissions')
    await shot('jobs33')
    await tap('pick-date')
    assert.equal(await page.locator('#turno footer button').count(), 1)
    assert.equal(await page.innerText('#turno footer button'), 'Empezar')
    assert.match(await page.innerText('#turno article'), /Costa América/)
    const back = await page.locator('.missionBack').boundingBox()
    assert(back.x < 30 && back.y < 30)
    await tap('menu')
    await tap('pick-date')
    await tap('drive')
    await shot('villa33')
    const reach = async ([x, z]) => {
      await page.evaluate(
        ([x, z]) => {
          Object.assign(car, { x, z })
        },
        [x, z]
      )
      await page.waitForSelector('#collect:visible')
      await page.keyboard.press('t')
    }
    const checkDecals = async (expected) => {
      await page.waitForFunction(
        (expected) => {
          const decals = scene3d.scene.getObjectsByProperty('name', 'Yummy Rides')
          return decals.length === 3 && decals.every((mesh) => mesh.visible === expected)
        },
        expected,
        { timeout: 4500 }
      )
    }
    await checkDecals(true)
    const route = await page.evaluate(() => yummyRoute.quick)
    assert.match(route[0][0], /Movistar/)
    assert.match(route[1][0], /Orinokia/)
    assert.match(route[2][0], /Alta Vista II/)
    assert.match(route[3][0], /Loyola/)
    assert.equal(route[4][0], 'UCAB Guayana')
    assert.equal(route[5][0], 'El Ítalo')
    assert.match(route[6][0], /Los Saltos/)
    assert.match(route.at(-1)[0], /Costa América/)
    const prompts = ['Busca a Mari', 'Busca a Leo', 'Busca a Andrés', '¡Ahora a la cita!']
    const roadClear = async () => {
      assert.equal(await page.locator('.rideCue.success').count(), 0)
      await page.waitForFunction(() => !scene3d.scene.getObjectByName('Ride route')?.visible)
    }
    const awards = [0, 4, 4, 9, 9, 15, 15, 15]
    let i = 0
    for (const [label, x, z] of route) {
      await page.waitForSelector('#turno.trip')
      assert((await page.innerText('#turno aside')).includes(label.toUpperCase()))
      if (i >= 6) assert.match(await page.innerText('#turno aside'), /Clara/)
      assert(await page.isHidden('#direction'))
      if (i % 2 === 0) {
        const pair = await page.locator('#routeBox .ridePair strong').allTextContents()
        assert.deepEqual(pair, [route[i][0], route[i + 1][0]])
      } else await roadClear()
      if (i === 0) {
        assert.equal(await page.textContent('.rideCue.success strong'), prompts[0])
        await page.waitForFunction(() => scene3d.scene.getObjectByName('Ride route')?.visible)
        await page.waitForSelector('.rideCue.success', { state: 'detached', timeout: 5000 })
        await roadClear()
        await tap('zoom')
        assert(await page.isVisible('#routeBox.wide #direction'))
        await tap('zoom')
        assert(await page.isHidden('#direction'))
        await roadClear()
      }
      await reach([x, z])
      await page.waitForSelector('#turno.handoff')
      await page.keyboard.press('t')
      if (i === 6) {
        await page.waitForTimeout(1000)
        await shot('clara')
      }
      if (i < route.length - 1) {
        await page.waitForSelector('#turno.trip')
        assert((await page.innerText('#runTime')).includes('$' + awards[i] + ' / $15'))
        assert.equal(await page.locator('.fareTrack .paid').count(), Math.floor((i + 1) / 2))
        if (i % 2 === 1) {
          assert.match(await page.innerText('.rideCue.success'), /\+\$/)
          assert.equal(await page.textContent('.rideCue.success strong'), prompts[(i + 1) / 2])
        }
        if (i === 1) {
          await shot('paid')
          await page.keyboard.press('m')
          await checkDecals(false)
          await page.click('#toStreet')
          await checkDecals(false)
          await page.click('#toMap')
          await page.click('#nightShift')
          await checkDecals(true)
          await page.waitForSelector('#turno.trip')
          assert.match(await page.innerText('#runTime'), /\$4 \/ \$15/)
          assert.match(await page.innerText('#turno aside'), /Busca a Leo/)
          await roadClear()
        }
      }
      i++
    }
    await page.waitForSelector('[data-turno=replay]')
    // Stars come from the drive and pay city hall once.
    assert.match(await page.innerText('#turno .stars'), /^★/)
    assert.match(await page.innerText('#turno .fareGoal'), /\+\$[246]M/)
    await tap('menu')
    await tap('pick-school')
    await tap('drive')
    await checkDecals(false)
    await shot('orinokia33')
    await reach([1910, -367])
    for (const pass of [6, 7]) {
      for (let i = 0; i < 10; i++) {
        if (!i) await shot('exam33')
        const answer = await page.evaluate((correct) => {
          const question = bachillerato.find((row) =>
            document.querySelector('#turno article').textContent.includes(row[1])
          )
          return [...document.querySelectorAll('#turno .jobCards button')].findIndex(
            (b) => (b.textContent === question[2]) === correct
          )
        }, i < pass)
        await tap('answer' + answer)
        await tap('next')
      }
      if (pass === 6) {
        assert((await page.innerText('#turno')).includes('6/10'))
        await tap('retry')
      }
    }
    assert((await page.innerText('.diploma')).includes('7/10'))
    await shot('diploma33')
    await tap('menu')
    assert.deepEqual(
      (await page.locator('.jobCards .best').allTextContents()).map((s) => s[0]),
      ['★', '★', '★']
    )
    await tap('map')
    assert.match(await page.innerText('#nightShift'), /3\/3/)
    console.log('Three payouts, date, 6/10 failure, retry, 7/10 diploma and stamps passed.')
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
verifyTrip().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
